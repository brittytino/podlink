import type { MetadataRoute } from 'next';
import { appUrl } from '@/lib/env';

export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/features', '/crisis', '/faq', '/about', '/community', '/contact', '/docs', '/privacy', '/terms', '/security'].map(
    (path) => ({ url: `${appUrl()}${path}` }),
  );
}
