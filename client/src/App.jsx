import { useEffect, useState } from "react";
import "./App.css";
import Nav from "./Components/nav.jsx";
import Footer from "./Components/footer.jsx";
import Login from "./pages/login.jsx";
import CustomerSettings from "./pages/customer/customer-settings.jsx";
import CustomerReviews from "./pages/customer/customer-reviews.jsx";
import BusinessSettings from "./pages/business/business-settings.jsx";
import BusinessDashboard from "./pages/business/business-dashboard.jsx";

function Stars({ rating = 5, size = "normal" }) {
  const safeRating = Math.max(0, Math.min(5, Number(rating) || 0));

  return (
    <span className={`stars ${size}`}>
      {"★".repeat(safeRating)}
      <span className="empty-stars">{"★".repeat(5 - safeRating)}</span>
    </span>
  );
}

function Brand() {
  return (
    <a href="#home" className="brand">
      <span className="brand-icon">R</span>
      <span>
        Rate<span className="brand-blue">wise</span>
      </span>
    </a>
  );
}

export default function App() {
  const [owner, setOwner] = useState(() => {
    try { return JSON.parse(localStorage.getItem("ratewise-owner")) || null; } catch { return null; }
  });
  const [customer, setCustomer] = useState(() => {
    try { return JSON.parse(localStorage.getItem("ratewise-customer")) || null; } catch { return null; }
  });
  const [accountOpen, setAccountOpen] = useState(false);
  const [customerSettingsPage, setCustomerSettingsPage] = useState(false);
  const [customerReviewsPage, setCustomerReviewsPage] = useState(false);
  const [customerReviews, setCustomerReviews] = useState([]);
  const [customerReviewsLoading, setCustomerReviewsLoading] = useState(false);
  const [customerReviewsError, setCustomerReviewsError] = useState("");
  const [businessSettingsPage, setBusinessSettingsPage] = useState(false);
  const [businessDashboardPage, setBusinessDashboardPage] = useState(() =>
    localStorage.getItem("ratewise-account-type") === "business" &&
    Boolean(localStorage.getItem("ratewise-token")),
  );
  const [ownedBusinesses, setOwnedBusinesses] = useState([]);
  const [ownedBusinessesLoading, setOwnedBusinessesLoading] = useState(false);
  const [businessMutationBusy, setBusinessMutationBusy] = useState(false);
  const [businessError, setBusinessError] = useState("");
  const [businesses, setBusinesses] = useState([]);
  const [businessesLoading, setBusinessesLoading] = useState(true);
  const [businessesError, setBusinessesError] = useState("");
  const [accountMode, setAccountMode] = useState("login");
  const [accountError, setAccountError] = useState("");
  const [accountBusy, setAccountBusy] = useState(false);
  const [ownerName, setOwnerName] = useState("");
  const [ownerBusiness, setOwnerBusiness] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [businessLocked, setBusinessLocked] = useState(false);
  const [search, setSearch] = useState("");

  const [reviews, setReviews] = useState([]);
  const [databaseReviews, setDatabaseReviews] = useState([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [activeBusiness, setActiveBusiness] = useState(null);

  const [selectedBusiness, setSelectedBusiness] = useState("");
  const [experience, setExperience] = useState("Physical Store");
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [reviewSubmitError, setReviewSubmitError] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("ratewise-token");
    if (!token) return;
    const savedAccountType = localStorage.getItem("ratewise-account-type") || "business";
    const endpoint = savedAccountType === "customer"
      ? "/api/customers/me"
      : "/api/business-owners/me";
    fetch(endpoint, { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then(async (data) => {
        if (savedAccountType === "customer") {
          setCustomer(data.customer);
          setOwner(null);
          setOwnedBusinesses([]);
          setBusinessDashboardPage(false);
        } else {
          setOwner(data.owner);
          setCustomer(null);
          setBusinessDashboardPage(true);
          await loadOwnedBusinesses(token);
        }
      })
      .catch(() => {
        localStorage.removeItem("ratewise-token");
        localStorage.removeItem("ratewise-account-type");
        localStorage.removeItem("ratewise-owner");
        localStorage.removeItem("ratewise-customer");
        setOwner(null);
        setCustomer(null);
        setOwnedBusinesses([]);
        setBusinessDashboardPage(false);
      });
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/customer-reviews")
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((data) => {
        if (cancelled || !Array.isArray(data.reviews)) return;
        setDatabaseReviews(data.reviews);
        setReviews(data.reviews);
      })
      .catch(() => {})
      .finally(() => { cancelled = true; });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadBusinesses() {
      setBusinessesLoading(true);
      setBusinessesError("");
      try {
        const response = await fetch("/api/businesses");
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Unable to load businesses.");
        if (!cancelled) setBusinesses(data.businesses || []);
      } catch (error) {
        if (!cancelled) setBusinessesError(error.message || "Unable to load businesses.");
      } finally {
        if (!cancelled) setBusinessesLoading(false);
      }
    }
    loadBusinesses();
    return () => { cancelled = true; };
  }, []);

  async function loadOwnedBusinesses(token = localStorage.getItem("ratewise-token")) {
    setOwnedBusinessesLoading(true);
    setBusinessError("");
    try {
      const response = await fetch("/api/businesses/mine", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to load your businesses.");
      const businessList = data.businesses || [];
      setOwnedBusinesses(businessList);
      return businessList;
    } catch (error) {
      setBusinessError(error.message || "Unable to load your businesses.");
      return [];
    } finally {
      setOwnedBusinessesLoading(false);
    }
  }

  function openAccount(mode) {
    const requestedMode = typeof mode === "string" ? mode : undefined;
    const nextMode = requestedMode ?? (customer ? "customer-settings" : owner ? "business-settings" : "login");
    if (nextMode === "customer-settings" && customer) {
      setAccountError("");
      setAccountOpen(false);
      setBusinessSettingsPage(false);
      setBusinessDashboardPage(false);
      setCustomerSettingsPage(true);
      return;
    }
    if (nextMode === "business-settings" && owner) {
      setAccountError("");
      setAccountOpen(false);
      setCustomerSettingsPage(false);
      setBusinessDashboardPage(false);
      setBusinessSettingsPage(true);
      return;
    }
    setCustomerSettingsPage(false);
    setBusinessSettingsPage(false);
    setBusinessDashboardPage(false);
    setAccountMode(nextMode);
    setAccountError("");
    setAccountOpen(true);
  }

  async function saveCustomerSettings(updatedCustomer) {
    setAccountBusy(true);
    setAccountError("");
    try {
      const response = await fetch("/api/customers/me", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("ratewise-token")}`,
        },
        body: JSON.stringify({ name: updatedCustomer.name, email: updatedCustomer.email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to save your settings.");
      setCustomer(data.customer);
      localStorage.setItem("ratewise-customer", JSON.stringify(data.customer));
      setAccountMode("profile");
      return true;
    } catch (error) {
      setAccountError(error.message || "Unable to save your settings right now.");
      return false;
    } finally {
      setAccountBusy(false);
    }
  }

  async function saveBusinessSettings(updatedOwner) {
    setAccountBusy(true);
    setAccountError("");
    try {
      const response = await fetch("/api/business-owners/me", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("ratewise-token")}`,
        },
        body: JSON.stringify(updatedOwner),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to save your business settings.");
      setOwner(data.owner);
      localStorage.setItem("ratewise-owner", JSON.stringify(data.owner));
      setBusinessDashboardPage(true);
      await loadOwnedBusinesses();
      return true;
    } catch (error) {
      setAccountError(error.message || "Unable to save your business settings right now.");
      return false;
    } finally {
      setAccountBusy(false);
    }
  }

  async function addOwnedBusiness(name) {
    setBusinessMutationBusy(true);
    setBusinessError("");
    try {
      const response = await fetch("/api/businesses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("ratewise-token")}`,
        },
        body: JSON.stringify({ name }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to add this business.");
      setOwnedBusinesses(data.businesses || []);
      setBusinesses((current) => {
        const byId = new Map(current.map((business) => [business.id, business]));
        (data.businesses || []).forEach((business) => byId.set(business.id, business));
        return Array.from(byId.values());
      });
      return true;
    } catch (error) {
      setBusinessError(error.message || "Unable to add this business right now.");
      return false;
    } finally {
      setBusinessMutationBusy(false);
    }
  }

  async function changeCustomerPassword(passwords) {
    setAccountBusy(true);
    setAccountError("");
    try {
      const response = await fetch("/api/customers/me/password", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("ratewise-token")}`,
        },
        body: JSON.stringify(passwords),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to update your password.");
      return true;
    } catch (error) {
      setAccountError(error.message || "Unable to update your password right now.");
      return false;
    } finally {
      setAccountBusy(false);
    }
  }

  async function saveCustomerPreferences(preferences) {
    setAccountBusy(true);
    setAccountError("");
    try {
      const response = await fetch("/api/customers/me/preferences", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("ratewise-token")}`,
        },
        body: JSON.stringify(preferences),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to save your review preferences.");
      setCustomer(data.customer);
      localStorage.setItem("ratewise-customer", JSON.stringify(data.customer));
      return true;
    } catch (error) {
      setAccountError(error.message || "Unable to save your review preferences right now.");
      return false;
    } finally {
      setAccountBusy(false);
    }
  }

  async function submitAccount(event) {
    event.preventDefault();
    setAccountBusy(true);
    setAccountError("");
    const isBusinessSignup = accountMode === "register";
    const isCustomerSignup = accountMode === "register-customer";
    try {
      const endpoint = isBusinessSignup
        ? "/api/business-owners/register"
        : isCustomerSignup
          ? "/api/customers/register"
          : "/api/accounts/login";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(isBusinessSignup ? { ownerName, businessName: ownerBusiness } : {}),
          ...(isCustomerSignup ? { name: ownerName } : {}),
          email: ownerEmail,
          password: ownerPassword,
        }),
      });
      const responseText = await response.text();
      let data;
      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error(
          "Ratewise returned a webpage instead of API data. Restart the client and server, then try again."
        );
      }
      if (!response.ok) throw new Error(data.message || "Unable to sign in.");
      const isCustomerAccount = isCustomerSignup || data.accountType === "customer";
      if (isCustomerAccount) {
        localStorage.setItem("ratewise-token", data.token);
        localStorage.setItem("ratewise-account-type", "customer");
        localStorage.setItem("ratewise-customer", JSON.stringify(data.customer));
        localStorage.removeItem("ratewise-owner");
        setCustomer(data.customer);
        setOwner(null);
        setOwnedBusinesses([]);
        setCustomerSettingsPage(false);
        setBusinessSettingsPage(false);
        setBusinessDashboardPage(false);
        setAccountMode("profile");
      } else {
        localStorage.setItem("ratewise-token", data.token);
        localStorage.setItem("ratewise-account-type", "business");
        localStorage.setItem("ratewise-owner", JSON.stringify(data.owner));
        localStorage.removeItem("ratewise-customer");
        setOwner(data.owner);
        setCustomer(null);
        await loadOwnedBusinesses(data.token);
        setCustomerSettingsPage(false);
        setBusinessSettingsPage(false);
        setBusinessDashboardPage(true);
        setAccountOpen(false);
        setAccountMode("profile");
      }
      setOwnerPassword("");
    } catch (error) {
      setAccountError(error.message || "Could not reach Ratewise. Check that the server is running.");
    } finally {
      setAccountBusy(false);
    }
  }

  function logoutAccount() {
    localStorage.removeItem("ratewise-token");
    localStorage.removeItem("ratewise-account-type");
    localStorage.removeItem("ratewise-owner");
    localStorage.removeItem("ratewise-customer");
    setOwner(null);
    setCustomer(null);
    setOwnedBusinesses([]);
    setCustomerSettingsPage(false);
    setCustomerReviewsPage(false);
    setBusinessSettingsPage(false);
    setBusinessDashboardPage(false);
  }

  async function openCustomerReviews() {
    setCustomerReviewsPage(true);
    setCustomerSettingsPage(false);
    setCustomerReviewsLoading(true);
    setCustomerReviewsError("");
    try {
      const response = await fetch("/api/customer-reviews/mine", {
        headers: { Authorization: `Bearer ${localStorage.getItem("ratewise-token")}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to load your reviews.");
      setCustomerReviews(data.reviews || []);
    } catch (error) {
      setCustomerReviewsError(error.message || "Unable to load your reviews.");
    } finally {
      setCustomerReviewsLoading(false);
    }
  }

  function showCustomerHome() {
    setCustomerReviewsPage(false);
    setCustomerSettingsPage(false);
    setBusinessSettingsPage(false);
  }

  const filteredBusinesses = businesses.filter((business) => {
    const query = search.trim().toLowerCase();
    return !query || [business.name, business.ownerName]
      .some((value) => String(value || "").toLowerCase().includes(query));
  });

  function openReviewForm(
  businessName = "",
  reviewType
) {
  setSelectedBusiness(businessName);
  setBusinessLocked(Boolean(businessName));
  setExperience(reviewType || "Physical Store");
  setRating(5);
  setReviewText("");
  setSubmitted(false);
  setReviewSubmitError("");
  setActiveBusiness(null);
  setModalOpen(true);
}

  function openBusinessDetails(business) {
    setActiveBusiness(business);
  }

  async function submitReview(event) {
    event.preventDefault();
    if (!selectedBusiness.trim() || !reviewText.trim()) return;
    if (!customer) {
      setReviewSubmitError("Log in to a customer account to save and submit a review.");
      return;
    }

    setReviewSubmitting(true);
    setReviewSubmitError("");
    try {
      const response = await fetch("/api/customer-reviews", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("ratewise-token")}`,
        },
        body: JSON.stringify({
          businessName: selectedBusiness.trim(),
          type: experience,
          rating,
          text: reviewText.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to save your review.");
      const newReview = data.review;
      const updatedReviews = [newReview, ...reviews];
      setDatabaseReviews(updatedReviews);
      setReviews(updatedReviews);
      setCustomerReviews((current) => [newReview, ...current]);
      setSubmitted(true);
    } catch (error) {
      setReviewSubmitError(error.message || "Unable to save your review right now.");
    } finally {
      setReviewSubmitting(false);
    }
  }

  const businessReviews = activeBusiness
    ? reviews.filter(
        (review) => String(review.business || "").trim().toLowerCase() === activeBusiness.name.trim().toLowerCase()
      )
    : [];

  const businessAverage =
    businessReviews.length > 0
      ? (
          businessReviews.reduce(
            (total, review) => total + Number(review.rating),
            0
          ) / businessReviews.length
        ).toFixed(1)
      : "—";

  return (
    <div className="app-shell">
      {/* NAVIGATION */}
      <Nav
        owner={owner}
        customer={customer}
        onAccountOpen={openAccount}
        onLogout={logoutAccount}
        onReviewsOpen={openCustomerReviews}
        onNavigateHome={showCustomerHome}
      />

      <main>
        {customerSettingsPage && customer ? (
          <div className="customer-settings-page">
            <CustomerSettings
              customer={customer}
              error={accountError}
              busy={accountBusy}
              onSave={saveCustomerSettings}
              onChangePassword={changeCustomerPassword}
              onSavePreferences={saveCustomerPreferences}
              onClearError={() => setAccountError("")}
              onCancel={() => {
                setAccountError("");
                setCustomerSettingsPage(false);
              }}
            />
          </div>
        ) : customerReviewsPage && customer ? (
          <CustomerReviews
            customer={customer}
            reviews={customerReviews}
            loading={customerReviewsLoading}
            error={customerReviewsError}
            onBack={showCustomerHome}
          />
        ) : businessSettingsPage && owner ? (
          <div className="business-settings-page">
            <BusinessSettings
              owner={owner}
              error={accountError}
              busy={accountBusy}
              onSave={saveBusinessSettings}
              onCancel={() => {
                setAccountError("");
                setBusinessSettingsPage(false);
                setBusinessDashboardPage(true);
              }}
            />
          </div>
        ) : businessDashboardPage && owner ? (
          <BusinessDashboard
            owner={owner}
            businesses={ownedBusinesses}
            reviews={databaseReviews}
            businessesLoading={ownedBusinessesLoading}
            businessesBusy={businessMutationBusy}
            businessesError={businessError}
            onAddBusiness={addOwnedBusiness}
          />
        ) : (
          <>
        {/* HERO */}
        <section className="hero" id="home">
          <div className="hero-content">
            <div className="eyebrow">
              <span className="eyebrow-line" />
              YOUR EXPERIENCE MATTERS
            </div>

            <h1>
              Better experiences
              <br />
              start with <span>honest reviews.</span>
            </h1>

            <p className="hero-description">
              Discover businesses, share your experiences, and help
              business owners understand what matters to their customers.
              Every review can make a difference.
            </p>

            <div className="hero-search">
              <span className="search-symbol">⌕</span>
              <input
                type="text"
                placeholder="Search for a business, store, or website..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <button
                onClick={() =>
                  document.getElementById("businesses")?.scrollIntoView({
                    behavior: "smooth",
                  })
                }
              >
                Search <span>→</span>
              </button>
            </div>

            <div className="hero-note">
              <span className="check-symbol">✓</span>
              A place for customer feedback and better business experiences.
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-circle circle-one" />
            <div className="hero-circle circle-two" />

            <div className="hero-review-card">
              {reviews.length ? (
                <>
                  <div className="hero-card-top">
                    <span className="card-label">CUSTOMER EXPERIENCE</span>
                    <span className="verified-label">✓ Saved review</span>
                  </div>
                  <div className="hero-rating">
                    <strong>{Number(reviews[0].rating).toFixed(1)}</strong>
                    <div><Stars rating={reviews[0].rating} /><small>Customer rating</small></div>
                  </div>
                  <div className="hero-card-divider" />
                  <div className="hero-reviewer">
                    <div className="reviewer-avatar">{reviews[0].initials}</div>
                    <div><strong>{reviews[0].name}</strong><small>{reviews[0].business}</small></div>
                  </div>
                  <p className="hero-quote">{reviews[0].text}</p>
                  <div className="hero-card-bottom"><span>▣ {reviews[0].type}</span><span>From Ratewise</span></div>
                </>
              ) : (
                <>
                  <div className="hero-card-top"><span className="card-label">CUSTOMER EXPERIENCE</span></div>
                  <div className="hero-rating"><strong>—</strong><div><Stars rating={0} /><small>No saved reviews yet</small></div></div>
                  <div className="hero-card-divider" />
                  <div className="hero-reviewer"><div className="reviewer-avatar">★</div><div><strong>Customer feedback</strong><small>Reviews will appear here</small></div></div>
                  <p className="hero-quote">Be the first customer to share feedback saved in Ratewise.</p>
                </>
              )}
            </div>

            <div className="floating-card floating-top">
              <span className="floating-icon blue">✉</span>
              <div>
                <strong>Customer feedback</strong>
                <small>Share your experience</small>
              </div>
            </div>

            <div className="floating-card floating-bottom">
              <span className="floating-icon green">✓</span>
              <div>
                <strong>Business improvement</strong>
                <small>Listen to your customers</small>
              </div>
            </div>
          </div>
        </section>

        {/* STATS */}
        <section className="stats-strip">
          <div>
            <strong>Customer-focused</strong>
            <span>Feedback that matters</span>
          </div>
          <div>
            <strong>Store and website</strong>
            <span>Two review experiences</span>
          </div>
          <div>
            <strong>Business insights</strong>
            <span>Understand your customers</span>
          </div>
        </section>

        {/* ABOUT */}
        <section className="section about-section" id="about">
          <div className="about-grid">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" />
                ABOUT REVIEWHUB
              </div>

              <h2>
                Every customer has a story.
                <span> Every business can learn from it.</span>
              </h2>
            </div>

            <div className="about-description">
              <p>
                Ratewise is a review platform where customers can share
                their experiences with businesses, whether they visited a
                physical store or used a business website.
              </p>
              <p>
                We provide a space for customers to express their opinions
                and for business owners to understand feedback and identify
                areas that need improvement.
              </p>
              <a href="#how-it-works" className="text-link">
                Learn how it works <span>→</span>
              </a>
            </div>
          </div>

          <div className="about-features">
            <div className="feature-card">
              <span className="feature-icon">◎</span>
              <h3>Customer opinions</h3>
              <p>
                Give customers a platform to share their experiences and
                opinions about businesses.
              </p>
            </div>

            <div className="feature-card">
              <span className="feature-icon">▣</span>
              <h3>Business feedback</h3>
              <p>
                Help business owners understand what customers like and
                what needs improvement.
              </p>
            </div>

            <div className="feature-card">
              <span className="feature-icon">↗</span>
              <h3>Better decisions</h3>
              <p>
                Make customer feedback useful for improving products,
                services, and experiences.
              </p>
            </div>
          </div>
        </section>

        {/* BUSINESS TYPES */}
        <section className="experience-section">
          <div className="section experience-inner">
            <div className="section-heading centered">
              <div className="eyebrow">
                <span className="eyebrow-line" />
                ONE PLATFORM, TWO EXPERIENCES
              </div>
              <h2>What can you review?</h2>
              <p>
                Share your experience whether you visited a store or
                interacted with a business online.
              </p>
            </div>

            <div className="experience-grid">
              <div className="experience-card physical-card">
                <div className="experience-art store-art">
                  <span className="art-circle">▣</span>
                  <span className="art-label">IN-PERSON EXPERIENCE</span>
                </div>

                <div className="experience-content">
                  <div className="experience-icon">▣</div>
                  <h3>Physical Store Reviews</h3>
                  <p>
                    Share your experience when visiting a physical
                    business location.
                  </p>

                  <div className="review-tags">
                    <span>Customer service</span>
                    <span>Cleanliness</span>
                    <span>Product quality</span>
                    <span>Pricing</span>
                  </div>

                  <button
                    className="experience-link"
                    onClick={() =>
                      openReviewForm("", "Physical Store")
                    }
                  >
                    Write a store review <span>→</span>
                  </button>
                </div>
              </div>

              <div className="experience-card website-card">
                <div className="experience-art web-art">
                  <div className="browser-preview">
                    <div className="browser-dots">
                      <i />
                      <i />
                      <i />
                    </div>
                    <div className="browser-line" />
                    <div className="browser-content">
                      <div />
                      <div />
                      <div />
                    </div>
                  </div>
                  <span className="art-label">ONLINE EXPERIENCE</span>
                </div>

                <div className="experience-content">
                  <div className="experience-icon">⌘</div>
                  <h3>Website Reviews</h3>
                  <p>
                    Give feedback about your experience using a business
                    website or online service.
                  </p>

                  <div className="review-tags">
                    <span>Website usability</span>
                    <span>Navigation</span>
                    <span>Loading speed</span>
                    <span>Online transactions</span>
                  </div>

                  <button
                    className="experience-link"
                    onClick={() => openReviewForm("", "Website")}
                  >
                    Write a website review <span>→</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* EXPLORE BUSINESSES */}
        <section className="section businesses-section" id="businesses">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" />
                EXPLORE BUSINESSES
              </div>
              <h2>Find a business. Share your experience.</h2>
              <p>
                Search for businesses and discover what other customers
                have to say.
              </p>
            </div>
            <span className="section-count">
              {filteredBusinesses.length} businesses
            </span>
          </div>

          <div className="business-search">
            <div className="business-search-input">
              <span>⌕</span>
              <input
                type="text"
                placeholder="Search business name or owner..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>

          <div className="business-grid">
            {businessesLoading ? (
              <div className="empty-state"><strong>Loading businesses…</strong></div>
            ) : businessesError ? (
              <div className="empty-state"><strong>Could not load businesses</strong><p>{businessesError}</p></div>
            ) : filteredBusinesses.length > 0 ? (
              filteredBusinesses.map((business) => (
                (() => {
                  const initials = String(business.name || "B").slice(0, 2).toUpperCase();
                  const businessReviews = reviews.filter((review) => String(review.business || "").trim().toLowerCase() === String(business.name || "").trim().toLowerCase());
                  const average = businessReviews.length
                    ? (businessReviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / businessReviews.length).toFixed(1)
                    : "—";
                  const businessCard = {
                    ...business,
                    category: "Business",
                    location: business.ownerName ? `Owned by ${business.ownerName}` : "Ratewise business",
                    initials,
                    color: "business-default",
                  };
                  return (
                <article
                  className="business-card clickable-business-card"
                  key={business.id || business._id || business.name}
                  onClick={() => openBusinessDetails(businessCard)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      openBusinessDetails(businessCard);
                    }
                  }}
                >
                  <div className="business-art business-default">
                    <span className="business-tag">Business</span>
                    <span className="business-initials">
                      {initials}
                    </span>
                    <div className="art-shape" />
                  </div>

                  <div className="business-content">
                    <span className="business-location">{businessCard.location}</span>
                    <h3>{business.name}</h3>

                    <div className="business-rating">
                      <Stars rating={Math.round(Number(average) || 0)} size="small" />
                      <strong>{average}</strong>
                      <span>({businessReviews.length} {businessReviews.length === 1 ? "review" : "reviews"})</span>
                    </div>

                    <div className="business-bottom">
                      <span>View business details</span>
                      <button
                        onClick={(event) => {
                          event.stopPropagation();
                          openReviewForm(business.name);
                        }}
                      >
                        Write a review <span>→</span>
                      </button>
                    </div>
                  </div>
                </article>
                  );
                })()
              ))
            ) : (
              <div className="empty-state">
                <span>⌕</span>
                <strong>{businesses.length ? "No businesses found" : "No businesses have been added yet"}</strong>
                <p>{businesses.length ? "Try another business name or owner." : "Businesses added by owners will appear here."}</p>
              </div>
            )}
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="how-section" id="how-it-works">
          <div className="section">
            <div className="section-heading centered">
              <div className="eyebrow">
                <span className="eyebrow-line" />
                HOW REVIEWHUB WORKS
              </div>
              <h2>Sharing feedback is simple.</h2>
              <p>
                A simple process that connects customer experiences
                with business improvement.
              </p>
            </div>

            <div className="steps-grid">
              <div className="step-card">
                <span className="step-number">01</span>
                <div className="step-icon">⌕</div>
                <h3>Find a business</h3>
                <p>
                  Search for the business you want to review using its
                  name or category.
                </p>
              </div>

              <div className="step-card">
                <span className="step-number">02</span>
                <div className="step-icon">✎</div>
                <h3>Share your experience</h3>
                <p>
                  Select a physical store or website experience, give a
                  rating, and write your feedback.
                </p>
              </div>

              <div className="step-card">
                <span className="step-number">03</span>
                <div className="step-icon">↗</div>
                <h3>Help businesses improve</h3>
                <p>
                  Your feedback gives businesses information they can
                  use to improve customer experiences.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CUSTOMER REVIEWS */}
        <section className="section reviews-section">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" />
                CUSTOMER VOICES
              </div>
              <h2>Experiences worth sharing.</h2>
              <p>
                Read feedback shared by customers through Ratewise.
              </p>
            </div>
            <span className="live-label">
              <span /> CUSTOMER FEEDBACK
            </span>
          </div>

          <div className="review-list">
            {reviews.slice(0, 5).map((review, index) => (
              <article
                className="review-row"
                key={`${review.name}-${index}`}
              >
                <div className="review-avatar">{review.initials}</div>

                <div className="review-main">
                  <div className="review-row-top">
                    <strong>{review.name}</strong>
                    <span>{review.date}</span>
                  </div>

                  <div className="review-for">
                    Reviewed <strong>{review.business}</strong>
                    <span>·</span>
                    {review.type}
                  </div>

                  <Stars rating={review.rating} size="small" />
                  <p>{review.text}</p>
                </div>
              </article>
            ))}

            {reviews.length === 0 && (
              <div className="empty-state">
                <strong>No reviews yet</strong>
                <p>Be the first to share an experience.</p>
              </div>
            )}
          </div>

          <div className="review-list-action">
            <button
              className="text-link"
              onClick={() => openReviewForm()}
            >
              Share your experience <span>→</span>
            </button>
          </div>
        </section>

        {/* BUSINESS OWNERS */}
        <section className="owner-section" id="business-owners">
          <div className="owner-container">
            <div className="owner-content">
              <div className="eyebrow light-eyebrow">
                <span className="eyebrow-line" />
                FOR BUSINESS OWNERS
              </div>

              <h2>
                Listen to your customers.
                <span> Improve your business.</span>
              </h2>

              <p>
                Customer feedback can help you understand your strengths,
                identify areas for improvement, and make better business
                decisions.
              </p>

              <div className="owner-benefits">
                <div><span>✓</span> Understand customer experiences</div>
                <div><span>✓</span> Monitor customer feedback</div>
                <div><span>✓</span> Identify areas for improvement</div>
              </div>

              <button
                className="owner-button"
                onClick={() => openAccount(owner ? "profile" : "register")}
              >
                Get started <span>→</span>
              </button>
            </div>

            <div className="owner-visual">
              <div className="dashboard-card">
                <div className="dashboard-header">
                  <div>
                    <small>BUSINESS OVERVIEW</small>
                    <strong>Customer feedback</strong>
                  </div>
                  <span className="dashboard-menu">•••</span>
                </div>

                <div className="dashboard-rating">
                  <div>
                    <strong>{reviews.length ? (reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length).toFixed(1) : "—"}</strong>
                    <Stars rating={reviews.length ? Math.round(reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length) : 0} />
                    <small>{reviews.length ? "Average from saved reviews" : "No saved reviews yet"}</small>
                  </div>
                  {reviews.length > 0 && <span className="dashboard-badge">Customer feedback</span>}
                </div>

                <div className="dashboard-divider" />

                <div className="dashboard-stat">
                  <span>Customer reviews</span>
                  <strong>{reviews.length}</strong>
                </div>

                <div className="dashboard-stat">
                  <span>Physical store reviews</span>
                  <strong>{reviews.filter((review) => review.type === "Physical Store").length}</strong>
                </div>

                <div className="dashboard-stat">
                  <span>Website reviews</span>
                  <strong>{reviews.filter((review) => review.type === "Website").length}</strong>
                </div>

                <div className="dashboard-footer">
                  <span>Ratewise feedback</span>
                  <span>Saved reviews</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="final-cta">
          <div className="final-cta-inner">
            <div className="eyebrow">
              <span className="eyebrow-line" />
              YOUR VOICE MAKES A DIFFERENCE
            </div>

            <h2>
              Make your experience
              <br />
              <span>count.</span>
            </h2>

            <p>
              Share honest feedback and help create better experiences
              for everyone.
            </p>

            <button
              className="cta-button"
              onClick={() => openReviewForm()}
            >
              Write your first review <span>→</span>
            </button>
          </div>
        </section>
          </>
        )}
      </main>

      {/* FOOTER */}
      <Footer
        Brand={Brand}
        openReviewForm={() => openReviewForm()}
      />

      {/* REVIEW FORM MODAL */}
      {modalOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setModalOpen(false);
            }
          }}
        >
          <div className="review-modal">
            <button
              className="modal-close"
              onClick={() => setModalOpen(false)}
              aria-label="Close modal"
            >
              ✕
            </button>

            {!submitted ? (
              <>
                <div className="modal-kicker">SHARE YOUR EXPERIENCE</div>
                <h2>Write a review</h2>
                <p className="modal-intro">
                  Your feedback can help other customers and business owners.
                </p>

                <form onSubmit={submitReview}>
                  <label className="field-label">
                    Business name
                  </label>

                  <input
                    className="form-control"
                    type="text"
                    list={businessLocked ? undefined : "business-options"}
                    placeholder="business name"
                    value={selectedBusiness}
                    onChange={(event) => setSelectedBusiness(event.target.value)}
                    disabled={businessLocked}
                    required
                  />

                  <datalist id="business-options">
                    {businesses.map((business) => (
                      <option key={business.name} value={business.name} />
                    ))}
                  </datalist>

                  <label className="field-label">
                    What did you experience?
                  </label>

                  <div className="experience-options">
                    <button
                      type="button"
                      className={`experience-option ${
                        experience === "Physical Store" ? "active" : ""
                      }`}
                      onClick={() => setExperience("Physical Store")}
                    >
                      <span>▣</span> Physical Store
                    </button>

                    <button
                      type="button"
                      className={`experience-option ${
                        experience === "Website" ? "active" : ""
                      }`}
                      onClick={() => setExperience("Website")}
                    >
                      <span>⌘</span> Website
                    </button>
                  </div>

                  <label className="field-label">
                    Your rating
                  </label>

                  <div className="rating-picker">
                    {[1, 2, 3, 4, 5].map((number) => (
                      <button
                        key={number}
                        type="button"
                        className={number <= rating ? "selected" : ""}
                        onClick={() => setRating(number)}
                        aria-label={`Rate ${number} stars`}
                      >
                        ★
                      </button>
                    ))}
                    <span>{rating} out of 5</span>
                  </div>

                  <label className="field-label">
                    Tell us about your experience
                  </label>

                  <textarea
                    className="form-control review-textarea"
                    placeholder="What went well? What could be improved?"
                    value={reviewText}
                    onChange={(event) => setReviewText(event.target.value)}
                    required
                  />

                  <p className="privacy-note">
                    {customer
                      ? "Your review will be saved to your customer account and the Ratewise reviews collection."
                      : "Log in with a customer account before submitting so your review can be saved."}
                  </p>

                  {reviewSubmitError && <p className="account-error" role="alert">{reviewSubmitError}</p>}

                  <button
                    type="submit"
                    className="submit-review"
                    disabled={reviewSubmitting}
                  >
                    {reviewSubmitting ? "Saving…" : "Submit review →"}
                  </button>
                </form>
              </>
         
        ) : (
              <div className="success-state">
                <div className="success-icon">✓</div>
                <h2>Thank you for your review!</h2>
                <p>
                  Your feedback has been added to the Ratewise customer
                  feedback section.
                </p>
                <button
                  className="submit-review"
                  onClick={() => setModalOpen(false)}
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* BUSINESS DETAILS MODAL */}
      {activeBusiness && (
        <div
          className="modal-backdrop business-details-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setActiveBusiness(null);
            }
          }}
        >
          <div className="business-details-modal">
            <button
              className="modal-close"
              onClick={() => setActiveBusiness(null)}
              aria-label="Close business details"
            >
              ✕
            </button>

            <div className={`business-details-banner ${activeBusiness.color || "business-default"}`}>
              <span className="business-tag">
                {activeBusiness.category}
              </span>
              <span className="business-details-initials">
                {activeBusiness.initials}
              </span>
            </div>

            <div className="business-details-content">
              <span className="business-location">
                {activeBusiness.location}
              </span>

              <h2>{activeBusiness.name}</h2>

              <div className="business-details-rating">
                <Stars rating={Math.round(Number(businessAverage))} />
                <strong>{businessAverage}</strong>
                <span>
                  ({businessReviews.length}{" "}
                  {businessReviews.length === 1 ? "review" : "reviews"})
                </span>
              </div>

              <p className="business-details-description">
                View customer experiences and feedback about this business.
                Reviews may include experiences from its physical store or
                website.
              </p>

              <button
                className="submit-review business-details-review-button"
                onClick={() => openReviewForm(activeBusiness.name)}
              >
                Write a review <span>→</span>
              </button>

              <div className="business-details-reviews">
                <div className="business-details-reviews-heading">
                  <h3>Customer reviews</h3>
                  <span>{businessReviews.length} total</span>
                </div>

                {businessReviews.length > 0 ? (
                  businessReviews.map((review, index) => (
                    <article
                      className="business-details-review"
                      key={`${review.name}-${index}`}
                    >
                      <div className="review-avatar">
                        {review.initials}
                      </div>

                      <div className="business-details-review-main">
                        <div className="review-row-top">
                          <strong>{review.name}</strong>
                          <span>{review.date}</span>
                        </div>

                        <div className="review-for">
                          {review.type}
                        </div>

                        <Stars rating={review.rating} size="small" />
                        <p>{review.text}</p>
                      </div>
                    </article>
                  ))
                ) : (
                  <div className="empty-state">
                    <strong>No reviews yet</strong>
                    <p>
                      Be the first to share your experience with this business.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {accountOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setAccountOpen(false);
        }}>
          <section className="review-modal account-modal" role="dialog" aria-modal="true" aria-labelledby="account-title">
            <button className="modal-close" onClick={() => setAccountOpen(false)} aria-label="Close account dialog">✕</button>
            {accountMode === "profile" && (owner || customer) ? (
              <>
                <div className="modal-kicker">{owner ? "BUSINESS OWNER ACCOUNT" : "CUSTOMER ACCOUNT"}</div>
                <h2 id="account-title">Welcome, {owner ? owner.ownerName : customer.name}</h2>
                <p className="modal-intro">
                  {owner ? <>Your Ratewise account is set up for <strong>{owner.businessName}</strong>.</> : "You’re signed in to your Ratewise customer account."}
                </p>
                <div className="owner-account-details">
                  {owner && <><span>Business</span><strong>{owner.businessName}</strong></>}
                  <span>Account email</span><strong>{owner ? owner.email : customer.email}</strong>
                </div>
                <button className="submit-review" onClick={() => setAccountOpen(false)}>Done</button>
              </>
            ) : accountMode === "login" ? (
              <Login
                email={ownerEmail}
                onEmailChange={setOwnerEmail}
                password={ownerPassword}
                onPasswordChange={setOwnerPassword}
                error={accountError}
                busy={accountBusy}
                onSubmit={submitAccount}
                onCreateAccount={() => {
                  setAccountMode("signup-choice");
                  setAccountError("");
                }}
              />
            ) : accountMode === "signup-choice" ? (
              <div className="signup-choice-page">
                <div className="modal-kicker">JOIN RATEWISE</div>
                <h2 id="account-title">Choose your account</h2>
                <p className="modal-intro">How would you like to use Ratewise?</p>
                <div className="signup-choice-list">
                  <button
                    type="button"
                    className="signup-choice-card"
                    onClick={() => {
                      setAccountMode("register-customer");
                      setAccountError("");
                    }}
                  >
                    <span className="signup-choice-icon">★</span>
                    <span><strong>Customer account</strong><small>Discover businesses and share reviews.</small></span>
                    <span className="signup-choice-arrow">→</span>
                  </button>
                  <button
                    type="button"
                    className="signup-choice-card"
                    onClick={() => {
                      setAccountMode("register");
                      setAccountError("");
                    }}
                  >
                    <span className="signup-choice-icon">▣</span>
                    <span><strong>Business account</strong><small>Represent your business on Ratewise.</small></span>
                    <span className="signup-choice-arrow">→</span>
                  </button>
                </div>
                <button className="account-switch" onClick={() => setAccountMode("login")}>
                  Already have an account? Log in
                </button>
              </div>
            ) : (
              <>
                <div className="modal-kicker">{accountMode === "register-customer" ? "FOR CUSTOMERS" : "FOR BUSINESS OWNERS"}</div>
                <h2 id="account-title">Create your {accountMode === "register-customer" ? "customer" : "business"} account</h2>
                <p className="modal-intro">{accountMode === "register-customer" ? "Create an account to discover businesses and share reviews." : "Set up an account to represent your business on Ratewise."}</p>
                <form onSubmit={submitAccount}>
                  <label className="field-label" htmlFor="owner-name">Your name</label>
                  <input id="owner-name" className="form-control" autoComplete="name" value={ownerName} onChange={(event) => setOwnerName(event.target.value)} required />
                  {accountMode === "register" && <>
                    <label className="field-label" htmlFor="owner-business">Business name</label>
                    <input id="owner-business" className="form-control" autoComplete="organization" value={ownerBusiness} onChange={(event) => setOwnerBusiness(event.target.value)} required />
                  </>}
                  <label className="field-label" htmlFor="owner-email">Email</label>
                  <input id="owner-email" className="form-control" type="email" autoComplete="email" value={ownerEmail} onChange={(event) => setOwnerEmail(event.target.value)} required />
                  <label className="field-label" htmlFor="owner-password">Password</label>
                  <input id="owner-password" className="form-control" type="password" autoComplete="new-password" minLength={8} value={ownerPassword} onChange={(event) => setOwnerPassword(event.target.value)} required />
                  {accountError && <p className="account-error" role="alert">{accountError}</p>}
                  <button type="submit" className="submit-review" disabled={accountBusy}>
                    {accountBusy ? "Please wait…" : accountMode === "register-customer" ? "Create customer account" : "Create business account"}
                  </button>
                </form>
                <button className="account-switch" onClick={() => {
                  setAccountMode("login");
                  setAccountError("");
                }}>
                  <>{accountMode === "register-customer" ? "Already have a customer account?" : "Already have a business account?"} Log in</>
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
