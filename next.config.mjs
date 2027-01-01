const host = new URL(process.env.SITE_URL || 'https://www.restoconcept.com').host;
const dev = process.env.NODE_ENV === 'development';

export default {
  distDir: process.env.NEXT_DIST || '.next',
  poweredByHeader: false,
  turbopack: { root: import.meta.dirname },
  async headers() {
    return [
      { source: '/:path*', headers: [
        { key: 'x-content-type-options', value: 'nosniff' },
        { key: 'referrer-policy', value: 'strict-origin-when-cross-origin' },
        // Next.js starts pages with small inline scripts, hence 'unsafe-inline'. Google Translate is the only other site allowed.
        { key: 'content-security-policy', value: `default-src 'self'; script-src 'self' 'unsafe-inline' https://translate.google.com https://translate.googleapis.com https://translate-pa.googleapis.com${dev ? " 'unsafe-eval'" : ''}; connect-src 'self' https://translate.googleapis.com https://translate-pa.googleapis.com; style-src 'self' 'unsafe-inline' https://www.gstatic.com; img-src 'self' https: data: blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'` },
      ] },
      // Any address but the real one (localhost, *.vercel.app) stays out of search results.
      { source: '/:path*', missing: [{ type: 'host', value: host.replaceAll('.', '\\.') }], headers: [{ key: 'x-robots-tag', value: 'noindex' }] },
      { source: '/img/:path*', headers: [{ key: 'cache-control', value: 'public, max-age=604800' }] },
      { source: '/fonts/:path*', headers: [{ key: 'cache-control', value: 'public, max-age=31536000, immutable' }] },
    ];
  },
};
