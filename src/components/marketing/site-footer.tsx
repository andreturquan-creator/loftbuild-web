import { BrandLockup } from './brand-lockup';

export function SiteFooter({ onBookDemo }: { readonly onBookDemo: () => void }) {
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div className="footer-brand">
          <BrandLockup id="lb-marketing-mark-footer" />
          <p>
            The lead engine for loft conversion teams. Capture, grade and reply before the lead
            cools.
          </p>
        </div>
        <nav className="footer-col" aria-label="Product links">
          <p className="footer-title">Product</p>
          <a href="#product">Capabilities</a>
          <a href="#how">How it works</a>
          <a href="#demo">Live demo</a>
          <a href="#why">Why LoftBuild.os</a>
        </nav>
        <nav className="footer-col" aria-label="Company links">
          <p className="footer-title">Company</p>
          <a href="#faq">FAQ</a>
          <a href="#top">Back to top</a>
          <button className="footer-link" type="button" onClick={onBookDemo}>
            Book a demo
          </button>
        </nav>
      </div>
      <div className="wrap footer-bottom">
        <p>© 2026 LoftBuild.os</p>
        <p>Sample content and demo data.</p>
      </div>
    </footer>
  );
}
