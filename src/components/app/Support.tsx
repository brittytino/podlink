'use client';

import { HeartPulse } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/client';
import { Button, buttonStyles } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { Field, Textarea } from '../ui/field';
import { useAction } from './useAction';

export function AskForSupport({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const { busy, run } = useAction();
  const router = useRouter();
  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button variant="danger" className={className}>
          <HeartPulse aria-hidden /> Ask for support
        </Button>
      }
      title="Ask your pod for support"
      description="Everyone in your pod is told right away. You don’t have to explain."
    >
      <Field label="Anything you want to say (optional)">
        {(p) => <Textarea {...p} maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)} />}
      </Field>
      <Button
        className="mt-4 w-full"
        size="lg"
        busy={busy}
        onClick={async () => {
          if (await run(() => api('/api/alerts', { method: 'POST', body: { message } }))) {
            setOpen(false);
            setMessage('');
            router.push('/pod');
          }
        }}
      >
        Tell my pod
      </Button>
      <p className="mt-5 border-t pt-4 text-sm">
        Your pod isn’t an emergency service and may be asleep. If you might be in danger, talk to a trained person now.
      </p>
      <Link href="/crisis" className={buttonStyles({ variant: 'outline', className: 'mt-3 w-full' })}>
        See crisis lines
      </Link>
    </Dialog>
  );
}
