import "../../styles/business/business-reviews.css";

function Stars({ rating }) {
  const score = Math.max(0, Math.min(5, Number(rating) || 0));
  return (
    <span className="business-reviews-stars" aria-label={`${score} out of 5 stars`}>
      {"★".repeat(score)}<span>{"★".repeat(5 - score)}</span>
    </span>
  );
}

export default function BusinessReviews({ owner, businesses = [], reviews = [] }) {
  const ownedNames = new Set(
    businesses.map((business) => business.name?.trim().toLowerCase()).filter(Boolean),
  );
  const businessReviews = reviews.filter((review) =>
    ownedNames.has(String(review.business || review.businessName || "").trim().toLowerCase()),
  );

  return (
    <section className="business-reviews-page" aria-labelledby="business-reviews-title">
      <header className="business-reviews-heading">
        <span className="business-reviews-kicker">CUSTOMER FEEDBACK</span>
        <h1 id="business-reviews-title">Business Reviews</h1>
        <p>Customer feedback for the businesses connected to {owner?.ownerName || "your account"}.</p>
      </header>

      <div className="business-reviews-summary">
        <strong>{businessReviews.length}</strong>
        <span>{businessReviews.length === 1 ? "review" : "reviews"} across {businesses.length} {businesses.length === 1 ? "business" : "businesses"}</span>
      </div>

      {businessReviews.length ? (
        <div className="business-reviews-list">
          {businessReviews.map((review, index) => (
            <article className="business-review-card" key={review.id || `${review.business}-${review.date}-${index}`}>
              <div className="business-review-top">
                <div>
                  <span className="business-review-business-label">BUSINESS</span>
                  <h2>{review.business || review.businessName}</h2>
                </div>
                <time>{review.date || "Recently"}</time>
              </div>
              <div className="business-review-rating-line">
                <Stars rating={review.rating} />
                <strong>{review.rating} / 5</strong>
                <span className="business-review-separator">·</span>
                <span>{review.type || "Customer review"}</span>
              </div>
              <p className="business-review-text">{review.text}</p>
              <div className="business-review-author">
                <span className="business-review-avatar">{review.initials || String(review.name || "C").slice(0, 1).toUpperCase()}</span>
                <span>Reviewed by <strong>{review.name || "Customer"}</strong></span>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="business-reviews-empty">
          <span aria-hidden="true">☆</span>
          <h2>No customer reviews yet</h2>
          <p>Reviews customers leave for your businesses will appear here.</p>
        </div>
      )}
    </section>
  );
}
