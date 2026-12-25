'use client';

import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { api } from '@/lib/client';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Dialog } from '../ui/dialog';
import { Field, Input, Textarea } from '../ui/field';
import { useAction } from './useAction';

interface Item {
  id: string;
  title: string;
  description: string;
}

const IDEAS = [
  { title: 'Wait ten minutes', description: 'Cravings rise and pass. Set a timer and decide after it.' },
  { title: 'Change rooms', description: 'Step outside or go where the habit doesn’t happen.' },
  { title: 'Call someone', description: 'It doesn’t have to be about this.' },
  { title: 'Remember why', description: 'The reason I started is…' },
];

export function Toolkit({ items }: { items: Item[] }) {
  const { busy, run } = useAction();
  const [editing, setEditing] = useState<Partial<Item> | null>(null);
  const unused = IDEAS.filter((idea) => !items.some((i) => i.title === idea.title));

  const move = (from: number, to: number) => {
    const order = items.map((i) => i.id);
    order.splice(to, 0, ...order.splice(from, 1));
    return run(() => api('/api/toolkit', { method: 'PUT', body: { order } }));
  };

  return (
    <>
      <ul className="grid gap-3">
        {items.map((item, i) => (
          <li key={item.id} className="flex items-start gap-3 rounded-3xl border bg-card p-5">
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold">{item.title}</h2>
              {item.description && <p className="mt-0.5 break-words whitespace-pre-wrap">{item.description}</p>}
            </div>
            <div className="flex flex-wrap justify-end">
              <Button variant="ghost" size="icon-sm" disabled={busy || i === 0} aria-label={`Move ${item.title} up`} onClick={() => move(i, i - 1)}>
                <ArrowUp aria-hidden />
              </Button>
              <Button variant="ghost" size="icon-sm" disabled={busy || i === items.length - 1} aria-label={`Move ${item.title} down`} onClick={() => move(i, i + 1)}>
                <ArrowDown aria-hidden />
              </Button>
              <Button variant="ghost" size="icon-sm" aria-label={`Edit ${item.title}`} onClick={() => setEditing(item)}>
                <Pencil aria-hidden />
              </Button>
              <Button variant="ghost" size="icon-sm" disabled={busy} aria-label={`Delete ${item.title}`} onClick={() => run(() => api(`/api/toolkit/${item.id}`, { method: 'DELETE' }))}>
                <Trash2 aria-hidden />
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <Button className="mt-4" onClick={() => setEditing({})}>
        <Plus aria-hidden /> Add something that helps
      </Button>
      {unused.length > 0 && (
        <Card className="mt-6">
          <h2 className="text-lg font-bold">Ideas to start with</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {unused.map((idea) => (
              <li key={idea.title}>
                <Button variant="outline" size="sm" onClick={() => setEditing(idea)}>
                  <Plus aria-hidden /> {idea.title}
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} title={editing?.id ? 'Edit' : 'Add to your toolkit'}>
        <form
          key={editing?.id ?? editing?.title}
          className="grid gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            const body = { title: form.get('title'), description: form.get('description') };
            const saved = await run(() =>
              editing?.id ? api(`/api/toolkit/${editing.id}`, { method: 'PATCH', body }) : api('/api/toolkit', { method: 'POST', body }),
            );
            if (saved) setEditing(null);
          }}
        >
          <Field label="What helps?">{(p) => <Input {...p} name="title" required maxLength={80} defaultValue={editing?.title} />}</Field>
          <Field label="Details (optional)">{(p) => <Textarea {...p} name="description" maxLength={1000} defaultValue={editing?.description} />}</Field>
          <Button type="submit" busy={busy}>
            Save
          </Button>
        </form>
      </Dialog>
    </>
  );
}
