import type { Metadata } from 'next';
import { Breathing } from '@/components/Breathing';
import { Helplines } from '@/components/site/Helplines';
import { Card } from '@/components/ui/card';
import { LAST_REVIEWED } from '@/lib/helplines';

export const metadata: Metadata = {
  title: 'Crisis lines',
  description: 'Free crisis lines by country. No account needed, and this page works offline once you have opened PodLink.',
};

export default function CrisisPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 pt-8 sm:pt-12">
      <h1 className="text-4xl font-bold sm:text-5xl">Talk to someone now</h1>
      <p className="mt-3 mb-6 text-xl text-ink-soft">You don’t need to be in danger to call, and you don’t need to know what to say.</p>
      <Helplines />
      <Card className="mt-10">
        <Breathing />
      </Card>
      <section className="mt-10 text-lg">
        <h2 className="text-2xl font-bold">For the next few minutes</h2>
        <ul className="mt-3 grid list-disc gap-2 pl-5">
          <li>Move away from anything you could use to hurt yourself, or ask someone to take it.</li>
          <li>Be near someone. Tell them “I’m not okay and I need company.”</li>
          <li>You only have to get through the next ten minutes. Then the ten after that.</li>
        </ul>
        <h2 className="mt-8 text-2xl font-bold">Stopping alcohol or drugs</h2>
        <p className="mt-3">
          Stopping alcohol, benzodiazepines or opioids suddenly can be dangerous. Shaking, confusion, a seizure or seeing things that aren’t there is an emergency. Talk to a doctor before you stop.
        </p>
        <p className="mt-8 text-sm text-ink-soft">
          Numbers last reviewed on {LAST_REVIEWED}. They can change. If one doesn’t work, use Find A Helpline above. PodLink doesn’t run these services.
        </p>
      </section>
    </div>
  );
}
