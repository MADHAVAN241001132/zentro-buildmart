import 'server-only';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

export type AvatarEntityType = 'supplier' | 'customer';

const AVATAR_BUCKET = 'profile-avatars';

export async function getEntityAvatarsMap(storeId: string): Promise<Record<string, string>> {
  const sb = createSupabaseAdminClient();
  const { data } = await sb.from('store_settings').select('opening_hours').eq('store_id', storeId).maybeSingle();
  const oh = (data?.opening_hours as Record<string, unknown> | null) ?? {};
  const map = oh.__entity_avatars;
  if (!map || typeof map !== 'object') return {};
  return map as Record<string, string>;
}

export async function setEntityAvatarUrl(
  storeId: string,
  entityType: AvatarEntityType,
  entityId: string,
  avatarUrl: string | null,
): Promise<void> {
  const sb = createSupabaseAdminClient();
  const key = `${entityType}:${entityId}`;
  const { data } = await sb.from('store_settings').select('opening_hours').eq('store_id', storeId).maybeSingle();
  const oh = { ...((data?.opening_hours as Record<string, unknown> | null) ?? {}) };
  const current = { ...((oh.__entity_avatars as Record<string, string> | undefined) ?? {}) };
  if (avatarUrl) {
    current[key] = avatarUrl;
  } else {
    delete current[key];
  }
  oh.__entity_avatars = current;
  await sb.from('store_settings').update({ opening_hours: oh as never }).eq('store_id', storeId);

  // Best-effort sync to nullable avatar_url column if migration 0068 is applied
  try {
    const table = entityType === 'supplier' ? 'suppliers' : 'customers';
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (sb as any).from(table).update({ avatar_url: avatarUrl }).eq('id', entityId).eq('store_id', storeId);
  } catch {
    // Column may not exist before migration 0068; store_settings fallback handles it cleanly
  }
}

export async function uploadEntityAvatarBuffer(
  storeId: string,
  entityType: AvatarEntityType,
  entityId: string,
  buffer: Buffer,
  contentType: string,
): Promise<string> {
  const sb = createSupabaseAdminClient();
  const ext = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : 'jpg';
  const objectPath = `${storeId}/${entityType}s/${entityId}-${Date.now()}.${ext}`;
  let { error } = await sb.storage.from(AVATAR_BUCKET).upload(objectPath, buffer, {
    contentType,
    upsert: true,
  });
  if (error && /bucket/i.test(error.message)) {
    await sb.storage.createBucket(AVATAR_BUCKET, {
      public: true,
      fileSizeLimit: 3 * 1024 * 1024,
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    });
    const retry = await sb.storage.from(AVATAR_BUCKET).upload(objectPath, buffer, {
      contentType,
      upsert: true,
    });
    error = retry.error;
  }
  if (error) throw new Error(error.message);
  const { data: pub } = sb.storage.from(AVATAR_BUCKET).getPublicUrl(objectPath);
  const url = pub.publicUrl;
  await setEntityAvatarUrl(storeId, entityType, entityId, url);
  return url;
}
