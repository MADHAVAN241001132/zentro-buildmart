'use server';

import { requireOwnerPermission } from '@/lib/services/owner';
import type { AppearanceActionInput } from '@/components/studio/storefront-studio-editor';

const ADMIN_ONLY_MESSAGE = 'Storefront template and theme modifications are restricted to Super Admin.';

export async function ownerSaveAppearanceDraftAction(_input: AppearanceActionInput) {
  await requireOwnerPermission('store_settings');
  return { ok: false, message: ADMIN_ONLY_MESSAGE };
}

export async function ownerPublishAppearanceAction(_input: AppearanceActionInput) {
  await requireOwnerPermission('store_settings');
  return { ok: false, message: ADMIN_ONLY_MESSAGE };
}

export async function ownerDiscardAppearanceDraftAction() {
  await requireOwnerPermission('store_settings');
  return { ok: false, message: ADMIN_ONLY_MESSAGE };
}

export async function ownerRestoreAppearanceVersionAction(_historyId: string) {
  await requireOwnerPermission('store_settings');
  return { ok: false, message: ADMIN_ONLY_MESSAGE };
}

export async function ownerResetAppearanceAction() {
  await requireOwnerPermission('store_settings');
  return { ok: false, message: ADMIN_ONLY_MESSAGE };
}
