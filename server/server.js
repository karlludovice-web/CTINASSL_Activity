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
const mongoose = require("mongoose");
const connectDB = require("./components/config/dbConnect");
const BusinessOwner = require("./components/model/businessOwnerModel");

const app = express();
const scrypt = promisify(crypto.scrypt);
if (process.env.NODE_ENV === "production" && !process.env.AUTH_TOKEN_SECRET) {
  throw new Error("AUTH_TOKEN_SECRET must be set in production.");
}
const tokenSecret =
  process.env.AUTH_TOKEN_SECRET || "ratewise-local-development-secret";

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

function issueToken(owner) {
  const payload = Buffer.from(
    JSON.stringify({
      sub: owner._id.toString(),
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

function requireOwner(req, res, next) {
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
    if (!data.sub || data.exp < Date.now())
      return res
        .status(401)
        .json({ message: "Session expired. Please log in again." });
    req.ownerId = data.sub;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid session." });
  }
}

app.get("/api/health", (_req, res) =>
  res.json({ app: "Ratewise", status: "ok" }),
);

// Development-only list for checking stored profiles in Insomnia.
app.get("/api/business-owners", async (_req, res) => {
  if (process.env.NODE_ENV === "production") {
    return res.status(403).json({ message: "Owner account listing is disabled in production." });
  }
  if (mongoose.connection.readyState !== 1) {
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
    return res
      .status(201)
      .json({ token: issueToken(owner), owner: publicOwner(owner) });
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
    return res.json({ token: issueToken(owner), owner: publicOwner(owner) });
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
  .catch((error) => {
    console.error(
      "Ratewise API is running without MongoDB. Database-backed account actions need a valid MongoDB connection.",
      error.message,
    );
  });
