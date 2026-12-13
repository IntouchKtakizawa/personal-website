import { profile } from "../../data/content";
import { footer } from "../../data/copy";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-inner">
        <p>© 2026 {profile.fullName} · Bangkok</p>
        <p>
          Last updated {profile.updated}. {footer.credit}
        </p>
        <p>
          <a href="#build-notes">How it’s built</a> · <a href="#top">Back to top ↑</a>
        </p>
      </div>
    </footer>
  );
}
