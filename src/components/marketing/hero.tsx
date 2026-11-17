import { ArrowDown, ArrowRight, ChevronDown } from './icons';

type Lead = {
  readonly initials: string;
  readonly name: string;
  readonly meta: string;
  readonly score: string;
  readonly tone: 'hot' | 'warm' | 'cool';
  readonly time: string;
  readonly isNew?: boolean;
  readonly late?: boolean;
};

const LEADS: readonly Lead[] = [
  { initials: 'AH', name: 'Amelia Hart', meta: 'Loft conversion · SW London', score: '87 Hot', tone: 'hot', time: '00:38', isNew: true },
  { initials: 'DO', name: 'Daniel Okafor', meta: 'Dormer loft · N7', score: '74 Warm', tone: 'warm', time: '01:12 late', late: true },
  { initials: 'PS', name: 'Priya Shah', meta: 'Loft + ensuite · E17', score: '62 Warm', tone: 'warm', time: '02:04' },
  { initials: 'TW', name: 'Tom Wallis', meta: 'Hip-to-gable · SE22', score: '41 Cool', tone: 'cool', time: '04:31' },
];

export function Hero({ onBookDemo }: { readonly onBookDemo: () => void }) {
  return (
    <section className="hero" id="top">
      <div className="wrap">
        <div className="hero-grid">
          <div className="hero-copy">
            <p className="eyebrow eyebrow-hero">
              <span className="pulse" aria-hidden="true" /> AI lead engine for loft conversion teams
            </p>
            <h1>
              Be first.
              <br />
              Win the loft<span className="h1-dot">.</span>
            </h1>
            <p className="hero-sub">
              LoftBuild.os catches every Facebook lead the moment it lands, grades how ready the
              homeowner is, and starts a personal follow-up in under a minute — before your
              competitor has finished reading the form.
            </p>
            <div className="hero-actions">
              <button className="btn btn-primary" type="button" onClick={onBookDemo}>
                Book a demo
                <ArrowRight />
              </button>
              <a className="btn btn-ghost btn-on-dark" href="#demo">
                Run a test lead
                <ArrowDown />
              </a>
            </div>
            <p className="hero-note">
              Built for teams running Facebook Lead Ads. No lead left waiting.
            </p>
          </div>

          <div className="hero-visual">
            <div
              className="inbox-card"
              role="group"
              aria-label="Product preview: lead inbox with AI warmth scores"
            >
              <span className="inbox-toast">
                <span className="toast-dot" aria-hidden="true" /> New lead scored · 0.9s
              </span>
              <div className="inbox-head">
                <div className="ws-switch">
                  <span className="ws-mark">N</span>
                  <span>Northline Lofts</span>
                  <ChevronDown />
                </div>
                <span className="live-badge">
                  <span className="live-dot" aria-hidden="true" /> Live
                </span>
              </div>
              <div className="inbox-titlebar">
                <div>
                  <p className="inbox-kicker">Lead inbox</p>
                  <p className="inbox-sub">4 new · 1 past SLA</p>
                </div>
                <span className="sla-chip">First reply &lt; 60s</span>
              </div>
              <ul className="lead-list">
                {LEADS.map((lead) => (
                  <li key={lead.initials} className={`lead-row${lead.isNew ? ' is-new' : ''}`}>
                    <span className="avatar">{lead.initials}</span>
                    <div className="lead-main">
                      <span className="lead-name">{lead.name}</span>
                      <span className="lead-meta">{lead.meta}</span>
                    </div>
                    <div className="lead-side">
                      <span className={`score score-${lead.tone}`}>{lead.score}</span>
                      <span className={`lead-time${lead.late ? ' is-late' : ''}`}>{lead.time}</span>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="inbox-foot">
                <span>SLA watchdog active</span>
                <span className="foot-link">
                  Open inbox
                  <ArrowRight />
                </span>
              </div>
            </div>
            <p className="visual-note">Sample workspace — live lead inbox.</p>
          </div>
        </div>

        <div className="integration-row">
          <p className="integration-label">Connects to</p>
          <ul className="integration-list">
            <li>Meta Lead Ads</li>
            <li>Stripe</li>
            <li>Twilio</li>
            <li>SendGrid</li>
          </ul>
          <p className="integration-note">One handoff, no copy-paste.</p>
        </div>
      </div>
    </section>
  );
}
