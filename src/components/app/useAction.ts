'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { messageOf } from '@/lib/client';

/** Runs a request, shows an error if it fails, and reloads the page's data if it works. */
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function run(work: () => Promise<unknown>, done?: string): Promise<boolean> {
    setBusy(true);
    try {
      await work();
      if (done) toast.success(done);
      router.refresh();
      return true;
    } catch (error) {
      toast.error(messageOf(error));
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, run };
}
