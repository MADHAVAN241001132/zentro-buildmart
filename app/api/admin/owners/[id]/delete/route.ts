import { NextResponse } from 'next/server';
import { getAdminContext } from '@/lib/services/admin';
import {
  executePermanentOwnerDeletion,
  getOwnerDeletionImpact,
  type OwnerDeletionScope,
} from '@/lib/services/permanent-deletion';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getAdminContext();
  if (!admin) return NextResponse.json({ error: 'Super Admin authentication required.' }, { status: 401 });

  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: 'Invalid owner ID.' }, { status: 400 });

  const impact = await getOwnerDeletionImpact(id);
  if (!impact) return NextResponse.json({ error: 'Owner not found.' }, { status: 404 });
  return NextResponse.json({ impact });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getAdminContext();
  if (!admin) return NextResponse.json({ error: 'Super Admin authentication required.' }, { status: 401 });

  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: 'Invalid owner ID.' }, { status: 400 });

  let body: {
    scope?: OwnerDeletionScope;
    selectedStoreIds?: string[];
    transferToOwnerId?: string;
    confirmationText?: string;
    adminPassword?: string;
    overrideFinancialBlockers?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const scope: OwnerDeletionScope = body.scope === 'owner_and_stores' ? 'owner_and_stores' : 'owner_only';
  const result = await executePermanentOwnerDeletion({
    profileId: id,
    scope,
    selectedStoreIds: Array.isArray(body.selectedStoreIds) ? body.selectedStoreIds : [],
    transferToOwnerId: body.transferToOwnerId,
    confirmationText: body.confirmationText ?? '',
    adminUserId: admin.userId,
    adminEmail: admin.email ?? '',
    adminPassword: body.adminPassword ?? '',
    overrideFinancialBlockers: Boolean(body.overrideFinancialBlockers),
  });

  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
