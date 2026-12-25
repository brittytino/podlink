import type { Metadata } from 'next';
import { Page } from '@/components/site/Page';

export const metadata: Metadata = { title: 'Terms' };

export default function TermsPage() {
  return (
    <Page title="Terms of use">
      <h2>What this is</h2>
      <p>PodLink is a place for people to support each other. It isn’t medical advice, treatment or an emergency service, and nobody here is acting as your doctor or therapist. In an emergency, call your local emergency number.</p>
      <h2>Using it</h2>
      <ul>
        <li>You must be 16 or older.</li>
        <li>Don’t harass, threaten, scam or sexually approach anyone, or encourage anyone to hurt themselves.</li>
        <li>Don’t try to find out who someone is, or share what they said outside the pod.</li>
        <li>Don’t post anything illegal.</li>
      </ul>
      <p>Moderators can remove messages and suspend accounts that break these rules.</p>
      <h2>Your words</h2>
      <p>What you write stays yours. You allow this server to store it and show it to your pod so the service can work.</p>
      <h2>No warranty</h2>
      <p>PodLink is free, volunteer-made software provided as it is, under the MIT license. It may have faults or be unavailable, so don’t rely on it as your only support.</p>
      <p>Last updated 25 December 2026.</p>
    </Page>
  );
}
