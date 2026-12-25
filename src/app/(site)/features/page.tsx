import type { Metadata } from 'next';
import { Page } from '@/components/site/Page';

export const metadata: Metadata = { title: 'How it works' };

export default function FeaturesPage() {
  return (
    <Page title="How PodLink works" intro="It takes about two minutes to start and a few seconds a day after that.">
      <h2>Pick a goal and a name</h2>
      <p>Choose something to stop or something to build. We suggest a made-up name so nobody has to use their own.</p>
      <h2>Choose your pod</h2>
      <ul>
        <li><strong>Matched.</strong> Up to five people with the same or a related goal, who are awake when you are.</li>
        <li><strong>Private.</strong> Up to twelve people you invite with a link.</li>
        <li><strong>Companion.</strong> A chat with an AI, clearly marked as one, on servers that have it turned on.</li>
      </ul>
      <h2>Check in once a day</h2>
      <p>On track, or slipped. Add a mood and a note for yourself if you like. Days follow your own time zone. If you miss a day in the past week you can restore it, three times a month.</p>
      <h2>Lean on each other</h2>
      <p>Chat live, share pictures and react. If you’re struggling, one button tells your pod. Members can write a short note in advance for when they’re away; it’s always marked as an automatic reply.</p>
      <h2>Stay safe</h2>
      <p>Slurs are blocked, any message can be reported to a moderator, and you can block anyone. If a message sounds like you may be in danger, we show you crisis lines, and only you.</p>
      <h2>Use it anywhere</h2>
      <p>PodLink runs in any modern browser and can be added to a phone’s home screen. It has a dark theme and works with a keyboard and a screen reader. For now it’s in English; translations are welcome.</p>
    </Page>
  );
}
