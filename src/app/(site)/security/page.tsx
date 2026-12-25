import type { Metadata } from 'next';
import { Page } from '@/components/site/Page';
import { REPO } from '@/lib/site';

export const metadata: Metadata = { title: 'Security' };

export default function SecurityPage() {
  return (
    <Page title="Security" intro="What the software does to protect people, and what it doesn’t.">
      <h2>What it does</h2>
      <ul>
        <li>Works out who you are from your session on every request, and checks that you belong to the pod you’re asking about.</li>
        <li>Hashes passwords with bcrypt, limits sign-in attempts, and signs out other devices when a password changes.</li>
        <li>Re-encodes uploaded pictures, which removes location data.</li>
        <li>Runs automated tests that try to read and change other people’s data.</li>
      </ul>
      <h2>What it doesn’t</h2>
      <ul>
        <li>Chats are not end-to-end encrypted. Whoever runs the server can read its database.</li>
        <li>It has had no outside security audit and holds no compliance certification.</li>
      </ul>
      <h2>Found a problem?</h2>
      <p>Please <a href={`${REPO}/security/advisories/new`}>report it privately on GitHub</a>.</p>
    </Page>
  );
}
