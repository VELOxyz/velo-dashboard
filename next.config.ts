import type { NextConfig } from 'next';

// The static landing page (public/landing.html) is the home page.
const config: NextConfig = {
  async rewrites() {
    return { beforeFiles: [{ source: '/', destination: '/landing.html' }], afterFiles: [], fallback: [] };
  },
};
export default config;
