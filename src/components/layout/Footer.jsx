import { Heart, Shirt } from "lucide-react";

export default function Footer({ onNavigate }) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="app-footer">
      <div className="footer-brand">
        <span className="footer-brand-icon">
          <Shirt size={18} />
        </span>
        <div>
          <strong>ShivCloset</strong>
          <p>Your wardrobe, thoughtfully organized.</p>
        </div>
      </div>

      <nav className="footer-nav" aria-label="Footer navigation">
        <button type="button" onClick={() => onNavigate("overview")}>
          Overview
        </button>
        <button type="button" onClick={() => onNavigate("settings")}>
          Settings
        </button>
      </nav>

      <p className="footer-copyright">
        © {currentYear} ShivCloset. Made with{" "}
        <Heart size={13} aria-label="love" /> for your style.
      </p>
    </footer>
  );
}
