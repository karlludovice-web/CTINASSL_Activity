import { useEffect, useState } from "react";
import "./App.css";
import Nav from "./Components/nav.jsx";
import Footer from "./Components/footer.jsx";

const businesses = [
  {
    name: "Common Ground Coffee",
    category: "Cafe",
    location: "Quezon City",
    rating: "4.8",
    reviews: 128,
    initials: "CG",
    color: "coffee",
  },
  {
    name: "Northside Dental Clinic",
    category: "Healthcare",
    location: "Manila",
    rating: "4.6",
    reviews: 94,
    initials: "ND",
    color: "dental",
  },
  {
    name: "Thread & Form",
    category: "Retail",
    location: "Makati",
    rating: "4.7",
    reviews: 76,
    initials: "TF",
    color: "fashion",
  },
  {
    name: "Daily Dose Kitchen",
    category: "Restaurant",
    location: "Pasig",
    rating: "4.5",
    reviews: 112,
    initials: "DD",
    color: "food",
  },
];

const initialReviews = [
  {
    name: "Maria Santos",
    business: "Common Ground Coffee",
    type: "Physical Store",
    rating: 5,
    text: "The staff were friendly and the place was clean. I enjoyed the coffee and the overall experience.",
    date: "Recently",
    initials: "MS",
  },
  {
    name: "John Reyes",
    business: "Thread & Form",
    type: "Website",
    rating: 4,
    text: "The website was easy to navigate, and checking out products was simple. I would shop here again.",
    date: "Recently",
    initials: "JR",
  },
  {
    name: "Angela Cruz",
    business: "Daily Dose Kitchen",
    type: "Physical Store",
    rating: 5,
    text: "Good food and helpful staff. The service was quick, and I had a pleasant dining experience.",
    date: "Recently",
    initials: "AC",
  },
];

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
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountMode, setAccountMode] = useState("login");
  const [accountError, setAccountError] = useState("");
  const [accountBusy, setAccountBusy] = useState(false);
  const [ownerName, setOwnerName] = useState("");
  const [ownerBusiness, setOwnerBusiness] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [businessLocked, setBusinessLocked] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All categories");

  const [reviews, setReviews] = useState(() => {
    try {
      const saved = localStorage.getItem("ratewise-reviews") || localStorage.getItem("reviewhub-reviews");
      return saved ? JSON.parse(saved) : initialReviews;
    } catch {
      return initialReviews;
    }
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [activeBusiness, setActiveBusiness] = useState(null);

  const [selectedBusiness, setSelectedBusiness] = useState("");
  const [experience, setExperience] = useState("Physical Store");
  const [rating, setRating] = useState(5);
  const [reviewName, setReviewName] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("ratewise-token");
    if (!token) return;
    fetch("/api/business-owners/me", { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((data) => setOwner(data.owner))
      .catch(() => {
        localStorage.removeItem("ratewise-token");
        localStorage.removeItem("ratewise-owner");
        setOwner(null);
      });
  }, []);

  function openAccount(mode = owner ? "profile" : "login") {
    setAccountMode(mode);
    setAccountError("");
    setAccountOpen(true);
  }

  async function submitAccount(event) {
    event.preventDefault();
    setAccountBusy(true);
    setAccountError("");
    const registering = accountMode === "register";
    try {
      const response = await fetch(`/api/business-owners/${registering ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(registering ? { ownerName, businessName: ownerBusiness } : {}),
          email: ownerEmail,
          password: ownerPassword,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to sign in.");
      localStorage.setItem("ratewise-token", data.token);
      localStorage.setItem("ratewise-owner", JSON.stringify(data.owner));
      setOwner(data.owner);
      setAccountMode("profile");
      setOwnerPassword("");
    } catch (error) {
      setAccountError(error.message || "Could not reach Ratewise. Check that the server is running.");
    } finally {
      setAccountBusy(false);
    }
  }

  function logoutOwner() {
    localStorage.removeItem("ratewise-token");
    localStorage.removeItem("ratewise-owner");
    setOwner(null);
  }

  const filteredBusinesses = businesses.filter((business) => {
    const matchesSearch =
      business.name.toLowerCase().includes(search.toLowerCase()) ||
      business.category.toLowerCase().includes(search.toLowerCase()) ||
      business.location.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      category === "All categories" || business.category === category;

    return matchesSearch && matchesCategory;
  });

  function openReviewForm(
  businessName = "",
  reviewType = "Physical Store"
) {
  setSelectedBusiness(businessName);
  setBusinessLocked(Boolean(businessName));
  setExperience(reviewType);
  setRating(5);
  setReviewName("");
  setReviewText("");
  setSubmitted(false);
  setActiveBusiness(null);
  setModalOpen(true);
}

  function openBusinessDetails(business) {
    setActiveBusiness(business);
  }

  function submitReview(event) {
  event.preventDefault();

  if (!selectedBusiness.trim() || !reviewText.trim()) {
    return;
  }

  const displayName = reviewName.trim() || "Anonymous";

  const newReview = {
    name: displayName,
    business: selectedBusiness.trim(),
    type: experience,
    rating,
    text: reviewText.trim(),
    date: "Just now",
    initials:
      displayName === "Anonymous"
        ? "AN"
        : displayName.slice(0, 2).toUpperCase(),
  };

  const updatedReviews = [newReview, ...reviews];

  setReviews(updatedReviews);

  try {
    localStorage.setItem(
      "ratewise-reviews",
      JSON.stringify(updatedReviews)
    );
  } catch {
    // Review remains available during the current session.
  }

  setSubmitted(true);
}

  const businessReviews = activeBusiness
    ? reviews.filter(
        (review) => review.business === activeBusiness.name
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
      : activeBusiness?.rating;

  return (
    <div className="app-shell">
      {/* NAVIGATION */}
      <Nav owner={owner} onAccountOpen={openAccount} onLogout={logoutOwner} />

      <main>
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
              <div className="hero-card-top">
                <span className="card-label">CUSTOMER EXPERIENCE</span>
                <span className="verified-label">✓ Shared feedback</span>
              </div>

              <div className="hero-rating">
                <strong>4.8</strong>
                <div>
                  <Stars rating={5} />
                  <small>Customer rating</small>
                </div>
              </div>

              <div className="hero-card-divider" />

              <div className="hero-reviewer">
                <div className="reviewer-avatar">MS</div>
                <div>
                  <strong>Maria Santos</strong>
                  <small>Customer review</small>
                </div>
              </div>

              <p className="hero-quote">
                "Great service and a welcoming environment. I had a
                wonderful experience and would definitely come back!"
              </p>

              <div className="hero-card-bottom">
                <span>▣ Physical store</span>
                <span>Sample review</span>
              </div>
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
                placeholder="Search business name or location..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option>All categories</option>
              <option>Cafe</option>
              <option>Healthcare</option>
              <option>Retail</option>
              <option>Restaurant</option>
            </select>
          </div>

          <div className="business-grid">
            {filteredBusinesses.length > 0 ? (
              filteredBusinesses.map((business) => (
                <article
                  className="business-card clickable-business-card"
                  key={business.name}
                  onClick={() => openBusinessDetails(business)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      openBusinessDetails(business);
                    }
                  }}
                >
                  <div className={`business-art ${business.color}`}>
                    <span className="business-tag">{business.category}</span>
                    <span className="business-initials">
                      {business.initials}
                    </span>
                    <div className="art-shape" />
                  </div>

                  <div className="business-content">
                    <span className="business-location">
                      {business.location}
                    </span>
                    <h3>{business.name}</h3>

                    <div className="business-rating">
                      <Stars rating={5} size="small" />
                      <strong>{business.rating}</strong>
                      <span>({business.reviews} reviews)</span>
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
              ))
            ) : (
              <div className="empty-state">
                <span>⌕</span>
                <strong>No businesses found</strong>
                <p>Try another business name or category.</p>
              </div>
            )}
          </div>

          <p className="demo-note">
            Note: The businesses displayed are sample entries for this
            website prototype.
          </p>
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
                    <strong>4.8</strong>
                    <Stars rating={5} />
                    <small>Sample average rating</small>
                  </div>
                  <span className="dashboard-badge">Positive feedback</span>
                </div>

                <div className="dashboard-divider" />

                <div className="dashboard-stat">
                  <span>Customer reviews</span>
                  <strong>128</strong>
                </div>

                <div className="dashboard-stat">
                  <span>Physical store reviews</span>
                  <strong>76</strong>
                </div>

                <div className="dashboard-stat">
                  <span>Website reviews</span>
                  <strong>52</strong>
                </div>

                <div className="dashboard-footer">
                  <span>Ratewise preview</span>
                  <span>Sample data</span>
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
                    Your name
                  </label>

                  <input
                    className="form-control"
                    type="text"
                    placeholder="Enter your name (Optional)"
                    value={reviewName}
                    onChange={(event) => setReviewName(event.target.value)}
                  />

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
                    Your review will be displayed in the customer feedback
                    section of this prototype.
                  </p>

                  <button
                    type="submit"
                    className="submit-review"
                  >
                    Submit review <span>→</span>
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

            <div className={`business-details-banner ${activeBusiness.color}`}>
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
            {accountMode === "profile" && owner ? (
              <>
                <div className="modal-kicker">BUSINESS OWNER ACCOUNT</div>
                <h2 id="account-title">Welcome, {owner.ownerName}</h2>
                <p className="modal-intro">Your Ratewise account is set up for <strong>{owner.businessName}</strong>.</p>
                <div className="owner-account-details">
                  <span>Business</span><strong>{owner.businessName}</strong>
                  <span>Account email</span><strong>{owner.email}</strong>
                </div>
                <button className="submit-review" onClick={() => setAccountOpen(false)}>Done</button>
              </>
            ) : (
              <>
                <div className="modal-kicker">FOR BUSINESS OWNERS</div>
                <h2 id="account-title">{accountMode === "register" ? "Create your account" : "Log in to Ratewise"}</h2>
                <p className="modal-intro">{accountMode === "register" ? "Set up an account to represent your business on Ratewise." : "Manage your business owner account."}</p>
                <form onSubmit={submitAccount}>
                  {accountMode === "register" && <>
                    <label className="field-label" htmlFor="owner-name">Your name</label>
                    <input id="owner-name" className="form-control" autoComplete="name" value={ownerName} onChange={(event) => setOwnerName(event.target.value)} required />
                    <label className="field-label" htmlFor="owner-business">Business name</label>
                    <input id="owner-business" className="form-control" autoComplete="organization" value={ownerBusiness} onChange={(event) => setOwnerBusiness(event.target.value)} required />
                  </>}
                  <label className="field-label" htmlFor="owner-email">Email</label>
                  <input id="owner-email" className="form-control" type="email" autoComplete="email" value={ownerEmail} onChange={(event) => setOwnerEmail(event.target.value)} required />
                  <label className="field-label" htmlFor="owner-password">Password</label>
                  <input id="owner-password" className="form-control" type="password" autoComplete={accountMode === "register" ? "new-password" : "current-password"} minLength={accountMode === "register" ? 8 : undefined} value={ownerPassword} onChange={(event) => setOwnerPassword(event.target.value)} required />
                  {accountError && <p className="account-error" role="alert">{accountError}</p>}
                  <button type="submit" className="submit-review" disabled={accountBusy}>
                    {accountBusy ? "Please wait…" : accountMode === "register" ? "Create business account" : "Log in"}
                  </button>
                </form>
                <button className="account-switch" onClick={() => { setAccountMode(accountMode === "register" ? "login" : "register"); setAccountError(""); }}>
                  {accountMode === "register" ? "Already have an account? Log in" : "New to Ratewise? Create a business account"}
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
