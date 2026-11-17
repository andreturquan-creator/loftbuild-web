export function Problem() {
  return (
    <section className="section section-paper" id="problem">
      <div className="wrap split">
        <div className="split-copy">
          <p className="eyebrow">Speed-to-lead</p>
          <h2>The lead doesn&apos;t wait for a callback.</h2>
          <p className="lede">
            A homeowner filling in a loft form on Sunday evening is talking to three contractors by
            Monday. Whoever replies first usually gets the survey — and the job. Most teams lose that
            race inside their own inbox.
          </p>
          <div className="stat">
            <p className="stat-num">7×</p>
            <p className="stat-copy">
              more likely to qualify a lead when you respond within the hour.
            </p>
            <p className="stat-source">Harvard Business Review, 2011</p>
          </div>
        </div>
        <div className="timeline-wrap">
          <div className="timeline-card timeline-bad">
            <p className="tl-label">Without LoftBuild.os</p>
            <ol>
              <li>
                <time>21:14</time>
                <span>Facebook lead arrives</span>
              </li>
              <li>
                <time>09:20</time>
                <span>Inbox checked</span>
              </li>
              <li>
                <time>11:05</time>
                <span>First callback</span>
              </li>
              <li className="tl-out">
                <time>—</time>
                <span>Survey booked elsewhere</span>
              </li>
            </ol>
          </div>
          <div className="timeline-card timeline-good">
            <p className="tl-label">With LoftBuild.os</p>
            <ol>
              <li>
                <time>21:14</time>
                <span>Facebook lead arrives</span>
              </li>
              <li>
                <time>21:14</time>
                <span>AI grade: 87 · Hot</span>
              </li>
              <li>
                <time>21:15</time>
                <span>SMS and email sent</span>
              </li>
              <li className="tl-win">
                <time>21:19</time>
                <span>Survey link opened</span>
              </li>
            </ol>
          </div>
        </div>
      </div>
      <p className="wrap fine-print">Illustrative timings using sample lead data.</p>
    </section>
  );
}
