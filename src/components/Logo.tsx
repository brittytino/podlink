import { cn } from '@/lib/utils';

/** Five seats around a circle, one of them yours. */
export function LogoMark({ className }: { className?: string }) {
  const segment = 2 * Math.PI * 14 / 5 - 7;
  return (
    <svg viewBox="0 0 40 40" className={cn('size-8', className)} aria-hidden>
      {Array.from({ length: 5 }, (_, i) => (
        <circle
          key={i}
          cx="20"
          cy="20"
          r="14"
          fill="none"
          strokeWidth="6.5"
          strokeLinecap="round"
          stroke={i === 0 ? 'var(--brand-bright)' : 'currentColor'}
          strokeDasharray={`${segment} 200`}
          transform={`rotate(${i * 72 - 90 - (segment / (2 * Math.PI * 14)) * 180} 20 20)`}
        />
      ))}
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-display text-xl font-bold tracking-tight', className)}>
      <LogoMark />
      PodLink
    </span>
  );
}
