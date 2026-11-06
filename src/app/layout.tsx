import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { QueryProvider } from '@/providers/query-provider';
import { StoreHydrator } from '@/stores/workspace-store';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'LoftBuild.os — Acquisition OS',
    template: '%s · LoftBuild.os',
  },
  description:
    'The acquisition operating system for loft-conversion contractors: scored leads, speed-to-lead outreach, ad performance and billing in one workspace.',
  applicationName: 'LoftBuild.os',
  icons: {
    icon: '/brand/icon.svg',
  },
  robots: {
    index: false,
    follow: false,
  },
};

export const viewport: Viewport = {
  themeColor: '#090A0F',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="en-GB" className="dark">
      <body>
        <QueryProvider>
          <TooltipProvider delayDuration={180} skipDelayDuration={120}>
            <StoreHydrator />
            {children}
            <Toaster />
          </TooltipProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
