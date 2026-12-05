// Load local credentials when started from the server directory; keep secrets out of source control.
if (typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile();
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

const express = require("express");
const crypto = require("node:crypto");
const { promisify } = require("node:util");
const { connectDB, businessConnection, customerConnection } = require("./components/config/dbConnect");
const BusinessOwner = require("./components/model/businessOwnerModel");
const Business = require("./components/model/businessModel");
const Customer = require("./components/model/customerModel");
const CustomerReview = require("./components/model/customerReviewModel");

const app = express();
const scrypt = promisify(crypto.scrypt);
if (process.env.NODE_ENV === "production" && !process.env.AUTH_TOKEN_SECRET) {
  throw new Error("AUTH_TOKEN_SECRET must be set in production.");
}
const tokenSecret =
  process.env.AUTH_TOKEN_SECRET || "ratewise-local-development-secret";

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

function issueToken(account, accountType = "business") {
  const payload = Buffer.from(
    JSON.stringify({
      sub: account._id.toString(),
      accountType,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    }),
  ).toString("base64url");
  const signature = crypto
    .createHmac("sha256", tokenSecret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${signature}`;
}

function publicOwner(owner) {
  return {
    id: owner._id.toString(),
    ownerName: owner.ownerName,
    businessName: owner.businessName,
    email: owner.email,
  };
}

function publicBusiness(business, ownerName) {
  const owner = business.owner;
  return {
    id: business._id.toString(),
    name: business.name,
    ownerId: owner?._id ? owner._id.toString() : owner?.toString(),
    ownerName: ownerName || owner?.ownerName,
    createdAt: business.createdAt,
  };
}

async function copyPrimaryBusinessesFromOwners() {
  const owners = await BusinessOwner.find({ businessName: { $type: "string", $ne: "" } })
    .select("businessName")
    .lean();
  let copied = 0;
  for (const owner of owners) {
    const existing = await Business.find({ owner: owner._id }).select("name");
    const alreadyLinked = existing.some(
      (business) => business.name.toLowerCase() === owner.businessName.trim().toLowerCase(),
    );
    if (!alreadyLinked) {
      await Business.create({ name: owner.businessName.trim(), owner: owner._id });
      copied += 1;
    }
  }
  if (copied) console.log(`Added ${copied} existing business record(s) to the businesses collection.`);
}

function publicCustomer(customer) {
  return {
    id: customer._id.toString(),
    name: customer.name,
    email: customer.email,
    reviewDisplayName: customer.reviewDisplayName || "full",
  };
}

function publicReview(review, showCustomerName = false) {
  const displayName = review.displayName || review.customerName || "Customer";
  return {
    id: review._id.toString(),
    customerId: review.customerId.toString(),
    authorName: showCustomerName ? review.customerName : displayName,
    name: displayName,
    business: review.businessName,
    businessName: review.businessName,
    type: review.type,
    rating: review.rating,
    text: review.text,
    date: review.createdAt?.toLocaleDateString() || "Recently",
    initials: displayName === "Anonymous" ? "AN" : displayName.slice(0, 2).toUpperCase(),
    createdAt: review.createdAt,
  };
}

function authenticateAccount(req, res, next, expectedType) {
  const token = req.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token)
    return res.status(401).json({ message: "Please log in to continue." });

  const [payload, signature] = token.split(".");
  if (!payload || !signature)
    return res.status(401).json({ message: "Invalid session." });
  const expected = crypto
    .createHmac("sha256", tokenSecret)
    .update(payload)
    .digest();
  let received;
  try {
    received = Buffer.from(signature, "base64url");
  } catch {
    return res.status(401).json({ message: "Invalid session." });
  }
  if (
    received.length !== expected.length ||
    !crypto.timingSafeEqual(received, expected)
  ) {
    return res.status(401).json({ message: "Invalid session." });
  }

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    const isLegacyBusinessToken = !data.accountType && expectedType === "business";
    if (
      !data.sub ||
      data.exp < Date.now() ||
      (!isLegacyBusinessToken && data.accountType !== expectedType)
    )
      return res
        .status(401)
        .json({ message: "Session expired. Please log in again." });
    if (expectedType === "business") req.ownerId = data.sub;
    if (expectedType === "customer") req.customerId = data.sub;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid session." });
  }
}

function requireOwner(req, res, next) {
  authenticateAccount(req, res, next, "business");
}

function requireCustomer(req, res, next) {
  authenticateAccount(req, res, next, "customer");
}

app.get("/api/health", (_req, res) =>
  res.json({ app: "Ratewise", status: "ok" }),
);

app.get("/api/customer-reviews", async (_req, res) => {
  try {
    const reviews = await CustomerReview.find({}).sort({ createdAt: -1 });
    return res.json({ reviews: reviews.map((review) => publicReview(review)) });
  } catch (error) {
    console.error("Customer review list failed:", error.message);
    return res.status(500).json({ message: "Unable to load customer reviews." });
  }
});

app.get("/api/customer-reviews/mine", requireCustomer, async (req, res) => {
  try {
    const reviews = await CustomerReview.find({ customerId: req.customerId }).sort({ createdAt: -1 });
    return res.json({ reviews: reviews.map((review) => publicReview(review, true)) });
  } catch (error) {
    console.error("Customer's review list failed:", error.message);
    return res.status(500).json({ message: "Unable to load your reviews." });
  }
});

app.post("/api/customer-reviews", requireCustomer, async (req, res) => {
  try {
    const { businessName, type, rating, text } = req.body || {};
    if (![businessName, text].every((value) => typeof value === "string" && value.trim())) {
      return res.status(400).json({ message: "Enter a business name and review." });
    }
    const reviewRating = Number(rating);
    if (!Number.isInteger(reviewRating) || reviewRating < 1 || reviewRating > 5) {
      return res.status(400).json({ message: "Choose a rating from 1 to 5 stars." });
    }
    if (text.trim().length > 5000) {
      return res.status(400).json({ message: "Keep your review under 5,000 characters." });
    }
    const customer = await Customer.findById(req.customerId);
    if (!customer) return res.status(404).json({ message: "Customer account not found." });
    const authorName = customer.name.trim();
    const displayName = customer.reviewDisplayName === "anonymous"
      ? "Anonymous"
      : customer.reviewDisplayName === "first_name"
        ? authorName.split(/\s+/)[0]
        : authorName;
    const review = await CustomerReview.create({
      customerId: customer._id,
      customerName: authorName,
      displayName,
      businessName: businessName.trim(),
      type: type === "Website" ? "Website" : "Physical Store",
      rating: reviewRating,
      text: text.trim(),
    });
    return res.status(201).json({ review: publicReview(review, true) });
  } catch (error) {
    console.error("Customer review creation failed:", error.message);
    return res.status(500).json({ message: "Unable to save your review right now." });
  }
});

// Development-only list for checking stored profiles in Insomnia.
app.get("/api/business-owners", async (_req, res) => {
  if (process.env.NODE_ENV === "production") {
    return res.status(403).json({ message: "Owner account listing is disabled in production." });
  }
  if (businessConnection.readyState !== 1) {
    return res.status(503).json({ message: "MongoDB is not connected." });
  }
  try {
    const owners = await BusinessOwner.find({})
      .select("ownerName businessName email isSample")
      .lean();
    return res.json(owners.map((owner) => ({
      id: owner._id.toString(),
      ownerName: owner.ownerName,
      businessName: owner.businessName,
      email: owner.email,
      isSample: Boolean(owner.isSample),
    })));
  } catch (error) {
    console.error("Business owner list failed:", error.message);
    return res.status(500).json({ message: "Unable to load business owner accounts." });
  }
});

app.get("/api/businesses", async (_req, res) => {
  try {
    const businesses = await Business.find()
      .populate("owner", "ownerName")
      .sort({ createdAt: -1 });
    return res.json({ businesses: businesses.map((business) => publicBusiness(business)) });
  } catch (error) {
    console.error("Business listing failed:", error.message);
    return res.status(500).json({ message: "Unable to load businesses." });
  }
});

app.get("/api/businesses/mine", requireOwner, async (req, res) => {
  try {
    const owner = await BusinessOwner.findById(req.ownerId);
    if (!owner) return res.status(404).json({ message: "Business owner account not found." });

    let businesses = await Business.find({ owner: req.ownerId }).sort({ createdAt: 1 });
    if (owner.businessName && !businesses.some((business) => business.name.toLowerCase() === owner.businessName.toLowerCase())) {
      await Business.create({ name: owner.businessName, owner: owner._id });
      businesses = await Business.find({ owner: req.ownerId }).sort({ createdAt: 1 });
    }

    return res.json({ businesses: businesses.map((business) => publicBusiness(business, owner.ownerName)) });
  } catch (error) {
    console.error("Owned business list failed:", error.message);
    return res.status(500).json({ message: "Unable to load your businesses." });
  }
});

app.post("/api/businesses", requireOwner, async (req, res) => {
  try {
    const { name } = req.body || {};
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ message: "Enter a business name." });
    }
    const normalizedName = name.trim();
    const owner = await BusinessOwner.findById(req.ownerId);
    if (!owner) return res.status(404).json({ message: "Business owner account not found." });

    const existingBusinesses = await Business.find({ owner: req.ownerId }).select("name");
    if (existingBusinesses.some((business) => business.name.toLowerCase() === normalizedName.toLowerCase())) {
      return res.status(409).json({ message: "This business is already linked to your account." });
    }

    await Business.create({ name: normalizedName, owner: owner._id });
    if (!owner.businessName) {
      owner.businessName = normalizedName;
      await owner.save();
    }
    const businesses = await Business.find({ owner: req.ownerId }).sort({ createdAt: 1 });
    return res.status(201).json({
      businesses: businesses.map((business) => publicBusiness(business, owner.ownerName)),
    });
  } catch (error) {
    console.error("Business creation failed:", error.message);
    return res.status(500).json({ message: "Unable to add this business right now." });
  }
});

app.post("/api/business-owners/register", async (req, res) => {
  try {
    const { ownerName, businessName, email, password } = req.body || {};
    if (
      ![ownerName, businessName, email, password].every(
        (value) => typeof value === "string" && value.trim(),
      )
    ) {
      return res.status(400).json({ message: "Please complete every field." });
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim()))
      return res.status(400).json({ message: "Enter a valid email address." });
    if (password.length < 8)
      return res
        .status(400)
        .json({ message: "Use a password with at least 8 characters." });

    const normalizedEmail = email.trim().toLowerCase();
    if (await BusinessOwner.exists({ email: normalizedEmail })) {
      return res
        .status(409)
        .json({ message: "An account with this email already exists." });
    }

    const salt = crypto.randomBytes(16).toString("hex");
    const passwordHash = (await scrypt(password, salt, 64)).toString("hex");
    const owner = await BusinessOwner.create({
      ownerName: ownerName.trim(),
      businessName: businessName.trim(),
      email: normalizedEmail,
      passwordHash,
      passwordSalt: salt,
    });
    await Business.create({ name: businessName.trim(), owner: owner._id });
    return res.status(201).json({
      token: issueToken(owner, "business"),
      owner: publicOwner(owner),
    });
  } catch (error) {
    if (error.code === 11000)
      return res
        .status(409)
        .json({ message: "An account with this email already exists." });
    console.error("Business owner registration failed:", error.message);
    return res
      .status(500)
      .json({ message: "Unable to create your account right now." });
  }
});

app.post("/api/customers/register", async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (![name, email, password].every((value) => typeof value === "string" && value.trim())) {
      return res.status(400).json({ message: "Please complete every field." });
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      return res.status(400).json({ message: "Enter a valid email address." });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: "Use a password with at least 8 characters." });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (await Customer.exists({ email: normalizedEmail })) {
      return res.status(409).json({ message: "A customer account with this email already exists." });
    }

    const salt = crypto.randomBytes(16).toString("hex");
    const passwordHash = (await scrypt(password, salt, 64)).toString("hex");
    const customer = await Customer.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      passwordSalt: salt,
    });
    return res.status(201).json({
      message: "Customer account created successfully.",
      token: issueToken(customer, "customer"),
      customer: publicCustomer(customer),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "A customer account with this email already exists." });
    }
    console.error("Customer registration failed:", error.message);
    return res.status(500).json({ message: "Unable to create your customer account right now." });
  }
});

app.post("/api/customers/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ message: "Enter your email and password." });
    }
    const customer = await Customer.findOne({ email: email.trim().toLowerCase() });
    if (!customer) {
      return res.status(401).json({ message: "Email or password is incorrect." });
    }
    const passwordHash = await scrypt(password, customer.passwordSalt, 64);
    const savedHash = Buffer.from(customer.passwordHash, "hex");
    if (passwordHash.length !== savedHash.length || !crypto.timingSafeEqual(passwordHash, savedHash)) {
      return res.status(401).json({ message: "Email or password is incorrect." });
    }
    return res.json({
      token: issueToken(customer, "customer"),
      customer: publicCustomer(customer),
    });
  } catch (error) {
    console.error("Customer login failed:", error.message);
    return res.status(500).json({ message: "Unable to log in right now." });
  }
});

app.post("/api/accounts/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ message: "Enter your email and password." });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const [owner, customer] = await Promise.all([
      BusinessOwner.findOne({ email: normalizedEmail }),
      Customer.findOne({ email: normalizedEmail }),
    ]);

    const matchesPassword = async (account) => {
      if (!account) return false;
      const passwordHash = await scrypt(password, account.passwordSalt, 64);
      const savedHash = Buffer.from(account.passwordHash, "hex");
      return passwordHash.length === savedHash.length &&
        crypto.timingSafeEqual(passwordHash, savedHash);
    };

    const [ownerMatches, customerMatches] = await Promise.all([
      matchesPassword(owner),
      matchesPassword(customer),
    ]);
    if (ownerMatches && customerMatches) {
      return res.status(409).json({
        message: "These details match both account types. Use different passwords for your customer and business accounts.",
      });
    }
    if (customerMatches) {
      return res.json({
        token: issueToken(customer, "customer"),
        accountType: "customer",
        customer: publicCustomer(customer),
      });
    }
    if (ownerMatches) {
      return res.json({
        token: issueToken(owner, "business"),
        accountType: "business",
        owner: publicOwner(owner),
      });
    }
    return res.status(401).json({ message: "Email or password is incorrect." });
  } catch (error) {
    console.error("Universal account login failed:", error.message);
    return res.status(500).json({ message: "Unable to log in right now." });
  }
});

app.get("/api/customers/me", requireCustomer, async (req, res) => {
  try {
    const customer = await Customer.findById(req.customerId);
    if (!customer) {
      return res.status(401).json({ message: "This account no longer exists." });
    }
    return res.json({ customer: publicCustomer(customer) });
  } catch (error) {
    console.error("Customer profile lookup failed:", error.message);
    return res.status(500).json({ message: "Unable to load your account." });
  }
});

app.put("/api/customers/me", requireCustomer, async (req, res) => {
  try {
    const { name, email } = req.body || {};
    if (typeof name !== "string" || !name.trim() || typeof email !== "string" || !email.trim()) {
      return res.status(400).json({ message: "Enter your name and email address." });
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      return res.status(400).json({ message: "Enter a valid email address." });
    }
    const existingCustomer = await Customer.findOne({ email: normalizedEmail, _id: { $ne: req.customerId } });
    if (existingCustomer) {
      return res.status(409).json({ message: "A customer account with this email already exists." });
    }
    const customer = await Customer.findByIdAndUpdate(
      req.customerId,
      { name: name.trim(), email: normalizedEmail },
      { new: true, runValidators: true },
    );
    if (!customer) return res.status(404).json({ message: "Customer account not found." });
    return res.json({ customer: publicCustomer(customer) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "A customer account with this email already exists." });
    }
    console.error("Customer settings update failed:", error.message);
    return res.status(500).json({ message: "Unable to save your settings right now." });
  }
});

app.put("/api/customers/me/preferences", requireCustomer, async (req, res) => {
  try {
    const { reviewDisplayName } = req.body || {};
    if (!["full", "first_name", "anonymous"].includes(reviewDisplayName)) {
      return res.status(400).json({ message: "Choose a valid review display name." });
    }
    const customer = await Customer.findByIdAndUpdate(
      req.customerId,
      { reviewDisplayName },
      { new: true, runValidators: true },
    );
    if (!customer) return res.status(404).json({ message: "Customer account not found." });
    return res.json({
      message: "Review preferences saved.",
      customer: publicCustomer(customer),
    });
  } catch (error) {
    console.error("Customer review preferences update failed:", error.message);
    return res.status(500).json({ message: "Unable to save your review preferences right now." });
  }
});

app.put("/api/customers/me/password", requireCustomer, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof currentPassword !== "string" || typeof newPassword !== "string") {
      return res.status(400).json({ message: "Enter your current and new passwords." });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: "Use a new password with at least 8 characters." });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({ message: "Your new password must be different from your current password." });
    }

    const customer = await Customer.findById(req.customerId);
    if (!customer) return res.status(404).json({ message: "Customer account not found." });
    const currentHash = await scrypt(currentPassword, customer.passwordSalt, 64);
    const savedHash = Buffer.from(customer.passwordHash, "hex");
    if (currentHash.length !== savedHash.length || !crypto.timingSafeEqual(currentHash, savedHash)) {
      return res.status(401).json({ message: "Your current password is incorrect." });
    }

    const passwordSalt = crypto.randomBytes(16).toString("hex");
    const passwordHash = (await scrypt(newPassword, passwordSalt, 64)).toString("hex");
    customer.passwordSalt = passwordSalt;
    customer.passwordHash = passwordHash;
    await customer.save();
    return res.json({ message: "Password updated successfully." });
  } catch (error) {
    console.error("Customer password update failed:", error.message);
    return res.status(500).json({ message: "Unable to update your password right now." });
  }
});

app.post("/api/business-owners/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== "string" || typeof password !== "string") {
      return res
        .status(400)
        .json({ message: "Enter your email and password." });
    }
    const owner = await BusinessOwner.findOne({
      email: email.trim().toLowerCase(),
    });
    if (!owner)
      return res
        .status(401)
        .json({ message: "Email or password is incorrect." });

    const passwordHash = await scrypt(password, owner.passwordSalt, 64);
    const savedHash = Buffer.from(owner.passwordHash, "hex");
    if (
      passwordHash.length !== savedHash.length ||
      !crypto.timingSafeEqual(passwordHash, savedHash)
    ) {
      return res
        .status(401)
        .json({ message: "Email or password is incorrect." });
    }
    return res.json({
      token: issueToken(owner, "business"),
      owner: publicOwner(owner),
    });
  } catch (error) {
    console.error("Business owner login failed:", error.message);
    return res.status(500).json({ message: "Unable to log in right now." });
  }
});

app.get("/api/business-owners/me", requireOwner, async (req, res) => {
  try {
    const owner = await BusinessOwner.findById(req.ownerId);
    if (!owner)
      return res
        .status(401)
        .json({ message: "This account no longer exists." });
    return res.json({ owner: publicOwner(owner) });
  } catch (error) {
    console.error("Business owner profile lookup failed:", error.message);
    return res.status(500).json({ message: "Unable to load your account." });
  }
});

app.put("/api/business-owners/me", requireOwner, async (req, res) => {
  try {
    const updates = {};
    for (const field of ["ownerName", "businessName"]) {
      if (typeof req.body[field] === "string" && req.body[field].trim()) {
        updates[field] = req.body[field].trim();
      }
    }
    if (Object.keys(updates).length === 0) {
      return res
        .status(400)
        .json({ message: "Provide an owner name or business name to update." });
    }
    const owner = await BusinessOwner.findByIdAndUpdate(req.ownerId, updates, {
      new: true,
      runValidators: true,
    });
    if (!owner)
      return res
        .status(404)
        .json({ message: "Business owner account not found." });
    if (updates.businessName) {
      const primaryBusiness = await Business.findOne({ owner: req.ownerId }).sort({ createdAt: 1 });
      if (primaryBusiness) {
        primaryBusiness.name = updates.businessName;
        await primaryBusiness.save();
      } else {
        await Business.create({ name: updates.businessName, owner: req.ownerId });
      }
    }
    return res.json({ owner: publicOwner(owner) });
  } catch (error) {
    console.error("Business owner update failed:", error.message);
    return res
      .status(500)
      .json({ message: "Unable to update your account right now." });
  }
});

app.delete("/api/business-owners/me", requireOwner, async (req, res) => {
  try {
    const owner = await BusinessOwner.findByIdAndDelete(req.ownerId);
    if (!owner)
      return res
        .status(404)
        .json({ message: "Business owner account not found." });
    return res.json({ message: "Business owner account deleted." });
  } catch (error) {
    console.error("Business owner deletion failed:", error.message);
    return res
      .status(500)
      .json({ message: "Unable to delete your account right now." });
  }
});

const port = process.env.PORT || 5001;
app.listen(port, () =>
  console.log(`Ratewise API is running on port ${port}`),
);

connectDB()
  .then(async () => {
    const collectionExists = await businessConnection.db
      .listCollections({ name: "businesses" }, { nameOnly: true })
      .hasNext();
    if (!collectionExists) await businessConnection.db.createCollection("businesses");
    const customerReviewsCollectionExists = await customerConnection.db
      .listCollections({ name: "customer reviews" }, { nameOnly: true })
      .hasNext();
    if (!customerReviewsCollectionExists) await customerConnection.db.createCollection("customer reviews");
    await copyPrimaryBusinessesFromOwners();
  })
  .catch((error) => {
    console.error(
      "Ratewise API is running without MongoDB. Database-backed account actions need a valid MongoDB connection.",
      error.message,
    );
  });
