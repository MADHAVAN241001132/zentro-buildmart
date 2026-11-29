'use server';

import { requireAdmin } from '@/lib/services/admin';
import {
  discardStoreAppearanceDraft,
  publishStoreAppearance,
  resetStoreAppearanceToDefault,
  restoreStoreAppearanceVersion,
  saveStoreAppearanceDraft,
  setOwnerCustomizationAllowed,
} from '@/lib/services/storefront-appearance';
import type { AppearanceActionInput } from '@/components/studio/storefront-studio-editor';

export async function adminSaveStoreAppearanceDraftAction(storeId: string, input: AppearanceActionInput) {
  const admin = await requireAdmin();
  return saveStoreAppearanceDraft(storeId, input, admin.userId, { isAdmin: true });
}

export async function adminPublishStoreAppearanceAction(storeId: string, input: AppearanceActionInput) {
  const admin = await requireAdmin();
  return publishStoreAppearance(storeId, input, admin.userId, admin.email ?? null, { isAdmin: true });
}

export async function adminDiscardStoreAppearanceDraftAction(storeId: string) {
  const admin = await requireAdmin();
  return discardStoreAppearanceDraft(storeId, admin.userId);
}

export async function adminRestoreStoreAppearanceVersionAction(storeId: string, historyId: string) {
  const admin = await requireAdmin();
  return restoreStoreAppearanceVersion(storeId, historyId, admin.userId, admin.email ?? null, { isAdmin: true });
}

export async function adminResetStoreAppearanceAction(storeId: string) {
  const admin = await requireAdmin();
  return resetStoreAppearanceToDefault(storeId, admin.userId, admin.email ?? null, { isAdmin: true });
}

export async function adminToggleOwnerCustomizationAction(storeId: string, allowed: boolean) {
  const admin = await requireAdmin();
  return setOwnerCustomizationAllowed(storeId, allowed, admin.userId);
}
