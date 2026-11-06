import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  serverExternalPackages: ['jose'],
  async redirects() {
    return [
      { source: '/leads', destination: '/dashboard/leads', permanent: false },
      { source: '/outreach', destination: '/dashboard/outreach', permanent: false },
      { source: '/discovery', destination: '/dashboard/discovery', permanent: false },
      { source: '/settings', destination: '/dashboard/settings', permanent: false },
      { source: '/settings/billing', destination: '/dashboard/billing', permanent: false },
    ];
  },
};

export default nextConfig;
