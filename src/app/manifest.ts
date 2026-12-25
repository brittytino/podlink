import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'PodLink',
    short_name: 'PodLink',
    description: 'Change a habit with a small, anonymous pod of people beside you.',
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    background_color: '#faf8fb',
    theme_color: '#faf8fb',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Check in', url: '/dashboard' },
      { name: 'Pod chat', url: '/pod' },
      { name: 'Crisis lines', url: '/crisis' },
    ],
  };
}
