import { ArrowRight } from './icons';

export function ProductModules() {
  return (
    <section className="section section-paper" id="product">
      <div className="wrap">
        <div className="section-head">
          <p className="eyebrow">The system</p>
          <h2>Five modules. One clean handoff.</h2>
          <p className="lede">
            Built as a modular monolith, so each part does its job without leaking into the next.
            Tenancy, billing, discovery, scoring and outreach stay on their own side of the line.
          </p>
        </div>

        <div className="bento">
          <article className="bento-card span-4">
            <p className="card-kicker">Tenancy</p>
            <h3>One workspace per brand</h3>
            <p>
              Every workspace keeps its own leads, users, sequences and billing. Switch brand or
              region without mixing a single record.
            </p>
            <div className="card-visual">
              <div className="ws-stack">
                <div className="ws-row is-active">
                  <span className="ws-swatch">N</span>
                  <span className="ws-name">Northline Lofts</span>
                  <span className="ws-count">128 leads</span>
                </div>
                <div className="ws-row">
                  <span className="ws-swatch ws-swatch-2">C</span>
                  <span className="ws-name">City Lofts</span>
                  <span className="ws-count">74 leads</span>
                </div>
                <div className="ws-row">
                  <span className="ws-swatch ws-swatch-3">K</span>
                  <span className="ws-name">Kent &amp; Co</span>
                  <span className="ws-count">51 leads</span>
                </div>
              </div>
            </div>
          </article>

          <article className="bento-card span-2">
            <p className="card-kicker">Intake</p>
            <h3>Facebook in, clean record out</h3>
            <p>
              Lead Ads webhooks land in seconds, mapped to the right ad account and de-duplicated
              before anyone sees them.
            </p>
            <div className="card-visual">
              <div className="flowline flowline-tight">
                <span className="mini-chip">Meta</span>
                <ArrowRight />
                <span className="mini-chip">LB-2481</span>
              </div>
              <p className="mini-meta">Mapped · not a duplicate</p>
            </div>
          </article>

          <article className="bento-card span-2">
            <p className="card-kicker">Scoring</p>
            <h3>Warmth with reasons</h3>
            <p>
              Scope, budget signals, timeline and intent become a grade your team can argue with —
              and act on.
            </p>
            <div className="card-visual">
              <div className="score-inline">
                <span className="score-big">87</span>
                <span className="score-tag">Hot</span>
              </div>
              <div className="meter">
                <span style={{ width: '87%' }} />
              </div>
            </div>
          </article>

          <article className="bento-card span-4 is-invert">
            <p className="card-kicker">Outreach</p>
            <h3>Follow-up that sounds like you</h3>
            <p>
              SMS and email sequences written for loft enquiries, with call tasks for the moments
              that need a human. The first message leaves before the lead cools.
            </p>
            <div className="card-visual">
              <div className="mini-chat">
                <p className="bubble bubble-mini">Hi Amelia — free for a quick call this week?</p>
                <div className="mini-row">
                  <span className="mini-chip mini-chip-dark">Email · intro + booking link</span>
                  <span className="mini-state">Queued</span>
                </div>
                <div className="mini-row">
                  <span className="mini-chip mini-chip-dark">Call task · Sam</span>
                  <span className="mini-state">Assigned</span>
                </div>
              </div>
            </div>
          </article>

          <article className="bento-card span-3">
            <p className="card-kicker">SLA</p>
            <h3>An SLA that holds</h3>
            <p>
              Per-workspace response timers, owner assignment and escalation when a hot lead sits
              untouched.
            </p>
            <div className="card-visual">
              <div className="sla-panel">
                <div className="sla-top">
                  <span className="sla-time">00:38</span>
                  <span className="chip-ok-light">On track</span>
                </div>
                <div className="meter">
                  <span style={{ width: '63%' }} />
                </div>
                <p className="mini-meta">Owner: Sam · escalates at 01:00</p>
              </div>
            </div>
          </article>

          <article className="bento-card span-3">
            <p className="card-kicker">Billing</p>
            <h3>Billing without spreadsheets</h3>
            <p>
              Stripe subscriptions, seats, trials and usage enforced per workspace — so the plan
              matches the team using it.
            </p>
            <div className="card-visual">
              <div className="billing-stack">
                <div className="billing-row">
                  <span>Plan</span>
                  <span>Growth</span>
                </div>
                <div className="billing-row">
                  <span>Seats</span>
                  <span>8</span>
                </div>
                <div className="billing-row">
                  <span>Trial</span>
                  <span>6 days left</span>
                </div>
                <div className="billing-row billing-foot">
                  <span>Managed in</span>
                  <span className="mini-chip">Stripe</span>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
