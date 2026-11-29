import { NextResponse } from 'next/server';
import { getAdminContext } from '@/lib/services/admin';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { mergeWithDefaultCms, type PlatformCmsConfig } from '@/lib/cms/landing-cms';
import type { Json } from '@/types/database';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const admin = await getAdminContext();
  if (!admin) {
    return NextResponse.json({ error: 'Super Admin authentication required.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const sanitized = mergeWithDefaultCms((body ?? {}) as Partial<PlatformCmsConfig>);
  const sb = createSupabaseAdminClient();
  const { error } = await sb.from('platform_settings').upsert(
    {
      key: `cms_ephemeral_preview_${admin.userId}`,
      value: sanitized as unknown as Json,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' },
  );

  if (error) {
    return NextResponse.json({ error: 'Failed to store preview state.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
