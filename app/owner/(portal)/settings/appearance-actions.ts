'use server';

import { requireOwnerPermission } from '@/lib/services/owner';
import {
  discardStoreAppearanceDraft,
  publishStoreAppearance,
  resetStoreAppearanceToDefault,
  restoreStoreAppearanceVersion,
  saveStoreAppearanceDraft,
} from '@/lib/services/storefront-appearance';
import type { AppearanceActionInput } from '@/components/studio/storefront-studio-editor';

export async function ownerSaveAppearanceDraftAction(input: AppearanceActionInput) {
  const owner = await requireOwnerPermission('store_settings');
  return saveStoreAppearanceDraft(owner.storeId, input, owner.userId, { isAdmin: false });
}

export async function ownerPublishAppearanceAction(input: AppearanceActionInput) {
  const owner = await requireOwnerPermission('store_settings');
  return publishStoreAppearance(owner.storeId, input, owner.userId, owner.email ?? null, { isAdmin: false });
}

export async function ownerDiscardAppearanceDraftAction() {
  const owner = await requireOwnerPermission('store_settings');
  return discardStoreAppearanceDraft(owner.storeId, owner.userId);
}

export async function ownerRestoreAppearanceVersionAction(historyId: string) {
  const owner = await requireOwnerPermission('store_settings');
  return restoreStoreAppearanceVersion(owner.storeId, historyId, owner.userId, owner.email ?? null, { isAdmin: false });
}

export async function ownerResetAppearanceAction() {
  const owner = await requireOwnerPermission('store_settings');
  return resetStoreAppearanceToDefault(owner.storeId, owner.userId, owner.email ?? null, { isAdmin: false });
}
