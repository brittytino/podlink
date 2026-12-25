import type { Metadata } from 'next';
import { Page } from '@/components/site/Page';
import { REPO } from '@/lib/site';

export const metadata: Metadata = { title: 'About' };

export default function AboutPage() {
  return (
    <Page title="Most people try to change alone" intro="PodLink is an open-source project that makes it easier not to.">
      <p>Habit apps are good at counting days. They’re less good at the evening when counting isn’t enough. PodLink puts a few people in that evening with you: small enough to notice when you’re missing, and anonymous enough to be honest with.</p>
      <h2>What we hold to</h2>
      <ul>
        <li>A slip is information, not a failure. The app never shames anyone.</li>
        <li>We collect as little as we can and never sell any of it.</li>
        <li>We don’t publish numbers, reviews or claims we can’t back up.</li>
        <li>Anyone can run it, read it and improve it.</li>
      </ul>
      <h2>Who makes it</h2>
      <p>PodLink was created and is maintained by Tino Britty J, with help from <a href={`${REPO}/graphs/contributors`}>contributors on GitHub</a>.</p>
    </Page>
  );
}
