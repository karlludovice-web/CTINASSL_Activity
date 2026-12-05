import "../../styles/customer/customer-reviews.css";

function Stars({ rating }) {
  return <span className="customer-review-stars" aria-label={`${rating} out of 5 stars`}>{"★".repeat(Number(rating) || 0)}<span>{"★".repeat(5 - (Number(rating) || 0))}</span></span>;
}

export default function CustomerReviews({ customer, reviews = [], loading, error, onBack }) {
  return (
    <main className="customer-reviews-page">
      <section className="customer-reviews-header">
        <div>
          <span className="customer-reviews-kicker">CUSTOMER ACCOUNT</span>
          <h1>My reviews</h1>
          <p>Reviews you’ve shared with businesses on Ratewise.</p>
        </div>
        <button type="button" className="customer-reviews-back" onClick={onBack}>← Back to Ratewise</button>
      </section>

      <section className="customer-reviews-list" aria-live="polite">
        {loading ? (
          <div className="customer-reviews-empty">Loading your reviews…</div>
        ) : error ? (
          <div className="customer-reviews-empty customer-reviews-error">{error}</div>
        ) : reviews.length ? (
          reviews.map((review) => (
            <article className="customer-review-card" key={review.id || `${review.business}-${review.createdAt}`}>
              <div className="customer-review-topline">
                <div>
                  <span className="customer-review-label">REVIEWED BUSINESS</span>
                  <h2>{review.businessName || review.business}</h2>
                </div>
                <span className="customer-review-date">{review.date || "Recently"}</span>
              </div>
              <div className="customer-review-meta">
                <Stars rating={review.rating} />
                <span>{review.rating} / 5</span>
                <span className="customer-review-dot">·</span>
                <span>{review.type || "Customer review"}</span>
              </div>
              <p className="customer-review-text">{review.text}</p>
              <div className="customer-review-author">
                <span className="customer-review-avatar">{(customer?.name || "C").slice(0, 1).toUpperCase()}</span>
                <span>Written by <strong>{review.authorName || customer?.name || "You"}</strong></span>
              </div>
            </article>
          ))
        ) : (
          <div className="customer-reviews-empty">
            <span className="customer-reviews-empty-icon">☆</span>
            <h2>You haven’t written any reviews yet</h2>
            <p>Your reviews will appear here after you share feedback about a business.</p>
            <button type="button" className="customer-reviews-back" onClick={onBack}>Explore businesses</button>
          </div>
        )}
      </section>
    </main>
  );
}
