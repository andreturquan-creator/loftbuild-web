const FAQS = [
  {
    q: 'How fast is “under a minute”?',
    a: 'It’s the target for the whole handoff: lead received, scored, and the first message queued. The outbox dispatches continuously, and anything that slips is visible in the SLA view with an owner attached.',
  },
  {
    q: 'Can we run more than one brand?',
    a: 'Yes. Each workspace has its own users, leads, sequences and Stripe billing. Records never cross workspaces, so two brands can share the platform without sharing data.',
  },
  {
    q: 'Does it replace our CRM?',
    a: 'No. LoftBuild.os is the lead engine: it catches, grades and starts the conversation, then keeps one clean record your team can work from. It sits before the pipeline, not on top of it.',
  },
  {
    q: 'Where do leads come from?',
    a: 'Facebook Lead Ads today, mapped to the right ad account and workspace as they arrive. Every lead is checked for duplicates before it enters the inbox.',
  },
  {
    q: 'What happens when nobody replies?',
    a: 'The SLA watchdog escalates the lead to the workspace owner and keeps the clock visible until someone takes it. A hot lead doesn’t go quiet because it was nobody’s turn.',
  },
  {
    q: 'How is billing handled?',
    a: 'Stripe subscriptions, seats, trials and usage are handled per workspace. The plan follows the team using it, not a separate invoice run.',
  },
] as const;

export function Faq() {
  return (
    <section className="section section-paper is-divided" id="faq">
      <div className="wrap faq-grid">
        <div className="faq-head">
          <p className="eyebrow">FAQ</p>
          <h2>Questions, answered.</h2>
          <p className="lede">The short version: one record, one clock, no lead left waiting.</p>
        </div>
        <div className="faq-list">
          {FAQS.map((item) => (
            <details key={item.q}>
              <summary>
                {item.q}
                <span className="faq-plus" aria-hidden="true" />
              </summary>
              <div className="faq-body">
                <p>{item.a}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
