'use client';

import * as A from '@radix-ui/react-alert-dialog';
import type { ReactNode } from 'react';
import { buttonStyles } from './button';

interface Props {
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: string;
  description: ReactNode;
  action: string;
  onConfirm: () => void;
}

/** For things that can't be undone. */
export function Confirm({ trigger, open, onOpenChange, title, description, action, onConfirm }: Props) {
  return (
    <A.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <A.Trigger asChild>{trigger}</A.Trigger>}
      <A.Portal>
        <A.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=open]:fade-in" />
        <A.Content className="fixed top-1/2 left-1/2 z-50 w-[min(26rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-card p-6 shadow-lift">
          <A.Title className="text-xl font-bold">{title}</A.Title>
          <A.Description className="mt-2 text-ink-soft">{description}</A.Description>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <A.Cancel className={buttonStyles({ variant: 'ghost' })}>Cancel</A.Cancel>
            <A.Action className={buttonStyles()} onClick={onConfirm}>
              {action}
            </A.Action>
          </div>
        </A.Content>
      </A.Portal>
    </A.Root>
  );
}
