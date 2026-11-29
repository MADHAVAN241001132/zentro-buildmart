'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/services/admin';
import { recordAdminAudit } from '@/lib/services/audit';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { ticketSchema } from '@/lib/validation/admin';
import {
  createStoreAddon,
  listCapacityRequests,
  updateCapacityRequestDecision,
} from '@/lib/services/addons-and-limits';
import { istDate } from '@/lib/entitlements/rules';

export interface TicketUpdateState {
  ok: boolean;
  message?: string;
  status?: string;
  priority?: string;
}

export async function updateTicketAction(_prev: TicketUpdateState, formData: FormData): Promise<TicketUpdateState> {
  const admin = await requireAdmin();
  const parsed = ticketSchema.safeParse({
    ticketId: String(formData.get('ticketId') ?? ''),
    status: String(formData.get('status') ?? ''),
    priority: String(formData.get('priority') ?? ''),
  });
  if (!parsed.success) {
    return { ok: false, message: 'Invalid status or priority selected.' };
  }
  const d = parsed.data;

  const supabase = createSupabaseAdminClient();
  const { data: before } = await supabase.from('support_tickets').select('store_id, status, priority').eq('id', d.ticketId).maybeSingle();
  if (!before) return { ok: false, message: 'Ticket not found.' };

  const closing = d.status === 'resolved' || d.status === 'closed';
  const { error } = await supabase
    .from('support_tickets')
    .update({ status: d.status, priority: d.priority, updated_at: new Date().toISOString(), resolved_at: closing ? new Date().toISOString() : null })
    .eq('id', d.ticketId);
  if (error) {
    return { ok: false, message: 'Could not update ticket. Please try again.' };
  }

  await recordAdminAudit({
    actorId: admin.userId,
    storeId: (before.store_id as string | null) ?? null,
    action: 'ticket.updated',
    entityType: 'support_ticket',
    entityId: d.ticketId,
    before: { status: before.status, priority: before.priority },
    after: { status: d.status, priority: d.priority },
  });
  revalidatePath('/admin/support');
  revalidatePath('/admin');
  return { ok: true, message: 'Saved', status: d.status, priority: d.priority };
}

export interface CapacityReviewState {
  ok: boolean;
  message?: string;
}

export async function reviewCapacityRequestAction(
  _prev: CapacityReviewState,
  formData: FormData,
): Promise<CapacityReviewState> {
  const admin = await requireAdmin();
  const requestId = String(formData.get('requestId') ?? '').trim();
  const decision = String(formData.get('decision') ?? '').trim();
  const adminRemarks = String(formData.get('adminRemarks') ?? '').trim() || null;
  const priceRupeesRaw = String(formData.get('approvedPriceRupees') ?? '').trim();
  const pricePaise = priceRupeesRaw ? Math.max(0, Math.round(Number(priceRupeesRaw) * 100)) : 0;

  if (!requestId || (decision !== 'approved' && decision !== 'rejected')) {
    return { ok: false, message: 'Invalid capacity request decision.' };
  }

  const all = await listCapacityRequests();
  const req = all.find((r) => r.id === requestId);
  if (!req) return { ok: false, message: 'Capacity request not found.' };

  let assignedAddonId: string | null = null;
  if (decision === 'approved') {
    const addon = await createStoreAddon(
      req.storeId,
      {
        addonName: `Approved Request: ${req.targetKey}`,
        addonType: req.requestType,
        targetKey: req.targetKey,
        quantity: req.requestType === 'capacity' ? (req.requestedQuantity ?? 100) : null,
        pricePaise,
        paymentType: pricePaise > 0 ? 'one_time' : 'complimentary',
        activationDate: istDate(),
        expiryDate: null,
        autoRenew: false,
        isActive: true,
        remarks: adminRemarks ?? req.reason,
      },
      admin.userId,
    );
    assignedAddonId = addon.id;
  }

  await updateCapacityRequestDecision(requestId, {
    status: decision,
    adminRemarks,
    approvedPricePaise: decision === 'approved' ? pricePaise : null,
    assignedAddonId,
    reviewedBy: admin.userId,
  });

  await recordAdminAudit({
    actorId: admin.userId,
    storeId: req.storeId,
    action: `capacity_request.${decision}`,
    entityType: 'capacity_request',
    entityId: requestId,
    after: { targetKey: req.targetKey, decision, assignedAddonId },
  });

  revalidatePath('/admin/support');
  revalidatePath(`/admin/stores/${req.storeId}`);
  revalidatePath('/owner/usage');
  return {
    ok: true,
    message: decision === 'approved' ? 'Request approved and add-on assigned.' : 'Request rejected.',
  };
}
