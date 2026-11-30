import 'server-only';
import { revalidatePath } from 'next/cache';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { recordAdminAudit } from '@/lib/services/audit';
import {
  DEFAULT_TEMPLATES,
  PALETTE_MAP,
  defaultStoreAppearance,
  isTemplateId,
  validateCustomColors,
  type ColorPalette,
  type FontKey,
  type StoreAppearanceConfig,
  type StoreAppearanceDraft,
  type StoreAppearanceHistoryEntry,
  type TemplateDefinition,
  type TemplateId,
  type ThemeScope,
} from '@/lib/themes/templates';

const TEMPLATE_LIBRARY_SETTINGS_KEY = 'storefront_templates_v1';

// Helper for tables introduced in migration 0067 before Supabase types are regenerated
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function untypedTable(admin: ReturnType<typeof createSupabaseAdminClient>, name: string): any {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (admin as any).from(name);
}

/**
 * Loads global template definitions. Checks `storefront_templates` first, then falls back
 * to `platform_settings` (`storefront_templates_v1`), and merges with `DEFAULT_TEMPLATES`.
 */
export async function listGlobalTemplates(): Promise<TemplateDefinition[]> {
  const admin = createSupabaseAdminClient();
  let overrides: Record<string, Partial<TemplateDefinition>> = {};

  try {
    const { data, error } = await admin
      .from('storefront_templates')
      .select('*')
      .order('display_order', { ascending: true });
    if (!error && data && data.length > 0) {
      for (const row of data as Record<string, unknown>[]) {
        const id = row.id as string;
        if (!isTemplateId(id)) continue;
        overrides[id] = {
          name: typeof row.name === 'string' && row.name.trim() ? row.name : undefined,
          tagline: typeof row.tagline === 'string' ? row.tagline : undefined,
          description: typeof row.description === 'string' ? row.description : undefined,
          previewImage: typeof row.preview_image === 'string' && row.preview_image.trim() ? row.preview_image : undefined,
          isActive: typeof row.is_active === 'boolean' ? row.is_active : undefined,
          displayOrder: typeof row.display_order === 'number' ? row.display_order : undefined,
          allowCustomColors: typeof row.allow_custom_colors === 'boolean' ? row.allow_custom_colors : undefined,
          supportedPaletteIds: Array.isArray(row.supported_palette_ids) && row.supported_palette_ids.length > 0
            ? (row.supported_palette_ids as string[])
            : undefined,
          eligiblePlans: Array.isArray(row.eligible_plans) ? (row.eligible_plans as string[]) : undefined,
          updatedAt: typeof row.updated_at === 'string' ? row.updated_at : undefined,
        };
      }
    } else {
      const { data: setting } = await admin
        .from('platform_settings')
        .select('value')
        .eq('key', TEMPLATE_LIBRARY_SETTINGS_KEY)
        .maybeSingle();
      if (setting?.value && typeof setting.value === 'object') {
        overrides = setting.value as Record<string, Partial<TemplateDefinition>>;
      }
    }
  } catch {
    // Fallback to DEFAULT_TEMPLATES if query fails
  }

  return DEFAULT_TEMPLATES.map((base) => {
    const ov = overrides[base.id];
    if (!ov) return base;
    return {
      ...base,
      name: ov.name ?? base.name,
      tagline: ov.tagline ?? base.tagline,
      description: ov.description ?? base.description,
      previewImage: ov.previewImage ?? base.previewImage,
      isDefault: base.id === 'royal_heritage',
      isActive: base.id === 'royal_heritage' ? true : (ov.isActive ?? base.isActive),
      displayOrder: ov.displayOrder ?? base.displayOrder,
      allowCustomColors: ov.allowCustomColors ?? base.allowCustomColors,
      supportedPaletteIds: ov.supportedPaletteIds ?? base.supportedPaletteIds,
      eligiblePlans: ov.eligiblePlans ?? base.eligiblePlans,
      updatedAt: ov.updatedAt ?? base.updatedAt,
    };
  }).sort((a, b) => a.displayOrder - b.displayOrder);
}

export async function updateGlobalTemplate(
  templateId: TemplateId,
  updates: {
    name?: string;
    tagline?: string;
    description?: string;
    previewImage?: string;
    isActive?: boolean;
    displayOrder?: number;
    allowCustomColors?: boolean;
    supportedPaletteIds?: string[];
    eligiblePlans?: string[];
  },
  actorId: string,
): Promise<{ ok: boolean; message: string }> {
  if (!isTemplateId(templateId)) return { ok: false, message: 'Invalid template identifier.' };
  if (templateId === 'royal_heritage' && updates.isActive === false) {
    return { ok: false, message: 'Royal Heritage is the platform default and cannot be disabled.' };
  }

  const admin = createSupabaseAdminClient();
  const now = new Date().toISOString();

  const payload = {
    name: updates.name?.trim() || undefined,
    tagline: updates.tagline?.trim(),
    description: updates.description?.trim(),
    preview_image: updates.previewImage?.trim() || undefined,
    is_active: templateId === 'royal_heritage' ? true : updates.isActive,
    display_order: updates.displayOrder,
    allow_custom_colors: updates.allowCustomColors,
    supported_palette_ids: updates.supportedPaletteIds,
    eligible_plans: updates.eligiblePlans,
    updated_at: now,
    updated_by: actorId,
  };

  // Try dedicated table first
  const { error: tableErr } = await untypedTable(admin, 'storefront_templates')
    .update(Object.fromEntries(Object.entries(payload).filter(([, v]) => v !== undefined)))
    .eq('id', templateId);

  if (tableErr) {
    // Fallback to platform_settings
    const { data: existing } = await admin
      .from('platform_settings')
      .select('value')
      .eq('key', TEMPLATE_LIBRARY_SETTINGS_KEY)
      .maybeSingle();
    const map = ((existing?.value as Record<string, unknown>) ?? {}) as Record<string, Record<string, unknown>>;
    map[templateId] = {
      ...(map[templateId] ?? {}),
      ...(updates.name ? { name: updates.name.trim() } : {}),
      ...(updates.tagline !== undefined ? { tagline: updates.tagline.trim() } : {}),
      ...(updates.description !== undefined ? { description: updates.description.trim() } : {}),
      ...(updates.previewImage ? { previewImage: updates.previewImage.trim() } : {}),
      ...(updates.isActive !== undefined ? { isActive: templateId === 'royal_heritage' ? true : updates.isActive } : {}),
      ...(updates.displayOrder !== undefined ? { displayOrder: updates.displayOrder } : {}),
      ...(updates.allowCustomColors !== undefined ? { allowCustomColors: updates.allowCustomColors } : {}),
      ...(updates.supportedPaletteIds !== undefined ? { supportedPaletteIds: updates.supportedPaletteIds } : {}),
      ...(updates.eligiblePlans !== undefined ? { eligiblePlans: updates.eligiblePlans } : {}),
      updatedAt: now,
    };
    const { error: psErr } = await admin
      .from('platform_settings')
      .upsert({ key: TEMPLATE_LIBRARY_SETTINGS_KEY, value: map, updated_at: now }, { onConflict: 'key' });
    if (psErr) return { ok: false, message: 'Could not save template changes.' };
  }

  try {
    await recordAdminAudit({
      actorId,
      action: 'storefront_template.updated',
      entityType: 'storefront_template',
      entityId: templateId,
      after: updates as Record<string, unknown>,
    });
  } catch {
    // Non-blocking audit
  }
  revalidatePath('/admin/settings');
  return { ok: true, message: 'Template configuration updated.' };
}

function normalizeConfig(storeId: string, raw: Record<string, unknown> | null | undefined): StoreAppearanceConfig {
  if (!raw) return defaultStoreAppearance(storeId);
  const templateId = isTemplateId(raw.template_id ?? raw.templateId) ? ((raw.template_id ?? raw.templateId) as TemplateId) : 'royal_heritage';
  const paletteId = typeof (raw.palette_id ?? raw.paletteId) === 'string' ? ((raw.palette_id ?? raw.paletteId) as string) : templateId;
  const scope = (raw.scope === 'guest_and_dashboards' ? 'guest_and_dashboards' : 'guest_only') as ThemeScope;
  const ownerCustomizationAllowed =
    typeof (raw.owner_customization_allowed ?? raw.ownerCustomizationAllowed) === 'boolean'
      ? Boolean(raw.owner_customization_allowed ?? raw.ownerCustomizationAllowed)
      : true;
  const status = raw.status === 'published' || raw.status === 'draft' ? raw.status : 'default';

  return {
    storeId,
    templateId,
    paletteId,
    customColors: ((raw.custom_colors ?? raw.customColors) as Partial<ColorPalette> | null) ?? null,
    headingFontKey: ((raw.heading_font_key ?? raw.headingFontKey) as FontKey | undefined) ?? undefined,
    bodyFontKey: ((raw.body_font_key ?? raw.bodyFontKey) as FontKey | undefined) ?? undefined,
    scope,
    ownerCustomizationAllowed,
    status,
    publishedAt: ((raw.published_at ?? raw.publishedAt) as string | null) ?? null,
    updatedAt: ((raw.updated_at ?? raw.updatedAt) as string | null) ?? null,
    updatedBy: ((raw.updated_by ?? raw.updatedBy) as string | null) ?? null,
    version: Number(raw.version ?? 1),
    draft: (raw.draft as StoreAppearanceDraft | null) ?? null,
  };
}

/**
 * Loads a single store's appearance configuration.
 * Checks `store_appearance_configs` first, then falls back to `store_settings.opening_hours.__appearance`.
 */
export async function getStoreAppearance(storeId: string): Promise<StoreAppearanceConfig> {
  if (!/^[0-9a-f-]{36}$/i.test(storeId)) return defaultStoreAppearance(storeId);
  const admin = createSupabaseAdminClient();

  try {
    const { data, error } = await admin
      .from('store_appearance_configs')
      .select('*')
      .eq('store_id', storeId)
      .maybeSingle();
    if (!error && data) {
      return normalizeConfig(storeId, data as Record<string, unknown>);
    }

    const { data: settings } = await admin
      .from('store_settings')
      .select('opening_hours')
      .eq('store_id', storeId)
      .maybeSingle();
    const oh = (settings?.opening_hours as Record<string, unknown> | null) ?? null;
    if (oh?.__appearance && typeof oh.__appearance === 'object') {
      return normalizeConfig(storeId, oh.__appearance as Record<string, unknown>);
    }
  } catch {
    // Fail safe to Royal Heritage default
  }
  return defaultStoreAppearance(storeId);
}

async function writeStoreAppearanceRecord(
  storeId: string,
  config: StoreAppearanceConfig,
  historyEntry?: StoreAppearanceHistoryEntry,
): Promise<{ ok: boolean; message?: string }> {
  const admin = createSupabaseAdminClient();

  const rowPayload = {
    store_id: storeId,
    template_id: config.templateId,
    palette_id: config.paletteId,
    custom_colors: config.customColors,
    heading_font_key: config.headingFontKey ?? null,
    body_font_key: config.bodyFontKey ?? null,
    scope: config.scope,
    owner_customization_allowed: config.ownerCustomizationAllowed,
    status: config.status,
    draft: config.draft,
    published_at: config.publishedAt,
    updated_at: config.updatedAt,
    updated_by: config.updatedBy,
    version: config.version,
  };

  const { error: tableErr } = await untypedTable(admin, 'store_appearance_configs')
    .upsert(rowPayload, { onConflict: 'store_id' });

  if (!tableErr) {
    if (historyEntry) {
      await untypedTable(admin, 'store_appearance_history').insert({
        id: historyEntry.id,
        store_id: storeId,
        previous_template_id: historyEntry.previousTemplateId,
        new_template_id: historyEntry.newTemplateId,
        previous_palette_id: historyEntry.previousPaletteId,
        new_palette_id: historyEntry.newPaletteId,
        previous_scope: historyEntry.previousScope,
        new_scope: historyEntry.newScope,
        changed_by: historyEntry.changedBy,
        changed_by_email: historyEntry.changedByEmail,
        changed_at: historyEntry.changedAt,
        snapshot: historyEntry.snapshot,
      });
    }
    return { ok: true };
  }

  // Fallback to store_settings.opening_hours JSONB
  const { data: settings } = await admin
    .from('store_settings')
    .select('opening_hours')
    .eq('store_id', storeId)
    .maybeSingle();
  const oh = { ...((settings?.opening_hours as Record<string, unknown> | null) ?? {}) };
  oh.__appearance = config;
  if (historyEntry) {
    const prevHistory = Array.isArray(oh.__appearance_history) ? (oh.__appearance_history as StoreAppearanceHistoryEntry[]) : [];
    oh.__appearance_history = [historyEntry, ...prevHistory].slice(0, 20);
  }
  const { error: fallbackErr } = await admin
    .from('store_settings')
    .update({ opening_hours: oh })
    .eq('store_id', storeId);
  if (fallbackErr) return { ok: false, message: 'Failed to persist store appearance.' };
  return { ok: true };
}

export async function getStoreAppearanceHistory(storeId: string): Promise<StoreAppearanceHistoryEntry[]> {
  if (!/^[0-9a-f-]{36}$/i.test(storeId)) return [];
  const admin = createSupabaseAdminClient();
  try {
    const { data, error } = await admin
      .from('store_appearance_history')
      .select('*')
      .eq('store_id', storeId)
      .order('changed_at', { ascending: false })
      .limit(20);
    if (!error && data) {
      return (data as Record<string, unknown>[]).map((r) => ({
        id: r.id as string,
        storeId: r.store_id as string,
        previousTemplateId: r.previous_template_id as TemplateId,
        newTemplateId: r.new_template_id as TemplateId,
        previousPaletteId: r.previous_palette_id as string,
        newPaletteId: r.new_palette_id as string,
        previousScope: r.previous_scope as ThemeScope,
        newScope: r.new_scope as ThemeScope,
        changedBy: (r.changed_by as string | null) ?? null,
        changedByEmail: (r.changed_by_email as string | null) ?? null,
        changedAt: r.changed_at as string,
        snapshot: (r.snapshot as StoreAppearanceDraft) ?? ({} as StoreAppearanceDraft),
      }));
    }

    const { data: settings } = await admin
      .from('store_settings')
      .select('opening_hours')
      .eq('store_id', storeId)
      .maybeSingle();
    const oh = (settings?.opening_hours as Record<string, unknown> | null) ?? null;
    if (Array.isArray(oh?.__appearance_history)) {
      return oh.__appearance_history as StoreAppearanceHistoryEntry[];
    }
  } catch {
    // empty
  }
  return [];
}

async function revalidateStorePaths(storeId: string) {
  const admin = createSupabaseAdminClient();
  const { data: store } = await admin.from('stores').select('slug').eq('id', storeId).maybeSingle();
  if (store?.slug) {
    revalidatePath(`/store/${store.slug}`, 'layout');
  }
  revalidatePath('/owner', 'layout');
  revalidatePath(`/admin/stores/${storeId}`);
}

export async function saveStoreAppearanceDraft(
  storeId: string,
  input: {
    templateId: TemplateId;
    paletteId: string;
    customColors?: Partial<ColorPalette> | null;
    headingFontKey?: FontKey;
    bodyFontKey?: FontKey;
    scope: ThemeScope;
  },
  actorId: string,
  options?: { isAdmin?: boolean },
): Promise<{ ok: boolean; message: string }> {
  const current = await getStoreAppearance(storeId);
  if (options?.isAdmin !== true) {
    return { ok: false, message: 'Storefront template and theme modifications are restricted to Super Admin.' };
  }
  if (!isTemplateId(input.templateId)) {
    return { ok: false, message: 'Selected template is not valid.' };
  }

  const basePalette = (PALETTE_MAP[input.paletteId] ?? PALETTE_MAP[input.templateId] ?? PALETTE_MAP.royal_heritage)!;
  const validation = validateCustomColors(input.customColors, basePalette);
  if (!validation.valid) {
    return { ok: false, message: validation.errors[0] ?? 'Invalid custom colors.' };
  }

  const now = new Date().toISOString();
  const next: StoreAppearanceConfig = {
    ...current,
    updatedAt: now,
    updatedBy: actorId,
    draft: {
      templateId: input.templateId,
      paletteId: basePalette.id,
      customColors: validation.sanitized,
      headingFontKey: input.headingFontKey,
      bodyFontKey: input.bodyFontKey,
      scope: input.scope,
      savedAt: now,
      savedBy: actorId,
    },
  };

  const res = await writeStoreAppearanceRecord(storeId, next);
  if (!res.ok) return { ok: false, message: res.message ?? 'Could not save draft.' };
  await revalidateStorePaths(storeId);
  return { ok: true, message: 'Appearance draft saved.' };
}

export async function publishStoreAppearance(
  storeId: string,
  input: {
    templateId: TemplateId;
    paletteId: string;
    customColors?: Partial<ColorPalette> | null;
    headingFontKey?: FontKey;
    bodyFontKey?: FontKey;
    scope: ThemeScope;
  },
  actorId: string,
  actorEmail: string | null,
  options?: { isAdmin?: boolean },
): Promise<{ ok: boolean; message: string }> {
  const current = await getStoreAppearance(storeId);
  if (options?.isAdmin !== true) {
    return { ok: false, message: 'Storefront template and theme modifications are restricted to Super Admin.' };
  }
  if (!isTemplateId(input.templateId)) {
    return { ok: false, message: 'Selected template is not valid.' };
  }

  const templates = await listGlobalTemplates();
  const tpl = templates.find((t) => t.id === input.templateId);
  if (!tpl || (!tpl.isActive && !options?.isAdmin)) {
    return { ok: false, message: 'Selected template is currently unavailable.' };
  }

  const basePalette = PALETTE_MAP[input.paletteId] ?? tpl.defaultPalette;
  const validation = validateCustomColors(input.customColors, basePalette);
  if (!validation.valid) {
    return { ok: false, message: validation.errors[0] ?? 'Custom colors failed contrast validation.' };
  }

  const now = new Date().toISOString();
  const historyEntry: StoreAppearanceHistoryEntry = {
    id: crypto.randomUUID(),
    storeId,
    previousTemplateId: current.templateId,
    newTemplateId: input.templateId,
    previousPaletteId: current.paletteId,
    newPaletteId: basePalette.id,
    previousScope: current.scope,
    newScope: input.scope,
    changedBy: actorId,
    changedByEmail: actorEmail,
    changedAt: now,
    snapshot: {
      templateId: current.templateId,
      paletteId: current.paletteId,
      customColors: current.customColors,
      headingFontKey: current.headingFontKey,
      bodyFontKey: current.bodyFontKey,
      scope: current.scope,
      savedAt: now,
      savedBy: actorId,
    },
  };

  const next: StoreAppearanceConfig = {
    ...current,
    templateId: input.templateId,
    paletteId: basePalette.id,
    customColors: validation.sanitized,
    headingFontKey: input.headingFontKey,
    bodyFontKey: input.bodyFontKey,
    scope: input.scope,
    status: 'published',
    publishedAt: now,
    updatedAt: now,
    updatedBy: actorId,
    version: current.version + 1,
    draft: null,
  };

  const res = await writeStoreAppearanceRecord(storeId, next, historyEntry);
  if (!res.ok) return { ok: false, message: res.message ?? 'Could not publish appearance.' };

  if (options?.isAdmin) {
    try {
      await recordAdminAudit({
        actorId,
        storeId,
        action: 'store_appearance.published',
        entityType: 'store',
        entityId: storeId,
        after: {
          templateId: input.templateId,
          paletteId: basePalette.id,
          scope: input.scope,
        },
      });
    } catch {
      // Non-blocking audit
    }
  }

  await revalidateStorePaths(storeId);
  return { ok: true, message: `${tpl.name} published successfully.` };
}

export async function discardStoreAppearanceDraft(
  storeId: string,
  actorId: string,
  options?: { isAdmin?: boolean },
): Promise<{ ok: boolean; message: string }> {
  if (options?.isAdmin !== true) {
    return { ok: false, message: 'Storefront template and theme modifications are restricted to Super Admin.' };
  }
  const current = await getStoreAppearance(storeId);
  const next: StoreAppearanceConfig = {
    ...current,
    draft: null,
    updatedAt: new Date().toISOString(),
    updatedBy: actorId,
  };
  const res = await writeStoreAppearanceRecord(storeId, next);
  if (!res.ok) return { ok: false, message: res.message ?? 'Could not discard draft.' };
  await revalidateStorePaths(storeId);
  return { ok: true, message: 'Draft changes discarded.' };
}

export async function restoreStoreAppearanceVersion(
  storeId: string,
  historyId: string,
  actorId: string,
  actorEmail: string | null,
  options?: { isAdmin?: boolean },
): Promise<{ ok: boolean; message: string }> {
  if (options?.isAdmin !== true) {
    return { ok: false, message: 'Storefront template and theme modifications are restricted to Super Admin.' };
  }
  const history = await getStoreAppearanceHistory(storeId);
  const entry = history.find((h) => h.id === historyId);
  if (!entry || !entry.snapshot) {
    return { ok: false, message: 'History version not found.' };
  }
  return publishStoreAppearance(
    storeId,
    {
      templateId: entry.snapshot.templateId,
      paletteId: entry.snapshot.paletteId,
      customColors: entry.snapshot.customColors,
      headingFontKey: entry.snapshot.headingFontKey,
      bodyFontKey: entry.snapshot.bodyFontKey,
      scope: entry.snapshot.scope,
    },
    actorId,
    actorEmail,
    options,
  );
}

export async function resetStoreAppearanceToDefault(
  storeId: string,
  actorId: string,
  actorEmail: string | null,
  options?: { isAdmin?: boolean },
): Promise<{ ok: boolean; message: string }> {
  return publishStoreAppearance(
    storeId,
    {
      templateId: 'royal_heritage',
      paletteId: 'royal_heritage',
      customColors: null,
      headingFontKey: 'playfair',
      bodyFontKey: 'inter',
      scope: 'guest_only',
    },
    actorId,
    actorEmail,
    options,
  );
}

export async function setOwnerCustomizationAllowed(
  storeId: string,
  allowed: boolean,
  actorId: string,
): Promise<{ ok: boolean; message: string }> {
  const current = await getStoreAppearance(storeId);
  const next: StoreAppearanceConfig = {
    ...current,
    ownerCustomizationAllowed: allowed,
    updatedAt: new Date().toISOString(),
    updatedBy: actorId,
  };
  const res = await writeStoreAppearanceRecord(storeId, next);
  if (!res.ok) return { ok: false, message: res.message ?? 'Could not update permission.' };
  try {
    await recordAdminAudit({
      actorId,
      storeId,
      action: 'store_appearance.owner_permission',
      entityType: 'store',
      entityId: storeId,
      after: { allowed },
    });
  } catch {
    // Non-blocking audit
  }
  await revalidateStorePaths(storeId);
  return { ok: true, message: allowed ? 'Owner appearance customization enabled.' : 'Owner appearance customization locked.' };
}

export async function countStoresPerTemplate(): Promise<Record<TemplateId, number>> {
  const counts: Record<TemplateId, number> = {
    royal_heritage: 0,
    arctic_luxe: 0,
    amethyst_royale: 0,
    coastal_atelier: 0,
    urban_edge: 0,
    forest_signature: 0,
    obsidian_prestige: 0,
    terracotta_studio: 0,
  };
  const admin = createSupabaseAdminClient();
  const { data: stores } = await admin.from('stores').select('id');
  const totalStores = (stores ?? []).length;

  try {
    const { data, error } = await admin.from('store_appearance_configs').select('template_id');
    if (!error && data && data.length > 0) {
      let configured = 0;
      for (const row of data as { template_id: string }[]) {
        if (isTemplateId(row.template_id)) {
          counts[row.template_id] += 1;
          configured += 1;
        }
      }
      counts.royal_heritage += Math.max(0, totalStores - configured);
      return counts;
    }
  } catch {
    // fallback below
  }

  const { data: settingsRows } = await admin.from('store_settings').select('store_id, opening_hours');
  const seen = new Set<string>();
  for (const row of (settingsRows ?? []) as { store_id: string; opening_hours: Record<string, unknown> | null }[]) {
    const app = row.opening_hours?.__appearance as { templateId?: string } | undefined;
    if (app?.templateId && isTemplateId(app.templateId)) {
      counts[app.templateId] += 1;
      seen.add(row.store_id);
    }
  }
  counts.royal_heritage += Math.max(0, totalStores - seen.size);
  return counts;
}
