import Link from 'next/link';
import { PodRing } from '@/components/PodRing';
import { buttonStyles } from '@/components/ui/button';
import { REPO } from '@/lib/site';

const SAMPLE = [
  { id: 'heron', name: 'Quiet Heron', checkedInToday: true },
  { id: 'otter-2', name: 'Copper Otter', checkedInToday: true },
  { id: 'finch', name: 'Early Finch', checkedInToday: true },
  { id: 'moth-9', name: 'Velvet Moth', checkedInToday: false },
  { id: 'seal-4', name: 'Kind Seal', checkedInToday: true },
];

export default function Home() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-10 sm:pt-16 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <h1 className="text-5xl font-bold sm:text-6xl lg:text-7xl">Change a habit with people beside you</h1>
          <p className="mt-6 max-w-xl text-xl text-ink-soft">
            Join a small pod of people working on the same thing. Check in once a day, talk when it’s hard, and stay anonymous.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register" className={buttonStyles({ size: 'lg' })}>
              Find your pod
            </Link>
            <a href={REPO} className={buttonStyles({ size: 'lg', variant: 'outline' })}>
              View the source
            </a>
          </div>
          <p className="mt-4 text-ink-soft">Free and open source. No ads or trackers.</p>
        </div>
        <PodRing members={SAMPLE} className="mx-auto w-full max-w-md">
          <strong className="font-display text-5xl sm:text-6xl">4/5</strong>
          <span className="text-ink-soft">checked in</span>
        </PodRing>
      </section>

      <section className="mx-auto mt-24 grid max-w-6xl gap-10 px-5 md:grid-cols-3">
        {[
          ['One honest check-in a day', 'Say you stayed on track or that you slipped. Your place in the ring fills either way, because showing up is the habit under the habit.'],
          ['A pod, not a feed', 'Up to five people with a similar goal who are awake when you are. Or start a private pod with people you know.'],
          ['Help within reach', 'One button tells your pod you’re struggling. Your own toolkit and real crisis lines are always a tap away.'],
        ].map(([title, text]) => (
          <div key={title}>
            <h2 className="text-2xl font-bold">{title}</h2>
            <p className="mt-2 text-lg text-ink-soft">{text}</p>
          </div>
        ))}
      </section>

      <section className="mt-24 bg-sunken py-16">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold sm:text-4xl">Your pod knows you, not who you are</h2>
            <p className="mt-3 text-lg text-ink-soft">We ask for an email address and nothing else about your identity.</p>
          </div>
          <dl className="grid gap-5 text-lg">
            <div>
              <dt className="font-bold">Your pod sees</dt>
              <dd>The name you pick, your goal, your streak, whether you checked in, and what you write in chat.</dd>
            </div>
            <div>
              <dt className="font-bold">Your pod never sees</dt>
              <dd>Your email, time zone, mood, private notes or toolkit.</dd>
            </div>
            <div>
              <dt className="font-bold">Yours to take or erase</dt>
              <dd>Download everything as a file, or delete your account and all of it at once.</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="mx-auto mt-24 max-w-6xl px-5">
        <h2 className="max-w-2xl text-3xl font-bold sm:text-4xl">Run it for your own community</h2>
        <p className="mt-3 max-w-2xl text-lg text-ink-soft">
          A school, a clinic, a recovery group or a family can host PodLink on one small server. No paid services or API keys are needed.
        </p>
        <Link href="/docs" className={buttonStyles({ variant: 'outline', size: 'lg', className: 'mt-6' })}>
          How to run your own
        </Link>
      </section>
    </>
  );
}
