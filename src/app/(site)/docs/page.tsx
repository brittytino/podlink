import type { Metadata } from 'next';
import { Page } from '@/components/site/Page';
import { REPO } from '@/lib/site';

export const metadata: Metadata = { title: 'Run your own' };

export default function DocsPage() {
  return (
    <Page title="Run your own PodLink" intro="One small server with Docker is enough.">
      <pre><code>{`git clone ${REPO}.git
cd podlink-accountability-pods
cp .env.example .env    # set NEXTAUTH_SECRET
docker compose up -d`}</code></pre>
      <p>Then open <code>http://localhost:3000</code>. That starts the app, live chat, hourly jobs and a database.</p>
      <h2>Optional extras</h2>
      <p>Email, Google sign-in, notifications, cloud picture storage and the AI companion each turn on when you add their settings. Without them, that feature is hidden and everything else works.</p>
      <h2>Read more</h2>
      <ul>
        <li><a href={`${REPO}/blob/main/docs/self-hosting.md`}>Self-hosting</a>: HTTPS, backups, upgrades and every setting</li>
        <li><a href={`${REPO}/blob/main/docs/development.md`}>Development</a>: run it from source and run the tests</li>
        <li><a href={`${REPO}/blob/main/docs/ARCHITECTURE.md`}>Architecture</a>: how the parts fit together</li>
      </ul>
    </Page>
  );
}
