'use client';

import * as S from '@radix-ui/react-switch';
import type { ComponentProps } from 'react';

export function Switch(props: ComponentProps<typeof S.Root>) {
  return (
    <S.Root
      {...props}
      className="h-7 w-12 shrink-0 rounded-full border border-line-strong bg-sunken p-0.5 transition-colors data-[state=checked]:border-good data-[state=checked]:bg-good disabled:opacity-60"
    >
      <S.Thumb className="block size-5.5 rounded-full border border-line-strong bg-white transition-transform data-[state=checked]:translate-x-5 data-[state=checked]:border-transparent" />
    </S.Root>
  );
}
