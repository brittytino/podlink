import type { ReactNode } from 'react';

export function Page({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-10 sm:pt-16">
      <h1 className="max-w-3xl text-4xl font-bold sm:text-5xl">{title}</h1>
      {intro && <p className="mt-4 max-w-2xl text-xl text-ink-soft">{intro}</p>}
      <div className="prose mt-8">{children}</div>
    </div>
  );
}
