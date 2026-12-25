'use client';

import { api } from '@/lib/client';
import { Button } from '../ui/button';
import { Confirm } from '../ui/confirm';
import { useAction } from './useAction';

export function ReportActions({ id }: { id: string }) {
  const { busy, run } = useAction();
  const act = (action: string, done: string) => run(() => api(`/api/admin/reports/${id}`, { method: 'POST', body: { action } }), done);
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      <Button size="sm" disabled={busy} onClick={() => act('remove', 'Message removed.')}>
        Remove message
      </Button>
      <Button size="sm" variant="outline" disabled={busy} onClick={() => act('dismiss', 'Report dismissed.')}>
        Keep it
      </Button>
      <Confirm
        trigger={
          <Button size="sm" variant="danger" disabled={busy}>
            Suspend author
          </Button>
        }
        title="Suspend this person?"
        description="Their message is removed, they are signed out and taken out of their pod. You can lift it later."
        action="Suspend"
        onConfirm={() => act('suspend', 'Account suspended.')}
      />
    </div>
  );
}

export function LiftSuspension({ id }: { id: string }) {
  const { busy, run } = useAction();
  return (
    <Button size="sm" variant="outline" busy={busy} onClick={() => run(() => api(`/api/admin/members/${id}`, { method: 'DELETE' }), 'Suspension lifted.')}>
      Lift suspension
    </Button>
  );
}
