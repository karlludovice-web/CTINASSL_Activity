import { useState } from "react";
import "../../styles/business/businesses.css";

export default function Businesses({ businesses = [], loading, busy, error, onAddBusiness }) {
  const [formOpen, setFormOpen] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const [formError, setFormError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");
    const success = await onAddBusiness?.(businessName.trim());
    if (success) {
      setBusinessName("");
      setFormOpen(false);
    }
  }

  return (
    <section className="businesses-page" aria-labelledby="businesses-title">
      <header className="businesses-page-heading">
        <div>
          <span className="businesses-page-kicker">BUSINESS MANAGEMENT</span>
          <h1 id="businesses-title">Your businesses</h1>
          <p>Manage the businesses linked to your Ratewise owner account.</p>
        </div>
        <button type="button" className="businesses-add-button" onClick={() => { setFormOpen((open) => !open); setFormError(""); }}>
          <span aria-hidden="true">＋</span> Add new business
        </button>
      </header>

      {error && !formOpen && <p className="businesses-error businesses-page-error" role="alert">{error}</p>}

      {formOpen && (
        <form className="businesses-add-form" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="new-business-name">Business name</label>
            <input
              id="new-business-name"
              value={businessName}
              onChange={(event) => setBusinessName(event.target.value)}
              placeholder="Enter your business name"
              autoComplete="organization"
              required
              autoFocus
            />
          </div>
          {formError && <p className="businesses-error" role="alert">{formError}</p>}
          <div className="businesses-form-actions">
            <button type="button" className="businesses-cancel-button" onClick={() => { setFormOpen(false); setBusinessName(""); setFormError(""); }}>
              Cancel
            </button>
            <button type="submit" className="businesses-save-button" disabled={busy || !businessName.trim()}>
              {busy ? "Adding…" : "Add business"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="businesses-empty-state">Loading your businesses…</div>
      ) : businesses.length ? (
        <div className="businesses-list">
          {businesses.map((business) => (
            <article className="businesses-list-card" key={business.id || business._id || business.name}>
              <span className="businesses-list-icon" aria-hidden="true">{business.name?.slice(0, 1).toUpperCase() || "B"}</span>
              <div className="businesses-list-info">
                <small>OWNED BUSINESS</small>
                <h2>{business.name}</h2>
                <p>Owner: {business.ownerName || "You"}</p>
              </div>
              <span className="businesses-status">Active</span>
            </article>
          ))}
        </div>
      ) : (
        <div className="businesses-empty-state">
          <strong>No businesses yet</strong>
          <p>Add your first business to manage it in Ratewise.</p>
        </div>
      )}
    </section>
  );
}
