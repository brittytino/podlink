import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { LoaderCircle } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

const variants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-55 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-brand text-on-brand hover:bg-brand-hover',
        good: 'bg-good text-white hover:opacity-90 dark:text-black',
        outline: 'border border-line-strong bg-card text-ink hover:bg-sunken',
        soft: 'bg-sunken text-ink hover:bg-line',
        ghost: 'text-ink hover:bg-sunken',
        danger: 'border border-brand text-brand hover:bg-brand-soft',
      },
      size: {
        sm: 'h-9 px-4 text-sm [&_svg]:size-4',
        md: 'h-11 px-5 text-base [&_svg]:size-5',
        lg: 'h-13 px-7 text-lg [&_svg]:size-5',
        icon: 'size-11 [&_svg]:size-5',
        'icon-sm': 'size-9 [&_svg]:size-4.5',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

type Variants = VariantProps<typeof variants>;

/** Later classes win, so `className: 'hidden md:inline-flex'` really hides it on small screens. */
export const buttonStyles = ({ className, ...options }: Variants & { className?: string } = {}) => cn(variants(options), className);

type Props = ComponentProps<'button'> & Variants & { asChild?: boolean; busy?: boolean };

export function Button({ className, variant, size, asChild, busy, disabled, children, type = 'button', ...props }: Props) {
  if (asChild) {
    return (
      <Slot className={cn(buttonStyles({ variant, size }), className)} {...props}>
        {children}
      </Slot>
    );
  }
  return (
    <button
      type={type}
      className={cn(buttonStyles({ variant, size }), className)}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      {...props}
    >
      {busy && <LoaderCircle className="animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
