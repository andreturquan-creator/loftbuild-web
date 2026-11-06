'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Clock, Mail, Play } from './icons';

type StepState = 'pending' | 'active' | 'done';

const STEPS = [
  { title: 'Webhook received', sub: 'discovery · Facebook Lead Ads' },
  { title: 'Warmth scored', sub: 'ai-engine · scope, budget, timeline' },
  { title: 'Sequence queued', sub: 'outreach · SMS, email, call task' },
] as const;

const IDLE: readonly StepState[] = ['pending', 'pending', 'pending'];

export function LeadDemo() {
  const [steps, setSteps] = useState<readonly StepState[]>(IDLE);
  const [showScore, setShowScore] = useState(false);
  const [showSequence, setShowSequence] = useState(false);
  const [running, setRunning] = useState(false);
  const [hasRun, setHasRun] = useState(false);
  const [status, setStatus] = useState('Listening for a lead.');
  const [panel, setPanel] = useState('Ready');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const reset = useCallback(() => {
    clearTimers();
    setSteps(IDLE);
    setShowScore(false);
    setShowSequence(false);
    setRunning(false);
    setHasRun(false);
    setStatus('Listening for a lead.');
    setPanel('Ready');
  }, [clearTimers]);

  const finish = useCallback(
    (instant: boolean) => {
      setSteps(['done', 'done', 'done']);
      setShowScore(true);
      setShowSequence(true);
      setRunning(false);
      setHasRun(true);
      setStatus(
        instant
          ? 'Complete — score 87 and sequence queued.'
          : 'Sequence queued in 2.2s. Owner assigned: Sam.',
      );
      setPanel('Complete');
    },
    [],
  );

  const runLead = useCallback(() => {
    if (running) return;
    reset();
    setRunning(true);
    setPanel('Dispatching');

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      finish(true);
      return;
    }

    setSteps(['active', 'pending', 'pending']);
    setStatus('Webhook received — creating the lead.');

    timers.current.push(
      setTimeout(() => {
        setSteps(['done', 'active', 'pending']);
        setStatus('Lead received. Grading warmth.');
        setShowScore(true);
      }, 650),
    );

    timers.current.push(
      setTimeout(() => {
        setSteps(['done', 'done', 'active']);
        setStatus('Score 87 · Hot. Queuing outreach.');
        setShowSequence(true);
      }, 1400),
    );

    timers.current.push(setTimeout(() => finish(false), 2200));
  }, [finish, reset, running]);

  return (
    <section className="section section-ink demo-section" id="demo">
      <div className="wrap demo-grid">
        <div className="demo-copy">
          <p className="eyebrow">Live demo</p>
          <h2>Run a lead through the engine.</h2>
          <p className="lede">
            This is the handoff your five modules perform: discovery ingests, the AI engine grades,
            outreach queues. Press play and watch the record move.
          </p>
          <ol className="run-steps">
            {STEPS.map((step, index) => {
              const state = steps[index] ?? 'pending';
              return (
                <li
                  key={step.title}
                  className={`run-step${state === 'active' ? ' is-active' : ''}${
                    state === 'done' ? ' is-done' : ''
                  }`}
                >
                  <span className="step-dot" aria-hidden="true">
                    {index + 1}
                  </span>
                  <div className="step-text">
                    <p className="step-title">{step.title}</p>
                    <p className="step-sub">{step.sub}</p>
                  </div>
                  <span className="step-state">
                    {state === 'active' ? 'Working' : state === 'done' ? 'Done' : 'Pending'}
                  </span>
                </li>
              );
            })}
          </ol>
          <div className="demo-actions">
            <button className="btn btn-primary" type="button" onClick={runLead} disabled={running}>
              <Play />
              <span>{running ? 'Running…' : hasRun ? 'Run again' : 'Run a test lead'}</span>
            </button>
            <button
              className="btn btn-ghost btn-on-dark"
              type="button"
              onClick={reset}
              disabled={!hasRun && !running}
            >
              Reset
            </button>
          </div>
          <p className="run-status" aria-live="polite">
            {status}
          </p>
          <p className="fine-print fine-dark">Simulated run with sample data. No live connection.</p>
        </div>

        <div className="demo-panel">
          <div className="panel-head">
            <div className="panel-ws">
              <span className="ws-mark">N</span>
              <span>Northline Lofts</span>
            </div>
            <span className="sample-chip">Sample lead</span>
          </div>
          <div className="panel-body">
            <div className="lead-snippet">
              <div className="snippet-head">
                <span className="avatar avatar-lg">AH</span>
                <div className="snippet-id">
                  <p className="snippet-name">Amelia Hart</p>
                  <p className="snippet-meta">Facebook Lead Ads · SW London</p>
                </div>
                <span className="source-chip">New</span>
              </div>
              <p className="snippet-msg">
                “We&apos;re thinking about a loft conversion on our Victorian terrace. Hoping to
                start after Easter — budget is around £50k.”
              </p>
            </div>

            <div className="demo-block demo-reveal" hidden={!showScore}>
              <div className="demo-block-head">
                <p className="demo-label">Warmth score</p>
                <span className="score score-hot">87 Hot</span>
              </div>
              <div className="meter meter-dark">
                <span style={{ width: '87%' }} />
              </div>
              <ul className="reason-list">
                <li>Loft conversion</li>
                <li>£45–60k signal</li>
                <li>Start after Easter</li>
              </ul>
            </div>

            <div className="demo-block demo-reveal" hidden={!showSequence}>
              <div className="demo-block-head">
                <p className="demo-label">Outreach queued</p>
                <span className="source-chip">Under 60s</span>
              </div>
              <div className="chat">
                <p className="bubble">
                  Hi Amelia — thanks for the details on the loft. We&apos;ve completed a few on your
                  road. Free for a quick call this week?
                </p>
                <div className="outreach-row">
                  <Mail />
                  <div className="outreach-text">
                    <p>Intro email</p>
                    <p className="row-sub">Survey booking link included</p>
                  </div>
                  <span className="row-state">Queued</span>
                </div>
                <div className="outreach-row">
                  <Clock />
                  <div className="outreach-text">
                    <p>Call task</p>
                    <p className="row-sub">Owner: Sam · 09:00 tomorrow</p>
                  </div>
                  <span className="row-state">Assigned</span>
                </div>
              </div>
            </div>
          </div>
          <div className="panel-foot">
            <span>Lead #LB-2481</span>
            <span>{panel}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
