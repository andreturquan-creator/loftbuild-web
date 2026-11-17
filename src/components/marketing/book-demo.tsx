'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Close } from './icons';

type FieldKey = 'name' | 'email' | 'company' | 'website' | 'message';

type Values = Record<FieldKey, string>;

const EMPTY: Values = { name: '', email: '', company: '', website: '', message: '' };

const RULES: Record<FieldKey, (value: string) => string | null> = {
  name: (v) => (v.trim().length >= 2 ? null : 'Enter your name.'),
  email: (v) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? null : 'Enter a valid business email.',
  company: (v) => (v.trim().length >= 1 ? null : 'Enter your company.'),
  website: (v) =>
    v.trim() === '' || /^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}(\/.*)?$/i.test(v.trim())
      ? null
      : 'Enter a valid website, or leave it blank.',
  message: (v) =>
    v.trim() === '' || v.trim().length >= 10 ? null : 'Add a little more detail, or leave it blank.',
};

const FIELDS: readonly {
  key: FieldKey;
  label: string;
  type: string;
  autoComplete: string;
  required: boolean;
  placeholder: string;
}[] = [
  { key: 'name', label: 'Your name', type: 'text', autoComplete: 'name', required: true, placeholder: 'Alex Morgan' },
  { key: 'email', label: 'Business email', type: 'email', autoComplete: 'email', required: true, placeholder: 'alex@company.co.uk' },
  { key: 'company', label: 'Company', type: 'text', autoComplete: 'organization', required: true, placeholder: 'Northline Lofts' },
  { key: 'website', label: 'Website', type: 'url', autoComplete: 'url', required: false, placeholder: 'northlinelofts.co.uk' },
];

export function BookDemoDialog({
  open,
  onClose,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [attempted, setAttempted] = useState(false);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'unconnected'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      window.requestAnimationFrame(() => firstFieldRef.current?.focus());
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (open) return;
    const reset = setTimeout(() => {
      setValues(EMPTY);
      setErrors({});
      setAttempted(false);
      setStatus('idle');
    }, 180);
    return () => clearTimeout(reset);
  }, [open]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const setField = (key: FieldKey, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      const next = RULES[key](value);
      setErrors((prev) => ({ ...prev, [key]: next ?? undefined }));
    }
  };

  const validate = (): boolean => {
    const next: Partial<Record<FieldKey, string>> = {};
    (Object.keys(RULES) as FieldKey[]).forEach((key) => {
      const message = RULES[key](values[key]);
      if (message) next[key] = message;
    });
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === 'submitting') return;
    setAttempted(true);
    if (!validate()) {
      const first = (Object.keys(RULES) as FieldKey[]).find((key) => RULES[key](values[key]));
      if (first) document.getElementById(`f-${first}`)?.focus();
      return;
    }
    setStatus('submitting');
    timer.current = setTimeout(() => setStatus('unconnected'), 650);
  };

  return (
    <dialog
      id="demo-dialog"
      className="demo-dialog"
      aria-labelledby="demo-title"
      ref={dialogRef}
      onClose={onClose}
      onCancel={onClose}
    >
      <div className="dialog-inner">
        <div className="dialog-head">
          <div>
            <p className="eyebrow">Walkthrough</p>
            <h2 id="demo-title">Book a demo.</h2>
          </div>
          <button className="icon-btn" type="button" aria-label="Close demo form" onClick={onClose}>
            <Close />
          </button>
        </div>
        <p className="dialog-sub">
          Tell us a little about your team. We&apos;ll show you the lead inbox, the scoring rules and
          the sequences.
        </p>

        {status === 'unconnected' ? (
          <div className="demo-success" role="status">
            <span className="success-icon" aria-hidden="true">
              <Check />
            </span>
            <h3 tabIndex={-1}>Nothing was sent.</h3>
            <p>
              This form is not connected to a live destination yet, so your details have not been
              stored or emailed. The integration is tracked as a follow-up before launch.
            </p>
            <button className="btn btn-primary" type="button" onClick={onClose}>
              Back to the site
            </button>
          </div>
        ) : (
          <form id="demo-form" className="demo-form" noValidate onSubmit={submit}>
            {attempted && Object.keys(errors).length > 0 ? (
              <div className="form-summary" role="alert">
                <p>Please fix the highlighted fields.</p>
                <ul>
                  {(Object.keys(errors) as FieldKey[]).map((key) => (
                    <li key={key}>
                      <a
                        href={`#f-${key}`}
                        onClick={(event) => {
                          event.preventDefault();
                          document.getElementById(`f-${key}`)?.focus();
                        }}
                      >
                        {errors[key]}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {FIELDS.map((field, index) => (
              <div className="field" key={field.key}>
                <label htmlFor={`f-${field.key}`}>
                  {field.label}
                  {field.required ? (
                    <span className="req" aria-hidden="true">
                      *
                    </span>
                  ) : (
                    <span className="optional">Optional</span>
                  )}
                </label>
                <input
                  id={`f-${field.key}`}
                  name={field.key}
                  type={field.type}
                  autoComplete={field.autoComplete}
                  placeholder={field.placeholder}
                  required={field.required}
                  aria-invalid={errors[field.key] ? 'true' : undefined}
                  aria-describedby={errors[field.key] ? `f-${field.key}-error` : undefined}
                  ref={index === 0 ? firstFieldRef : undefined}
                  value={values[field.key]}
                  onChange={(event) => setField(field.key, event.target.value)}
                  onBlur={() => {
                    const message = RULES[field.key](values[field.key]);
                    setErrors((prev) => ({ ...prev, [field.key]: message ?? undefined }));
                  }}
                />
                <p
                  className={`field-error${errors[field.key] ? ' is-shown' : ''}`}
                  id={`f-${field.key}-error`}
                  role="alert"
                >
                  {errors[field.key] ?? ''}
                </p>
              </div>
            ))}

            <div className="field">
              <label htmlFor="f-message">
                Message <span className="optional">Optional</span>
              </label>
              <textarea
                id="f-message"
                name="message"
                rows={3}
                placeholder="Tell us about your team, your lead volume, or what you'd like to see."
                aria-invalid={errors.message ? 'true' : undefined}
                aria-describedby={errors.message ? 'f-message-error' : undefined}
                value={values.message}
                onChange={(event) => setField('message', event.target.value)}
                onBlur={() => {
                  const message = RULES.message(values.message);
                  setErrors((prev) => ({ ...prev, message: message ?? undefined }));
                }}
              />
              <p
                className={`field-error${errors.message ? ' is-shown' : ''}`}
                id="f-message-error"
                role="alert"
              >
                {errors.message ?? ''}
              </p>
            </div>

            <div className="dialog-actions">
              <button className="btn btn-primary" type="submit" disabled={status === 'submitting'}>
                {status === 'submitting' ? 'Checking…' : 'Request a walkthrough'}
              </button>
              <button className="btn btn-ghost btn-on-dark" type="button" onClick={onClose}>
                Cancel
              </button>
            </div>
            <p className="form-note">
              <strong>Not connected yet.</strong> This form validates but does not send or store
              submissions — no lead is created.
            </p>
          </form>
        )}
      </div>
    </dialog>
  );
}
