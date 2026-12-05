import "../styles/login.css";

export default function Login({
  email,
  onEmailChange,
  password,
  onPasswordChange,
  error,
  busy,
  onSubmit,
  onCreateAccount,
}) {
  return (
    <div className="login-page">
      <div className="modal-kicker">WELCOME BACK</div>
      <h2 id="account-title">Log in to Ratewise</h2>
      <p className="modal-intro">
        Use the email and password for your customer or business account.
      </p>
      <form className="login-form" onSubmit={onSubmit}>
        <label className="field-label" htmlFor="login-email">Email</label>
        <input
          id="login-email"
          className="form-control"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => onEmailChange(event.target.value)}
          required
        />
        <label className="field-label" htmlFor="login-password">Password</label>
        <input
          id="login-password"
          className="form-control"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => onPasswordChange(event.target.value)}
          required
        />
        {error && <p className="login-error" role="alert">{error}</p>}
        <button type="submit" className="submit-review" disabled={busy}>
          {busy ? "Please wait…" : "Log in"}
        </button>
      </form>
      <button className="login-switch" onClick={onCreateAccount}>
        New to Ratewise? Sign up
      </button>
    </div>
  );
}
