import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Avatar } from './Avatar';

export interface RingMember {
  id: string;
  name: string;
  avatarUrl?: string | null;
  isAI?: boolean;
  checkedInToday: boolean;
}

interface Props {
  members: RingMember[];
  /** Places still free, drawn as dashed seats. */
  openSeats?: number;
  children?: ReactNode;
  className?: string;
}

const R = 40;
const LENGTH = 2 * Math.PI * R;
const GAP = 6;

/**
 * The pod as a circle. Everyone has an arc; it fills in when they check in today, so a glance says
 * how the pod is doing. The same facts are written out for screen readers.
 */
export function PodRing({ members, openSeats = 0, children, className }: Props) {
  const people = members.filter((m) => !m.isAI);
  const companions = members.filter((m) => m.isAI);
  const seats = [...people, ...companions];
  const total = Math.max(seats.length + openSeats, 1);
  const segment = LENGTH / total - (total > 1 ? GAP : 0);
  const done = people.filter((m) => m.checkedInToday).length;
  const size = total <= 5 ? 19 : total <= 8 ? 15 : 12;

  return (
    <figure className={cn('relative aspect-square', className)}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
        {Array.from({ length: total }, (_, i) => {
          const member = seats[i];
          const rotate = `rotate(${(i / total) * 360 - (segment / LENGTH) * 180} 50 50)`;
          const arc = { cx: 50, cy: 50, r: R, fill: 'none', strokeLinecap: 'round' as const, transform: rotate };
          if (!member) {
            return <circle key={i} {...arc} strokeWidth="1.4" stroke="var(--line-strong)" strokeDasharray={`1.5 4 ${segment - 5.5} ${LENGTH}`} opacity="0.7" />;
          }
          const filled = member.isAI || member.checkedInToday;
          return (
            <g key={member.id}>
              <circle {...arc} strokeWidth="4.5" stroke="var(--line)" strokeDasharray={`${segment} ${LENGTH}`} />
              {filled && (
                <circle
                  {...arc}
                  strokeWidth="4.5"
                  stroke={member.isAI ? 'var(--line-strong)' : 'var(--good-bright)'}
                  strokeDasharray={`${segment} ${LENGTH}`}
                  style={{ ['--segment' as string]: segment, animation: `ring-in 0.7s ${i * 0.08}s cubic-bezier(0.2, 0.7, 0.2, 1) backwards` }}
                />
              )}
            </g>
          );
        })}
      </svg>
      <div aria-hidden>
        {seats.map((member, i) => {
          const angle = (i / total) * 2 * Math.PI - Math.PI / 2;
          return (
            <span
              key={member.id}
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-card p-[0.6%]"
              style={{ left: `${50 + R * Math.cos(angle)}%`, top: `${50 + R * Math.sin(angle)}%`, width: `${size}%` }}
            >
              <Avatar id={member.id} name={member.name} url={member.avatarUrl} isAI={member.isAI} className="aspect-square size-full" />
            </span>
          );
        })}
      </div>
      <figcaption className="absolute inset-[22%] grid place-content-center text-center">
        <span className="sr-only">
          {done} of {people.length} checked in today: {people.map((m) => `${m.name}, ${m.checkedInToday ? 'checked in' : 'not yet'}`).join('; ')}.
        </span>
        {children}
      </figcaption>
    </figure>
  );
}
