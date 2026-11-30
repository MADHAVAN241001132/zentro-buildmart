'use server';

import { requireOwnerPermission } from '@/lib/services/owner';
import {
  discardStoreAppearanceDraft,
  getStoreAppearance,
  publishStoreAppearance,
  resetStoreAppearanceToDefault,
  restoreStoreAppearanceVersion,
  saveStoreAppearanceDraft,
} from '@/lib/services/storefront-appearance';
import type { AppearanceActionInput } from '@/components/studio/storefront-studio-editor';

export async function ownerSaveAppearanceDraftAction(input: AppearanceActionInput) {
  const owner = await requireOwnerPermission('store_settings');
  const current = await getStoreAppearance(owner.storeId);
  return saveStoreAppearanceDraft(
    owner.storeId,
    { ...input, templateId: current.templateId },
    owner.userId,
    { isAdmin: false },
  );
}

export async function ownerPublishAppearanceAction(input: AppearanceActionInput) {
  const owner = await requireOwnerPermission('store_settings');
  const current = await getStoreAppearance(owner.storeId);
  return publishStoreAppearance(
    owner.storeId,
    { ...input, templateId: current.templateId },
    owner.userId,
    owner.email ?? null,
    { isAdmin: false },
  );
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
  const current = await getStoreAppearance(owner.storeId);
  if (current.templateId === 'royal_heritage') {
    return resetStoreAppearanceToDefault(owner.storeId, owner.userId, owner.email ?? null, { isAdmin: false });
  }
  return publishStoreAppearance(
    owner.storeId,
    {
      templateId: current.templateId,
      paletteId: current.paletteId,
      customColors: null,
      scope: 'guest_only',
    },
    owner.userId,
    owner.email ?? null,
    { isAdmin: false },
  );
}
