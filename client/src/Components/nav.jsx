import React, { useState } from "react";
import "./nav.css";

function Nav({ owner, onAccountOpen, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => {
    setMenuOpen(false);
  };

  return (
    <header className="rh-navbar">
      <div className="rh-nav-container">

        {/* LOGO */}
        <a href="/" className="rh-brand" onClick={closeMenu}>
          <span className="rh-brand-icon">R</span>
          <span>
            Rate<span className="rh-brand-blue">wise</span>
          </span>
        </a>

        {/* NAVIGATION LINKS */}
        <nav className={`rh-nav-links ${menuOpen ? "open" : ""}`}>
          <a href="/" onClick={closeMenu}>Home</a>
          <a href="/#about" onClick={closeMenu}>About</a>
          <a href="/#businesses" onClick={closeMenu}>Businesses</a>
          <a href="/#how-it-works" onClick={closeMenu}>How It Works</a>
          <a href="/#reviews" onClick={closeMenu}>Reviews</a>
        </nav>

        {/* NAVIGATION ACTIONS */}
        <div className={`rh-nav-actions ${owner ? "has-owner" : ""}`}>
          {owner ? (
            <>
              <button className="rh-login-btn" onClick={onAccountOpen}>
                {owner.businessName}
              </button>
              <button className="rh-join-btn" onClick={onLogout}>Log out</button>
            </>
          ) : (
            <>
              <button className="rh-login-btn" onClick={() => onAccountOpen("login")}>
                Log in
              </button>
              <button className="rh-join-btn" onClick={() => onAccountOpen("register")}>
                Business account <span>→</span>
              </button>
            </>
          )}
        </div>

        {/* MOBILE MENU BUTTON */}
        <button
          className="rh-mobile-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? "✕" : "☰"}
        </button>

      </div>
    </header>
  );
}

export default Nav;
