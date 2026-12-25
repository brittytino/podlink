const dev = process.env.NODE_ENV !== 'production';

const originOf = (url) => {
  try {
    return url ? new URL(url).origin : '';
  } catch {
    return '';
  }
};
const socketOrigin = originOf(process.env.SOCKET_PUBLIC_URL || process.env.NEXT_PUBLIC_SOCKET_URL);
const recaptcha = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ? 'https://www.google.com https://www.gstatic.com' : '';

const contentSecurityPolicy = [
  "default-src 'self'",
  // Next.js puts small inline scripts in every page. Nonces would mean giving up static pages.
  `script-src 'self' 'unsafe-inline' ${dev ? "'unsafe-eval'" : ''} ${recaptcha}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com",
  "font-src 'self'",
  `connect-src 'self' ws: wss: ${socketOrigin} ${recaptcha}`,
  `frame-src ${recaptcha || "'none'"}`,
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com",
  "frame-ancestors 'none'",
]
  .map((rule) => rule.replace(/\s+/g, ' ').trim())
  .join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: process.env.BUILD_STANDALONE === 'true' ? 'standalone' : undefined,
  poweredByHeader: false,
  serverExternalPackages: ['sharp', 'web-push', 'nodemailer', 'cloudinary'],

  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: contentSecurityPolicy },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          // Addresses here can hold invite codes and reset links, so other sites never see them
          { key: 'Referrer-Policy', value: 'same-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
        ],
      },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
    ];
  },

  // The realtime server runs next to the app, so people only ever need one address and one open port.
  async rewrites() {
    const internal = process.env.SOCKET_INTERNAL_URL || `http://127.0.0.1:${process.env.SOCKET_PORT || 3001}`;
    return [{ source: '/socket.io', destination: `${internal}/socket.io/` }];
  },

  // Pages from version 1 that people may still have links to
  async redirects() {
    return [
      ['/how-it-works', '/features'],
      ['/help', '/faq'],
      ['/gdpr', '/privacy'],
      ['/cookies', '/privacy#cookies'],
      ['/blog', '/about'],
      ['/careers', '/community'],
      ['/press', '/about'],
      ['/pricing', '/faq'],
      ['/crisis-toolkit', '/toolkit'],
      ['/profile', '/settings'],
    ].map(([source, destination]) => ({ source, destination, permanent: false }));
  },
};

export default nextConfig;
