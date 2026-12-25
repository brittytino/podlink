'use client';

import * as M from '@radix-ui/react-dropdown-menu';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Menu({ trigger, children }: { trigger: ReactNode; children: ReactNode }) {
  return (
    <M.Root modal={false}>
      <M.Trigger asChild>{trigger}</M.Trigger>
      <M.Portal>
        <M.Content
          align="end"
          sideOffset={6}
          collisionPadding={12}
          className="z-50 min-w-48 rounded-2xl border bg-card p-1.5 shadow-lift data-[state=open]:animate-in data-[state=open]:fade-in"
        >
          {children}
        </M.Content>
      </M.Portal>
    </M.Root>
  );
}

const itemStyles =
  'flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 font-medium outline-none data-[highlighted]:bg-sunken [&_svg]:size-4.5';

export function MenuItem({ danger, onSelect, children }: { danger?: boolean; onSelect: () => void; children: ReactNode }) {
  return (
    <M.Item className={cn(itemStyles, danger && 'text-brand')} onSelect={onSelect}>
      {children}
    </M.Item>
  );
}
