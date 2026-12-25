import { cn } from '@/lib/utils';

/** A small stable number from any text. Not for security. */
function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

const COATS = ['#ff8fa3', '#ffb26b', '#ffd166', '#8ed99b', '#62cfc4', '#7ab8f5', '#a79bf5', '#e59be8'];
const MOUTHS = ['M17 26q3 3 6 0', 'M16.5 25q3.5 4.5 7 0z', 'M17.5 26.5h5', 'M17 26.5q1.5-2 3 0t3 0'];
const BODIES = [
  'M20 4c10 0 15 7 15 16.5S29 36 20 36 5 30 5 20.5 10 4 20 4z',
  'M20 5c5 0 7 3 10 6s5 6 5 10c0 8-6 14-15 14S5 29 5 21c0-4 2-7 5-10s5-6 10-6z',
  'M9 11c3-5 7-6 11-6s8 1 11 6 4 8 4 11c0 9-7 13-15 13S5 31 5 22c0-3 1-6 4-11z',
  'M12 6h16c5 0 8 4 8 9v11c0 6-4 9-9 9H13c-5 0-9-3-9-9V15c0-5 3-9 8-9z',
];

interface Props {
  id: string;
  name: string;
  url?: string | null;
  isAI?: boolean;
  className?: string;
}

/**
 * The picture someone uploaded, or a face drawn here from their id. Nothing is requested from an
 * avatar service, so no outside company learns who is in a pod.
 */
export function Avatar({ id, name, url, isAI, className }: Props) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element -- already resized and private to members
    return <img src={url} alt="" title={name} className={cn('size-10 shrink-0 rounded-full object-cover', className)} />;
  }
  const h = hash(id);
  const coat = isAI ? '#c9c0d3' : COATS[h % COATS.length];
  return (
    <svg viewBox="0 0 40 40" aria-hidden className={cn('size-10 shrink-0', className)}>
      <path d={isAI ? BODIES[3] : BODIES[(h >>> 4) % BODIES.length]} fill={coat} />
      {isAI ? (
        <g stroke="#241a2e" strokeWidth="2.2" strokeLinecap="round">
          <path d="M12.5 18h4M23.5 18h4M20 6V1.5" />
        </g>
      ) : (
        <g fill="#241a2e">
          <circle cx="14.5" cy="18" r={1.6 + ((h >>> 8) % 3) * 0.35} />
          <circle cx="25.5" cy="18" r={1.6 + ((h >>> 8) % 3) * 0.35} />
        </g>
      )}
      <path d={MOUTHS[(h >>> 12) % MOUTHS.length]} fill="none" stroke="#241a2e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
