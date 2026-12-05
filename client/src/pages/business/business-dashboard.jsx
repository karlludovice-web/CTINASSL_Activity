import { useMemo, useState } from "react";
import BusinessSidebar from "./business-sidebar.jsx";
import Businesses from "./businesses.jsx";
import BusinessReviews from "./business-reviews.jsx";
import "../../styles/business/business-dashboard.css";

function getBusinessReviews(reviews, ownedBusinesses) {
  const ownedNames = new Set(ownedBusinesses.map((business) => business.name?.trim().toLowerCase()).filter(Boolean));
  return reviews.filter((review) => ownedNames.has(review.business?.trim().toLowerCase()));
}

function BusinessCard({ business, reviews }) {
  const businessReviews = reviews.filter(
    (review) => review.business?.trim().toLowerCase() === business.name?.trim().toLowerCase(),
  );
  const averageRating = businessReviews.length
    ? (businessReviews.reduce((total, review) => total + Number(review.rating || 0), 0) / businessReviews.length).toFixed(1)
    : "—";

  return (
    <article className="business-dashboard-business-card">
      <div className="business-dashboard-business-icon" aria-hidden="true">
        {business.name?.slice(0, 1).toUpperCase() || "B"}
      </div>
      <div className="business-dashboard-business-info">
        <span className="business-dashboard-business-label">OWNED BUSINESS</span>
        <h3>{business.name}</h3>
        <p>{businessReviews.length} {businessReviews.length === 1 ? "review" : "reviews"} on Ratewise</p>
      </div>
      <div className="business-dashboard-business-rating">
        <span>Average rating</span>
        <strong>{averageRating}</strong>
      </div>
    </article>
  );
}

export default function BusinessDashboard({
  owner,
  businesses = [],
  reviews = [],
  businessesLoading = false,
  businessesBusy = false,
  businessesError = "",
  onAddBusiness,
}) {
  const [activeSection, setActiveSection] = useState("dashboard");
  const businessReviews = useMemo(
    () => getBusinessReviews(reviews, businesses),
    [reviews, businesses],
  );
  const averageRating = businessReviews.length
    ? (businessReviews.reduce((total, review) => total + Number(review.rating || 0), 0) / businessReviews.length).toFixed(1)
    : "—";

  return (
    <section className="business-dashboard" aria-label="Business owner dashboard">
      <BusinessSidebar
        owner={owner}
        activeSection={activeSection}
        onSectionChange={setActiveSection}
      />

      <div className="business-dashboard-content">
        {activeSection === "businesses" ? (
          <Businesses
            businesses={businesses}
            loading={businessesLoading}
            busy={businessesBusy}
            error={businessesError}
            onAddBusiness={onAddBusiness}
          />
        ) : activeSection === "business-reviews" ? (
          <BusinessReviews owner={owner} businesses={businesses} reviews={reviews} />
        ) : (
          <>
            <header className="business-dashboard-heading">
              <span className="business-dashboard-kicker">RATEWISE FOR BUSINESS</span>
              <h1>Welcome, {owner?.ownerName || "Business owner"}</h1>
              <p>Here’s an overview of your businesses and their customer feedback.</p>
            </header>

            <div className="business-dashboard-stats">
              <article className="business-dashboard-stat">
                <span>Owned businesses</span>
                <strong>{businesses.length}</strong>
                <small>Connected to this account</small>
              </article>
              <article className="business-dashboard-stat">
                <span>Customer reviews</span>
                <strong>{businessReviews.length}</strong>
                <small>Reviews for your businesses</small>
              </article>
              <article className="business-dashboard-stat">
                <span>Average rating</span>
                <strong>{averageRating}</strong>
                <small>{businessReviews.length ? "Based on your reviews" : "No reviews yet"}</small>
              </article>
            </div>

            <div className="business-dashboard-section-heading">
              <div><h2>Your businesses</h2><p>Businesses connected to your owner account.</p></div>
              <button type="button" onClick={() => setActiveSection("businesses")}>View businesses</button>
            </div>
            {businessesLoading ? (
              <div className="businesses-empty-state">Loading your businesses…</div>
            ) : businesses.length ? (
              <div className="business-dashboard-business-list">
                {businesses.slice(0, 3).map((business) => (
                  <BusinessCard key={business.id || business._id || business.name} business={business} reviews={reviews} />
                ))}
                {businesses.length > 3 && (
                  <button type="button" className="business-dashboard-more" onClick={() => setActiveSection("businesses")}>
                    View all {businesses.length} businesses
                  </button>
                )}
              </div>
            ) : (
              <div className="businesses-empty-state">
                <strong>No businesses yet</strong>
                <p>Open Businesses in the sidebar to add your first business.</p>
              </div>
            )}

            <div className="business-dashboard-review-summary">
              <h2>Review activity</h2>
              <div><span>Physical store</span><strong>{businessReviews.filter((review) => review.type === "Physical Store").length}</strong></div>
              <div><span>Website</span><strong>{businessReviews.filter((review) => review.type === "Website").length}</strong></div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
