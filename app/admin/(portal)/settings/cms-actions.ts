'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/services/admin';
import { recordAdminAudit } from '@/lib/services/audit';
import {
  discardCmsDraft,
  publishCmsDraft,
  restoreCmsVersion,
  restoreDefaultCms,
  saveCmsDraft,
  uploadPlatformAsset,
} from '@/lib/services/cms';
import type { PlatformCmsConfig } from '@/lib/cms/landing-cms';

export interface CmsActionResult {
  ok: boolean;
  message: string;
  url?: string;
}

export async function saveCmsDraftAction(config: PlatformCmsConfig): Promise<CmsActionResult> {
  const admin = await requireAdmin();
  try {
    await saveCmsDraft(config, admin.userId);
    await recordAdminAudit({
      actorId: admin.userId,
      action: 'cms.draft_saved',
      entityType: 'platform_cms',
    });
    revalidatePath('/admin/settings');
    return { ok: true, message: 'Draft saved. Preview your changes or click Publish to make them live.' };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'Failed to save draft.' };
  }
}

export async function publishCmsAction(config?: PlatformCmsConfig, label?: string): Promise<CmsActionResult> {
  const admin = await requireAdmin();
  try {
    if (config) {
      await saveCmsDraft(config, admin.userId);
    }
    await publishCmsDraft(admin.userId, label || 'Published from Admin Settings');
    await recordAdminAudit({
      actorId: admin.userId,
      action: 'cms.published',
      entityType: 'platform_cms',
      after: { label: label || 'Published from Admin Settings' },
    });
    revalidatePath('/');
    revalidatePath('/login');
    revalidatePath('/admin/settings');
    return { ok: true, message: 'Changes published! The public landing page and branding are now live.' };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'Failed to publish changes.' };
  }
}

export async function discardCmsDraftAction(): Promise<CmsActionResult> {
  const admin = await requireAdmin();
  try {
    await discardCmsDraft(admin.userId);
    await recordAdminAudit({
      actorId: admin.userId,
      action: 'cms.draft_discarded',
      entityType: 'platform_cms',
    });
    revalidatePath('/admin/settings');
    return { ok: true, message: 'Unpublished draft changes discarded.' };
  } catch {
    return { ok: false, message: 'Could not discard draft.' };
  }
}

export async function restoreCmsVersionAction(versionId: string): Promise<CmsActionResult> {
  const admin = await requireAdmin();
  try {
    const ok = await restoreCmsVersion(versionId, admin.userId);
    if (!ok) return { ok: false, message: 'Version not found.' };
    await recordAdminAudit({
      actorId: admin.userId,
      action: 'cms.version_restored',
      entityType: 'platform_cms',
      entityId: versionId,
    });
    revalidatePath('/admin/settings');
    return { ok: true, message: 'Version loaded into draft. Preview and click Publish to make it live.' };
  } catch {
    return { ok: false, message: 'Could not restore version.' };
  }
}

export async function restoreDefaultCmsAction(): Promise<CmsActionResult> {
  const admin = await requireAdmin();
  try {
    await restoreDefaultCms(admin.userId);
    await recordAdminAudit({
      actorId: admin.userId,
      action: 'cms.defaults_restored',
      entityType: 'platform_cms',
    });
    revalidatePath('/admin/settings');
    return { ok: true, message: 'Default content loaded into draft. Click Publish to apply.' };
  } catch {
    return { ok: false, message: 'Could not restore defaults.' };
  }
}

export async function uploadPlatformAssetAction(formData: FormData): Promise<CmsActionResult> {
  await requireAdmin();
  const file = formData.get('file');
  const slot = String(formData.get('slot') ?? 'asset');
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: 'Please choose an image file to upload.' };
  }
  const res = await uploadPlatformAsset(file, slot);
  if (!res.ok) return { ok: false, message: res.message };
  return { ok: true, message: 'Image uploaded.', url: res.url };
}
