'use client';

import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { FormMessage } from '@/components/ui/form-message';
import { scanSkuAction, type PosState } from './actions';

const INITIAL: PosState = { ok: false };

/** Barcode scanners send the code followed by Enter, which submits this form. */
export function ScanForm({ billId }: { billId: string }) {
  const [state, action, pending] = useActionState(scanSkuAction, INITIAL);
  return (
    <form action={action} className="grid gap-3 rounded-card border border-line bg-card p-4 sm:flex sm:flex-wrap sm:items-end" autoComplete="off">
      <input type="hidden" name="billId" value={billId} />
      <label className="grid min-w-0 flex-1 gap-1 text-sm">
        Scan or type SKU
        <input name="sku" autoFocus className="w-full min-w-0 rounded-control border border-line bg-card px-3 py-2 font-mono text-sm" />
      </label>
      <Button type="submit" disabled={pending} className="w-full sm:w-auto">{pending ? 'Adding…' : 'Add by SKU'}</Button>
      <div className="w-full">
        <FormMessage ok={state.ok} message={state.message} />
      </div>
    </form>
  );
}
