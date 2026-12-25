import type { Metadata } from 'next';
import { Page } from '@/components/site/Page';
import { REPO } from '@/lib/site';

export const metadata: Metadata = { title: 'Contact' };

export default function ContactPage() {
  return (
    <Page title="Contact">
      <p>If you need support right now, please use the <a href="/crisis">crisis lines</a>. We can’t answer quickly enough to help.</p>
      <ul>
        <li><strong>Something is broken, or you have an idea:</strong> <a href={`${REPO}/issues/new/choose`}>open an issue</a>. Issues are public, so leave out anything personal.</li>
        <li><strong>A security problem:</strong> <a href={`${REPO}/security/advisories/new`}>report it privately</a>.</li>
        <li><strong>Someone’s behaviour in your pod:</strong> report the message from its menu. That reaches this server’s moderators.</li>
      </ul>
    </Page>
  );
}
