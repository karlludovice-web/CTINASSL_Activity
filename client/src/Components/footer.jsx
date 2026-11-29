import "./footer.css";

function Footer({ Brand, openReviewForm }) {
  return (
    <footer className="footer">
      <div className="footer-top">
        <div className="footer-brand">
          <Brand />
          <p>
            Connecting customer experiences with businesses
            that want to improve.
          </p>
        </div>

        <div className="footer-column">
          <strong>Explore</strong>
          <a href="#home">Home</a>
          <a href="#about">About Ratewise</a>
          <a href="#businesses">Businesses</a>
        </div>

        <div className="footer-column">
          <strong>For customers</strong>
          <a href="#how-it-works">How it works</a>
          <a href="#businesses">Find a business</a>
          <button onClick={openReviewForm}>Write a review</button>
        </div>

        <div className="footer-column">
          <strong>For businesses</strong>
          <a href="#business-owners">Business owners</a>
          <a href="#business-owners">Customer feedback</a>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© 2026 Ratewise. All rights reserved.</span>
        <span>Built to make customer feedback matter.</span>
      </div>
    </footer>
  );
}

export default Footer;
