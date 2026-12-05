import { useEffect, useState } from "react";
import "../../styles/customer/customer-settings.css";
import CustomerSettingsSidebar from "./customer-settings-sidebar.jsx";

export default function CustomerSettings({
  customer,
  error,
  busy,
  onSave,
  onChangePassword,
  onSavePreferences,
  onCancel,
  onClearError,
}) {
  const [name, setName] = useState(customer?.name ?? "");
  const [email, setEmail] = useState(customer?.email ?? "");
  const [saved, setSaved] = useState(false);
  const [activeSection, setActiveSection] = useState("profile");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [reviewDisplayName, setReviewDisplayName] = useState(customer?.reviewDisplayName || "full");
  const [preferencesSaved, setPreferencesSaved] = useState(false);
  const hasChanges =
    name.trim() !== (customer?.name ?? "") ||
    email.trim() !== (customer?.email ?? "");

  useEffect(() => {
    setName(customer?.name ?? "");
    setEmail(customer?.email ?? "");
    setSaved(false);
    setReviewDisplayName(customer?.reviewDisplayName || "full");
    setPreferencesSaved(false);
  }, [customer]);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaved(false);
    const didSave = await onSave?.({
      ...customer,
      name: name.trim(),
      email: email.trim(),
    });
    setSaved(Boolean(didSave));
  }

  function discardChanges() {
    setName(customer?.name ?? "");
    setEmail(customer?.email ?? "");
    setSaved(false);
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    setPasswordError("");
    setPasswordSaved(false);
    onClearError?.();
    if (newPassword !== confirmPassword) {
      setPasswordError("The new passwords do not match.");
      return;
    }
    const didChange = await onChangePassword?.({
      currentPassword,
      newPassword,
    });
    if (didChange) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordSaved(true);
    }
  }

  async function handlePreferencesSubmit(event) {
    event.preventDefault();
    setPreferencesSaved(false);
    onClearError?.();
    const didSave = await onSavePreferences?.({ reviewDisplayName });
    setPreferencesSaved(Boolean(didSave));
  }

  function selectSection(section) {
    setActiveSection(section);
    setPasswordError("");
    setPasswordSaved(false);
    onClearError?.();
  }

  return (
    <section
      className="customer-settings"
      aria-labelledby="customer-settings-title"
    >
      <div className="customer-settings-heading">
        <span className="customer-settings-kicker">ACCOUNT PREFERENCES</span>
        <h1 id="customer-settings-title">Your settings</h1>
        <p>Keep your Ratewise account details up to date.</p>
      </div>

      <div className="customer-settings-layout">
        <CustomerSettingsSidebar
          customer={customer}
          activeSection={activeSection}
          onSectionChange={selectSection}
        />

        <div className="customer-settings-main">
          {activeSection === "profile" ? (
            <>
              <div className="customer-settings-card-heading">
                <div>
                  <span className="customer-settings-section-kicker">
                    PROFILE
                  </span>
                  <h2>Personal information</h2>
                  <p>Update the name and email address on your account.</p>
                </div>
                <span
                  className="customer-settings-edit-mark"
                  aria-hidden="true"
                >
                  ✎
                </span>
              </div>

              <form className="customer-settings-form" onSubmit={handleSubmit}>
                <label htmlFor="customer-settings-name">Full name</label>
                <input
                  id="customer-settings-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    setSaved(false);
                  }}
                  required
                />
                <label htmlFor="customer-settings-email">Email address</label>
                <input
                  id="customer-settings-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setSaved(false);
                  }}
                  required
                />
                <small className="customer-settings-field-note">
                  Use this email address when you log in to Ratewise.
                </small>
                {error && (
                  <p className="customer-settings-error" role="alert">
                    {error}
                  </p>
                )}
                {saved && (
                  <p className="customer-settings-success" role="status">
                    Your account details have been saved.
                  </p>
                )}
                <div className="customer-settings-actions">
                  <button
                    type="button"
                    className="customer-settings-cancel"
                    onClick={discardChanges}
                    disabled={!hasChanges || busy}
                  >
                    Discard changes
                  </button>
                  <button
                    type="submit"
                    className="customer-settings-save"
                    disabled={busy || !hasChanges}
                  >
                    {busy ? "Saving…" : "Save changes"}
                  </button>
                </div>
              </form>
            </>
          ) : activeSection === "security" ? (
            <>
              <div className="customer-settings-card-heading">
                <div>
                  <span className="customer-settings-section-kicker">
                    SECURITY
                  </span>
                  <h2>Change password</h2>
                  <p>
                    Choose a new password to keep your Ratewise account secure.
                  </p>
                </div>
                <span
                  className="customer-settings-edit-mark"
                  aria-hidden="true"
                >
                  ⌑
                </span>
              </div>
              <div className="customer-settings-security-note">
                <strong>Password requirements</strong>
                <span>
                  Use at least 8 characters. Your current password is required
                  to make this change.
                </span>
              </div>
              <form
                className="customer-settings-form"
                onSubmit={handlePasswordSubmit}
              >
                <label htmlFor="customer-current-password">
                  Current password
                </label>
                <input
                  id="customer-current-password"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => {
                    setCurrentPassword(event.target.value);
                    setPasswordSaved(false);
                  }}
                  required
                />
                <label htmlFor="customer-new-password">New password</label>
                <input
                  id="customer-new-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  value={newPassword}
                  onChange={(event) => {
                    setNewPassword(event.target.value);
                    setPasswordSaved(false);
                  }}
                  required
                />
                <label htmlFor="customer-confirm-password">
                  Confirm new password
                </label>
                <input
                  id="customer-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                    setPasswordSaved(false);
                  }}
                  required
                />
                {(passwordError || error) && (
                  <p className="customer-settings-error" role="alert">
                    {passwordError || error}
                  </p>
                )}
                {passwordSaved && (
                  <p className="customer-settings-success" role="status">
                    Your password has been changed.
                  </p>
                )}
                <div className="customer-settings-actions">
                  <button
                    type="submit"
                    className="customer-settings-save"
                    disabled={busy}
                  >
                    {busy ? "Updating…" : "Update password"}
                  </button>
                </div>
              </form>
            </>
          ) : (
            <>
              <div className="customer-settings-card-heading">
                <div>
                  <span className="customer-settings-section-kicker">REVIEWS</span>
                  <h2>Review preferences</h2>
                  <p>Choose how your name appears when you share a review.</p>
                </div>
                <span className="customer-settings-edit-mark" aria-hidden="true">☷</span>
              </div>
              <form className="customer-settings-form" onSubmit={handlePreferencesSubmit}>
                <label htmlFor="customer-review-display-name">Display name on reviews</label>
                <select
                  id="customer-review-display-name"
                  className="customer-settings-select"
                  value={reviewDisplayName}
                  onChange={(event) => { setReviewDisplayName(event.target.value); setPreferencesSaved(false); }}
                >
                  <option value="full">Full name ({customer?.name || "your name"})</option>
                  <option value="first_name">First name only</option>
                  <option value="anonymous">Anonymous</option>
                </select>
                <small className="customer-settings-field-note">The name is filled in by default, and you can edit it in the review form before submitting.</small>

                {error && <p className="customer-settings-error" role="alert">{error}</p>}
                {preferencesSaved && <p className="customer-settings-success" role="status">Your review preferences have been saved.</p>}
                <div className="customer-settings-actions">
                  <button type="submit" className="customer-settings-save" disabled={busy}>{busy ? "Saving…" : "Save preferences"}</button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
