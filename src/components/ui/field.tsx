'use client';

import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export const inputStyles =
  'w-full rounded-xl border border-line-strong bg-card px-3.5 text-base text-ink placeholder:text-ink-soft disabled:opacity-60 aria-invalid:border-brand';

interface FieldProps {
  label: string;
  hint?: ReactNode;
  error?: string;
  className?: string;
  children: (props: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: true }) => ReactNode;
}

/** A label, its control, and the hint or error that a screen reader should read with it. */
export function Field({ label, hint, error, className, children }: FieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  return (
    <div className={cn('grid gap-1.5', className)}>
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {children({
        id,
        'aria-describedby': hint || error ? noteId : undefined,
        'aria-invalid': error ? true : undefined,
      })}
      {(error || hint) && (
        <p id={noteId} className={cn('text-sm', error ? 'font-medium text-brand' : 'text-ink-soft')}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(inputStyles, 'h-11', className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return <textarea className={cn(inputStyles, 'min-h-24 resize-y py-2.5', className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select className={cn(inputStyles, 'h-11 pr-8', className)} {...props} />;
}

export function FormError({ children }: { children?: ReactNode }) {
  // Always in the page, so screen readers announce it when it fills in
  return (
    <div role="alert">
      {children && <p className="rounded-xl bg-brand-soft px-4 py-3 font-medium text-brand dark:text-ink">{children}</p>}
    </div>
  );
}
