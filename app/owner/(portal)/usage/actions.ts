'use server';

import { revalidatePath } from 'next/cache';
import { requireOwner } from '@/lib/services/owner';
import { createCapacityRequest } from '@/lib/services/addons-and-limits';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

export interface CapacityRequestState {
  ok: boolean;
  message?: string;
}

export async function submitCapacityRequestAction(
  _prev: CapacityRequestState,
  fd: FormData,
): Promise<CapacityRequestState> {
  const owner = await requireOwner();
  const requestType = String(fd.get('requestType') ?? 'capacity') === 'feature' ? 'feature' : 'capacity';
  const targetKey = String(fd.get('targetKey') ?? '').trim();
  const qtyRaw = String(fd.get('requestedQuantity') ?? '').trim();
  const reason = String(fd.get('reason') ?? '').trim();
  const remarks = String(fd.get('remarks') ?? '').trim() || null;

  if (!targetKey) return { ok: false, message: 'Select a resource or feature.' };
  if (reason.length < 5) return { ok: false, message: 'Please provide a brief reason (at least 5 characters).' };

  const requestedQuantity = requestType === 'capacity' ? Number(qtyRaw) : null;
  if (requestType === 'capacity' && (!Number.isInteger(requestedQuantity) || (requestedQuantity ?? 0) <= 0)) {
    return { ok: false, message: 'Enter a valid positive quantity.' };
  }

  const req = await createCapacityRequest({
    storeId: owner.storeId,
    storeName: owner.storeName,
    requestedBy: owner.userId,
    requestType,
    targetKey,
    requestedQuantity,
    reason,
    remarks,
  });

  // Also log a support ticket so it surfaces in Admin support notifications
  try {
    const admin = createSupabaseAdminClient();
    await admin.from('support_tickets').insert({
      store_id: owner.storeId,
      requester_id: owner.userId,
      category: 'capacity_request',
      subject: `Capacity Request: ${targetKey}${requestedQuantity ? ` (+${requestedQuantity})` : ''} — ${reason.slice(0, 120)}`,
      status: 'open',
      priority: 'medium',
    });
  } catch {
    // Non-fatal if support_tickets schema differs
  }

  revalidatePath('/owner/usage');
  revalidatePath('/admin/support');
  return { ok: true, message: `Request submitted (${req.targetKey}). Your platform administrator will review it shortly.` };
}
