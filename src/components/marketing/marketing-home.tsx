'use client';

import { useState } from 'react';
import { BookDemoDialog } from './book-demo';
import { Faq } from './faq';
import { Hero } from './hero';
import { HowItWorks } from './how-it-works';
import { ArrowRight } from './icons';
import { LeadDemo } from './lead-demo';
import { Problem } from './problem';
import { ProductModules } from './product-modules';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';
import { WhyCompare } from './why-compare';

export function MarketingHome() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const openDemo = () => setDemoOpen(true);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <SiteHeader onBookDemo={openDemo} menuOpen={menuOpen} onMenuOpenChange={setMenuOpen} />

      <main id="main">
        <Hero onBookDemo={openDemo} />
        <Problem />
        <HowItWorks />
        <LeadDemo />
        <ProductModules />
        <WhyCompare />
        <Faq />

        <section className="section section-ink cta-section">
          <div className="wrap cta-inner">
            <div>
              <p className="eyebrow">Get started</p>
              <h2>Your next loft job is already in the inbox.</h2>
              <p className="lede">
                See LoftBuild.os run a real lead through capture, scoring and follow-up — then decide
                if it fits your team.
              </p>
            </div>
            <div className="cta-actions">
              <button className="btn btn-primary" type="button" onClick={openDemo}>
                Book a demo
                <ArrowRight />
              </button>
              <a className="btn btn-ghost btn-on-dark" href="#demo">
                Run a test lead
              </a>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter onBookDemo={openDemo} />
      <BookDemoDialog open={demoOpen} onClose={() => setDemoOpen(false)} />
    </>
  );
}
