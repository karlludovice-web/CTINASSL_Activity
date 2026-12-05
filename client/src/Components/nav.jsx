import React, { useState } from "react";
import "./nav.css";

function Nav({ owner, customer, onAccountOpen, onLogout, onReviewsOpen, onNavigateHome }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const account = owner || customer;

  const closeMenu = () => {
    setMenuOpen(false);
  };

  return (
    <header className="rh-navbar">
      <div className="rh-nav-container">

        {/* LOGO */}
        <a href={customer ? "#home" : "/"} className="rh-brand" onClick={(event) => {
          closeMenu();
          if (customer && onNavigateHome) { event.preventDefault(); onNavigateHome(); }
        }}>
          <span className="rh-brand-icon">R</span>
          <span>
            Rate<span className="rh-brand-blue">wise</span>
          </span>
        </a>

        {/* NAVIGATION LINKS */}
        <nav className={`rh-nav-links ${menuOpen ? "open" : ""}`}>
          <a href={customer ? "#home" : "/"} onClick={(event) => {
            closeMenu();
            if (customer && onNavigateHome) { event.preventDefault(); onNavigateHome(); }
          }}>Home</a>
          <a href="/#about" onClick={closeMenu}>About</a>
          <a href="/#businesses" onClick={closeMenu}>Businesses</a>
          <a href="/#how-it-works" onClick={closeMenu}>How It Works</a>
          <a href={customer ? "#customer-reviews" : "/#reviews"} onClick={(event) => {
            closeMenu();
            if (customer && onReviewsOpen) { event.preventDefault(); onReviewsOpen(); }
          }}>Reviews</a>
        </nav>

        {/* NAVIGATION ACTIONS */}
        <div className={`rh-nav-actions ${account ? "has-owner" : ""}`}>
          {account ? (
            <>
              <button className="rh-login-btn" onClick={() => onAccountOpen()}>
                {owner ? owner.businessName : customer.name}
              </button>
              <button className="rh-join-btn" onClick={onLogout}>Log out</button>
            </>
          ) : (
            <>
              <button className="rh-login-btn" onClick={() => onAccountOpen("login")}>
                Log in
              </button>
              <button className="rh-join-btn" onClick={() => onAccountOpen("signup-choice")}>
                Sign up <span>→</span>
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
