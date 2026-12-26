import {
  FaFilm,
  FaGithub,
  FaLinkedin,
} from "react-icons/fa6";
import { Link } from "react-router-dom";
import "../../styles/Footer.css";

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">
        {/* Brand */}
        <div className="footer-brand">
          <Link to="/" className="footer-logo">
            <FaFilm />
            <span>
              Grab <strong>MyShow</strong>
            </span>
          </Link>

          <p>
            Explore movies, save favourites and try a demo booking.
          </p>
        </div>

        {/* Quick Links */}
        <div className="footer-links">
          <h4>Quick Links</h4>

          <Link to="/">Home</Link>
          <Link to="/upcoming">Upcoming</Link>
          <Link to="/wishlist">Wishlist</Link>
        </div>

        {/* Company */}
        <div className="footer-links">
          <h4>Company</h4>

          <Link to="/about">About Me</Link>
          <Link to="/contact">Contact Us</Link>
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms &amp; Conditions</Link>
        </div>

        {/* Social */}
        <div className="footer-social">
          <h4>Connect</h4>

          <div className="social-icons">
            <a
              href="https://github.com/Arpitrout892"
              aria-label="Arpit Rout on GitHub"
              target="_blank"
              rel="noreferrer"
            >
              <FaGithub />
            </a>

            <a
              href="https://www.linkedin.com/in/arpit-rout-2190a0290/"
              aria-label="Arpit Rout on LinkedIn"
              target="_blank"
              rel="noreferrer"
            >
              <FaLinkedin />
            </a>

          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <p>© 2026 GrabMyShow. All rights reserved.</p>
        <p>Portfolio project by Arpit Rout</p>
      </div>
    </footer>
  );
}

export default Footer;
