import 'server-only';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { DEFAULT_PLATFORM_CMS, mergeWithDefaultCms, type PlatformCmsConfig } from '@/lib/cms/landing-cms';
import type { Json } from '@/types/database';

export interface CmsVersionSummary {
  id: string;
  versionNumber: number;
  label: string;
  createdAt: string;
  createdBy: string | null;
  isPublished: boolean;
}

export interface CmsAdminState {
  draft: PlatformCmsConfig;
  published: PlatformCmsConfig;
  status: 'draft_changes' | 'published';
  lastModifiedAt: string | null;
  lastPublishedAt: string | null;
  modifiedBy: string | null;
  versions: CmsVersionSummary[];
}

interface StoredCmsBundle {
  draft: PlatformCmsConfig;
  published: PlatformCmsConfig;
  hasUnpublishedDraft: boolean;
  lastModifiedAt: string | null;
  lastPublishedAt: string | null;
  modifiedBy: string | null;
  versions: {
    id: string;
    versionNumber: number;
    label: string;
    config: PlatformCmsConfig;
    createdAt: string;
    createdBy: string | null;
    isPublished: boolean;
  }[];
}

const CMS_SETTING_KEY = 'cms_landing_state_v1';

async function readBundle(): Promise<StoredCmsBundle> {
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin
      .from('platform_settings')
      .select('value')
      .eq('key', CMS_SETTING_KEY)
      .maybeSingle();

    if (data?.value && typeof data.value === 'object') {
      const raw = data.value as Partial<StoredCmsBundle>;
      return {
        draft: mergeWithDefaultCms(raw.draft),
        published: mergeWithDefaultCms(raw.published),
        hasUnpublishedDraft: Boolean(raw.hasUnpublishedDraft),
        lastModifiedAt: typeof raw.lastModifiedAt === 'string' ? raw.lastModifiedAt : null,
        lastPublishedAt: typeof raw.lastPublishedAt === 'string' ? raw.lastPublishedAt : null,
        modifiedBy: typeof raw.modifiedBy === 'string' ? raw.modifiedBy : null,
        versions: Array.isArray(raw.versions) ? raw.versions : [],
      };
    }
  } catch {
    // Fallback to defaults
  }

  return {
    draft: DEFAULT_PLATFORM_CMS,
    published: DEFAULT_PLATFORM_CMS,
    hasUnpublishedDraft: false,
    lastModifiedAt: null,
    lastPublishedAt: null,
    modifiedBy: null,
    versions: [],
  };
}

async function writeBundle(bundle: StoredCmsBundle): Promise<void> {
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from('platform_settings').upsert(
    {
      key: CMS_SETTING_KEY,
      value: bundle as unknown as Json,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' },
  );
  if (error) {
    throw new Error('Could not persist CMS configuration.');
  }
}

export async function getPublishedCmsConfig(): Promise<PlatformCmsConfig> {
  const bundle = await readBundle();
  return bundle.published;
}

export async function getCmsAdminState(): Promise<CmsAdminState> {
  const bundle = await readBundle();
  return {
    draft: bundle.draft,
    published: bundle.published,
    status: bundle.hasUnpublishedDraft ? 'draft_changes' : 'published',
    lastModifiedAt: bundle.lastModifiedAt,
    lastPublishedAt: bundle.lastPublishedAt,
    modifiedBy: bundle.modifiedBy,
    versions: bundle.versions.map((v) => ({
      id: v.id,
      versionNumber: v.versionNumber,
      label: v.label,
      createdAt: v.createdAt,
      createdBy: v.createdBy,
      isPublished: v.isPublished,
    })),
  };
}

export async function saveCmsDraft(config: PlatformCmsConfig, actorId: string): Promise<void> {
  const bundle = await readBundle();
  const merged = mergeWithDefaultCms(config);
  await writeBundle({
    ...bundle,
    draft: merged,
    hasUnpublishedDraft: true,
    lastModifiedAt: new Date().toISOString(),
    modifiedBy: actorId,
  });
}

export async function publishCmsDraft(actorId: string, label = 'Published update'): Promise<void> {
  const bundle = await readBundle();
  const now = new Date().toISOString();
  const nextVerNum = (bundle.versions[0]?.versionNumber ?? 0) + 1;
  const newVersion = {
    id: crypto.randomUUID(),
    versionNumber: nextVerNum,
    label,
    config: bundle.draft,
    createdAt: now,
    createdBy: actorId,
    isPublished: true,
  };
  const updatedVersions = [
    newVersion,
    ...bundle.versions.map((v) => ({ ...v, isPublished: false })),
  ].slice(0, 20);

  await writeBundle({
    draft: bundle.draft,
    published: bundle.draft,
    hasUnpublishedDraft: false,
    lastModifiedAt: now,
    lastPublishedAt: now,
    modifiedBy: actorId,
    versions: updatedVersions,
  });
}

export async function discardCmsDraft(actorId: string): Promise<void> {
  const bundle = await readBundle();
  await writeBundle({
    ...bundle,
    draft: bundle.published,
    hasUnpublishedDraft: false,
    lastModifiedAt: new Date().toISOString(),
    modifiedBy: actorId,
  });
}

export async function restoreCmsVersion(versionId: string, actorId: string): Promise<boolean> {
  const bundle = await readBundle();
  const target = bundle.versions.find((v) => v.id === versionId);
  if (!target) return false;
  const now = new Date().toISOString();
  await writeBundle({
    ...bundle,
    draft: mergeWithDefaultCms(target.config),
    hasUnpublishedDraft: true,
    lastModifiedAt: now,
    modifiedBy: actorId,
  });
  return true;
}

export async function restoreDefaultCms(actorId: string): Promise<void> {
  const bundle = await readBundle();
  await writeBundle({
    ...bundle,
    draft: DEFAULT_PLATFORM_CMS,
    hasUnpublishedDraft: true,
    lastModifiedAt: new Date().toISOString(),
    modifiedBy: actorId,
  });
}

const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/x-icon']);

export async function uploadPlatformAsset(
  file: File,
  slot: string,
): Promise<{ ok: true; url: string } | { ok: false; message: string }> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return { ok: false, message: 'Unsupported image format. Use PNG, JPG, WebP, SVG, or ICO.' };
  }
  if (file.size > 4 * 1024 * 1024) {
    return { ok: false, message: 'Image must be 4 MB or smaller.' };
  }

  const admin = createSupabaseAdminClient();
  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
  const safeSlot = slot.replace(/[^a-z0-9_-]/gi, '').slice(0, 40) || 'asset';
  const path = `cms/${safeSlot}-${Date.now()}.${ext}`;
  const bytes = new Uint8Array(await file.arrayBuffer());

  // Try platform-assets bucket first, then store-media fallback
  const buckets = ['platform-assets', 'store-media'];
  for (const bucket of buckets) {
    const { error } = await admin.storage.from(bucket).upload(path, bytes, {
      contentType: file.type,
      upsert: true,
    });
    if (!error) {
      const { data: pub } = admin.storage.from(bucket).getPublicUrl(path);
      return { ok: true, url: pub.publicUrl };
    }
  }

  return { ok: false, message: 'Could not upload image to storage. Ensure storage bucket exists.' };
}
