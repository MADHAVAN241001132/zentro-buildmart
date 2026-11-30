import { NextResponse } from 'next/server';
import { ensureGuestSession, readGuestSession, resetGuestSession } from '@/lib/services/guest';
import { getStoreBySlug } from '@/lib/services/storefront';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ storeSlug: string }> },
) {
  const { storeSlug } = await params;
  const store = await getStoreBySlug(storeSlug);
  if (!store) {
    return NextResponse.json({ error: 'Store not found' }, { status: 404, headers: { 'Cache-Control': 'private, no-store' } });
  }
  const existing = await readGuestSession(store.id, storeSlug);
  const session = existing ?? (await ensureGuestSession(store.id, storeSlug));
  return NextResponse.json(
    { ok: true, sessionId: session.id, created: !existing },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ storeSlug: string }> },
) {
  const { storeSlug } = await params;
  const store = await getStoreBySlug(storeSlug);
  if (!store) {
    return NextResponse.json({ error: 'Store not found' }, { status: 404, headers: { 'Cache-Control': 'private, no-store' } });
  }
  const body = (await request.json().catch(() => ({}))) as { action?: string };
  const session =
    body.action === 'reset'
      ? await resetGuestSession(store.id, storeSlug)
      : await ensureGuestSession(store.id, storeSlug);

  return NextResponse.json(
    { ok: true, sessionId: session.id },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
