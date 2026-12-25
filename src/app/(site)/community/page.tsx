import type { Metadata } from 'next';
import { Page } from '@/components/site/Page';
import { REPO } from '@/lib/site';

export const metadata: Metadata = { title: 'Community' };

export default function CommunityPage() {
  return (
    <Page title="Build it with us" intro="You don’t need to write code to help.">
      <ul>
        <li><a href={`${REPO}/issues/new/choose`}>Report a bug or suggest something</a>.</li>
        <li>Check the crisis numbers for your country and correct them.</li>
        <li>Try PodLink with a screen reader or on an old phone and tell us what’s hard.</li>
        <li>Pick up an <a href={`${REPO}/issues`}>open issue</a>. The <a href={`${REPO}/blob/main/CONTRIBUTING.md`}>contributing guide</a> gets you running in a few minutes.</li>
        <li>If PodLink is useful to you, a star on <a href={REPO}>GitHub</a> helps other people find it.</li>
      </ul>
      <h2>In your pod</h2>
      <p>Be kind, keep what’s said there private, don’t give medical advice, and don’t ask people who they are. Our <a href={`${REPO}/blob/main/CODE_OF_CONDUCT.md`}>code of conduct</a> applies everywhere.</p>
    </Page>
  );
}
