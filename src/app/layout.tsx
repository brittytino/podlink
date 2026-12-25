import '@fontsource-variable/bricolage-grotesque/wght.css';
import '@fontsource-variable/figtree/wght.css';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import { ThemeProvider } from 'next-themes';
import { Toaster } from 'sonner';
import { ServiceWorker } from '@/components/ServiceWorker';
import { appUrl } from '@/lib/env';

const description =
  'Quit a habit or build one with a small, anonymous pod of people doing the same. Free, private and open source.';

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title: { default: 'PodLink: change a habit with people beside you', template: '%s · PodLink' },
  description,
  applicationName: 'PodLink',
  openGraph: { type: 'website', siteName: 'PodLink', title: 'Change a habit with people beside you', description },
  twitter: { card: 'summary_large_image' },
  appleWebApp: { capable: true, title: 'PodLink', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#faf8fb' },
    { media: '(prefers-color-scheme: dark)', color: '#16111c' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" disableTransitionOnChange>
          <a
            href="#main"
            className="sr-only z-50 rounded-full bg-brand px-5 py-3 font-semibold text-on-brand focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
          >
            Skip to content
          </a>
          {children}
          <Toaster
            position="top-center"
            toastOptions={{
              style: { background: 'var(--card)', color: 'var(--ink)', borderColor: 'var(--line)', borderRadius: 16, fontFamily: 'inherit', fontSize: 15 },
            }}
          />
        </ThemeProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
