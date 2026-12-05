import { useEffect, useState } from "react";
import "../../styles/business/business-settings.css";

export default function BusinessSettings({ owner, error, busy, onSave, onCancel }) {
  const [ownerName, setOwnerName] = useState(owner?.ownerName ?? "");
  const [businessName, setBusinessName] = useState(owner?.businessName ?? "");
  const [saved, setSaved] = useState(false);
  const hasChanges = ownerName.trim() !== (owner?.ownerName ?? "") ||
    businessName.trim() !== (owner?.businessName ?? "");

  useEffect(() => {
    setOwnerName(owner?.ownerName ?? "");
    setBusinessName(owner?.businessName ?? "");
    setSaved(false);
  }, [owner]);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaved(false);
    const didSave = await onSave?.({
      ownerName: ownerName.trim(),
      businessName: businessName.trim(),
    });
    setSaved(Boolean(didSave));
  }

  function discardChanges() {
    setOwnerName(owner?.ownerName ?? "");
    setBusinessName(owner?.businessName ?? "");
    setSaved(false);
  }

  return (
    <section className="business-settings" aria-labelledby="business-settings-title">
      <button type="button" className="business-settings-back" onClick={onCancel}>
        <span aria-hidden="true">←</span> Back to Ratewise
      </button>

      <div className="business-settings-heading">
        <span className="business-settings-kicker">BUSINESS ACCOUNT</span>
        <h1 id="business-settings-title">Business settings</h1>
        <p>Manage the contact and business details connected to your account.</p>
      </div>

      <div className="business-settings-card">
        <div className="business-settings-card-heading">
          <div>
            <span className="business-settings-section-kicker">PROFILE</span>
            <h2>Business information</h2>
            <p>Keep your owner and business names up to date.</p>
          </div>
          <span className="business-settings-mark" aria-hidden="true">▣</span>
        </div>

        <form className="business-settings-form" onSubmit={handleSubmit}>
          <label htmlFor="business-settings-owner-name">Owner name</label>
          <input
            id="business-settings-owner-name"
            type="text"
            autoComplete="name"
            value={ownerName}
            onChange={(event) => setOwnerName(event.target.value)}
            required
          />

          <label htmlFor="business-settings-business-name">Business name</label>
          <input
            id="business-settings-business-name"
            type="text"
            autoComplete="organization"
            value={businessName}
            onChange={(event) => setBusinessName(event.target.value)}
            required
          />

          <label htmlFor="business-settings-email">Account email</label>
          <input id="business-settings-email" type="email" value={owner?.email ?? ""} readOnly />
          <small className="business-settings-note">Your account email is used to log in and can’t be changed here.</small>

          {error && <p className="business-settings-error" role="alert">{error}</p>}
          {saved && <p className="business-settings-success" role="status">Your business settings have been saved.</p>}

          <div className="business-settings-actions">
            <button type="button" className="business-settings-discard" onClick={discardChanges} disabled={!hasChanges || busy}>
              Discard changes
            </button>
            <button type="submit" className="business-settings-save" disabled={!hasChanges || busy}>
              {busy ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
