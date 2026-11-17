import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Instrument_Sans } from 'next/font/google';
import { MarketingHome } from '@/components/marketing/marketing-home';
import '@/styles/marketing.css';
import '@/styles/marketing-extras.css';

/**
 * Marketing typography is scoped to this route only.
 *
 * The dashboard keeps its own Inter stack from globals.css; these variables are
 * applied to the marketing wrapper, never to <html> or <body>.
 */
const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-bricolage',
});

const instrument = Instrument_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-instrument',
});

const title = 'LoftBuild.os — The lead engine for loft conversion teams';
const description =
  'LoftBuild.os catches every Facebook lead the moment it lands, grades how ready the homeowner is, and starts a personal follow-up in under a minute.';

export const viewport: Viewport = {
  themeColor: '#0A0A0B',
};

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    type: 'website',
    title: 'LoftBuild.os — Be first. Win the loft.',
    description,
    siteName: 'LoftBuild.os',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LoftBuild.os — Be first. Win the loft.',
    description,
  },
};

export default function MarketingPage() {
  return (
    <div className={`${bricolage.variable} ${instrument.variable} site-root`}>
      <MarketingHome />
    </div>
  );
}
