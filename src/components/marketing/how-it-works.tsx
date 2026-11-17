import { ArrowRight } from './icons';

export function HowItWorks() {
  return (
    <section className="section section-paper is-divided" id="how">
      <div className="wrap">
        <div className="section-head">
          <p className="eyebrow">How it works</p>
          <h2>From form fill to first touch in three moves.</h2>
          <p className="lede">
            Capture, grade and engage run as one loop. Each module does its own job and hands off
            through the outbox — no shared tables, no midnight spreadsheet exports.
          </p>
        </div>
        <div className="steps">
          <article className="step">
            <p className="step-num">01</p>
            <h3>Capture</h3>
            <p>
              A Facebook lead arrives. LoftBuild.os maps it to the right ad account, checks for
              duplicates, and creates one clean record in the right workspace.
            </p>
            <div className="step-visual">
              <div className="flowline">
                <span className="mini-chip">Meta Lead Ads</span>
                <ArrowRight />
                <span className="mini-chip">Lead created</span>
              </div>
              <p className="mini-meta">Northline Lofts · ad set: Loft — London</p>
            </div>
          </article>
          <article className="step">
            <p className="step-num">02</p>
            <h3>Grade</h3>
            <p>
              The AI engine reads the brief for scope, budget signals, timeline and intent, then
              grades the lead with the reasons attached — not a black-box number.
            </p>
            <div className="step-visual">
              <div className="score-mini">
                <span className="score-big">87</span>
                <span className="score-tag">Hot</span>
              </div>
              <div className="meter">
                <span style={{ width: '87%' }} />
              </div>
              <p className="mini-meta">Loft conversion · £45–60k signal · start after Easter</p>
            </div>
          </article>
          <article className="step">
            <p className="step-num">03</p>
            <h3>Engage</h3>
            <p>
              Above your threshold, the sequence starts immediately: SMS, email and a call task for
              the moments that need a human. An owner is assigned and the SLA clock runs.
            </p>
            <div className="step-visual">
              <div className="mini-stack">
                <span className="mini-chip">SMS sent · 14s</span>
                <span className="mini-chip">Email queued</span>
                <span className="mini-chip">Call task · Sam</span>
              </div>
              <p className="mini-meta">Threshold: Hot · owner assigned automatically</p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
