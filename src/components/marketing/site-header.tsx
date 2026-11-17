'use client';

import { useCallback, useEffect, useRef } from 'react';
import { Close } from './icons';
import { BrandLockup } from './brand-lockup';

const NAV = [
  { href: '#product', label: 'Product' },
  { href: '#how', label: 'How it works' },
  { href: '#demo', label: 'Live demo' },
  { href: '#why', label: 'Why LoftBuild.os' },
  { href: '#faq', label: 'FAQ' },
];

const SECTION_IDS = ['product', 'how', 'demo', 'why', 'faq'];

export function SiteHeader({
  onBookDemo,
  menuOpen,
  onMenuOpenChange,
}: {
  readonly onBookDemo: () => void;
  readonly menuOpen: boolean;
  readonly onMenuOpenChange: (open: boolean) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => {
      headerRef.current?.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('.desk-nav a'));
    if (!('IntersectionObserver' in window) || links.length === 0) return;
    const visible: Record<string, boolean> = {};
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          visible[entry.target.id] = entry.isIntersecting;
        });
        const activeId = SECTION_IDS.find((id) => visible[id]) ?? '';
        links.forEach((link) => {
          const target = (link.getAttribute('href') ?? '').slice(1);
          if (target === activeId) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        });
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: 0 },
    );
    SECTION_IDS.forEach((id) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (menuOpen && !dialog.open) dialog.showModal();
    if (!menuOpen && dialog.open) dialog.close();
  }, [menuOpen]);

  const closeMenu = useCallback(() => {
    onMenuOpenChange(false);
    triggerRef.current?.focus();
  }, [onMenuOpenChange]);

  return (
    <>
      <div className="announce">
        <div className="wrap announce-inner">
          <p>
            <span className="announce-tag">New</span> Facebook leads now score and send in under 60
            seconds.
          </p>
          <a href="#demo" className="announce-link">
            See the live run
            <svg
              className="od-icon"
              viewBox="0 0 20 20"
              aria-hidden="true"
              focusable="false"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 10h12M11 5l5 5-5 5" />
            </svg>
          </a>
        </div>
      </div>

      <header className="site-header" id="site-header" ref={headerRef}>
        <div className="wrap header-inner">
          <a className="brand-link" href="#top" aria-label="LoftBuild.os home">
            <BrandLockup />
          </a>
          <nav className="desk-nav" aria-label="Primary">
            {NAV.map((item) => (
              <a key={item.href} href={item.href}>
                {item.label}
              </a>
            ))}
          </nav>
          <div className="header-actions">
            <button className="btn btn-primary btn-sm" type="button" onClick={onBookDemo}>
              Book a demo
            </button>
            <button
              className="menu-btn"
              ref={triggerRef}
              type="button"
              aria-label="Open menu"
              aria-haspopup="dialog"
              aria-controls="menu-dialog"
              aria-expanded={menuOpen}
              onClick={() => onMenuOpenChange(true)}
            >
              <span aria-hidden="true" />
              <span aria-hidden="true" />
              <span aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <dialog
        id="menu-dialog"
        className="menu-dialog"
        aria-label="Site menu"
        ref={dialogRef}
        onClose={() => onMenuOpenChange(false)}
        onCancel={() => onMenuOpenChange(false)}
      >
        <div className="menu-inner">
          <div className="menu-head">
            <a className="brand-link" href="#top" aria-label="LoftBuild.os home">
              <BrandLockup id="lb-marketing-mark-menu" />
            </a>
            <button className="icon-btn" type="button" aria-label="Close menu" onClick={closeMenu}>
              <Close />
            </button>
          </div>
          <nav className="menu-nav" aria-label="Mobile">
            {NAV.map((item) => (
              <a key={item.href} href={item.href} onClick={closeMenu}>
                {item.label}
              </a>
            ))}
          </nav>
          <button
            className="btn btn-primary menu-demo"
            type="button"
            onClick={() => {
              closeMenu();
              onBookDemo();
            }}
          >
            Book a demo
          </button>
          <p className="menu-note">
            Async lead capture, scoring and follow-up for loft conversion teams.
          </p>
        </div>
      </dialog>
    </>
  );
}
