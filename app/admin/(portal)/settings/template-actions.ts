'use server';

import { requireAdmin } from '@/lib/services/admin';
import { updateGlobalTemplate } from '@/lib/services/storefront-appearance';
import type { TemplateId } from '@/lib/themes/templates';

export async function updateGlobalTemplateAction(
  templateId: TemplateId,
  updates: {
    name?: string;
    tagline?: string;
    description?: string;
    previewImage?: string;
    isActive?: boolean;
    displayOrder?: number;
    allowCustomColors?: boolean;
  },
) {
  const admin = await requireAdmin();
  return updateGlobalTemplate(templateId, updates, admin.userId);
}
