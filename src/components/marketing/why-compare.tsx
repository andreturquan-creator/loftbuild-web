const ROWS = [
  ['Facebook capture', 'Manual export', 'Native or an add-on', 'In seconds'],
  ['Warmth score', 'Gut feel', 'Manual fields', 'Automatic, with reasons'],
  ['First reply', 'When someone checks', 'Templates, not speed', 'Under a minute'],
  ['Follow-up', 'By memory', 'Email mostly', 'SMS, email, call tasks'],
  ['SLA escalation', 'None', 'Extra configuration', 'Built in'],
  ['Brand separation', 'Separate files', 'Often an add-on', 'Built in'],
  ['Billing', 'Invoices elsewhere', 'Another tool', 'Built in'],
] as const;

export function WhyCompare() {
  return (
    <section className="section section-paper is-divided" id="why">
      <div className="wrap">
        <div className="section-head">
          <p className="eyebrow">Why LoftBuild.os</p>
          <h2>Less tab-switching. More surveys booked.</h2>
          <p className="lede">
            Most teams stitch together a form tool, a shared inbox, a spreadsheet and a CRM.
            LoftBuild.os is the one handoff between the lead arriving and the conversation starting.
          </p>
        </div>

        <div className="compare">
          <article className="compare-card">
            <div className="compare-head">
              <p className="compare-name">Spreadsheets + shared inbox</p>
            </div>
            <ul className="compare-rows">
              {ROWS.map(([label, a]) => (
                <li key={label}>
                  <span className="cmp-label">{label}</span>
                  <span className="cmp-value">{a}</span>
                </li>
              ))}
            </ul>
          </article>

          <article className="compare-card">
            <div className="compare-head">
              <p className="compare-name">Generic CRM</p>
            </div>
            <ul className="compare-rows">
              {ROWS.map(([label, , b]) => (
                <li key={label}>
                  <span className="cmp-label">{label}</span>
                  <span className="cmp-value">{b}</span>
                </li>
              ))}
            </ul>
          </article>

          <article className="compare-card is-us">
            <div className="compare-head">
              <p className="compare-name">LoftBuild.os</p>
              <span className="compare-badge">The lead engine</span>
            </div>
            <ul className="compare-rows">
              {ROWS.map(([label, , , c]) => (
                <li key={label}>
                  <span className="cmp-label">{label}</span>
                  <span className="cmp-value">{c}</span>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}
