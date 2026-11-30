'use client';

import { useState, useTransition } from 'react';
import {
  Check,
  Eye,
  History,
  Lock,
  Palette,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Trash2,
  Unlock,
} from 'lucide-react';
import { StorefrontPreviewModal, type PreviewDevice, type PreviewSurface } from '@/components/studio/storefront-preview-modal';
import {
  PALETTE_MAP,
  resolveThemeTokens,
  validateCustomColors,
  type ColorPalette,
  type FontKey,
  type StoreAppearanceConfig,
  type StoreAppearanceHistoryEntry,
  type TemplateDefinition,
  type TemplateId,
  type ThemeScope,
} from '@/lib/themes/templates';

export interface AppearanceActionInput {
  templateId: TemplateId;
  paletteId: string;
  customColors: Partial<ColorPalette> | null;
  headingFontKey?: FontKey;
  bodyFontKey?: FontKey;
  scope: ThemeScope;
}

export function StorefrontStudioEditor({
  mode,
  storeId,
  storeSlug,
  storeName,
  storeLogoUrl,
  initialAppearance,
  templates,
  history,
  onSaveDraft,
  onPublish,
  onDiscard,
  onRestoreVersion,
  onResetDefault,
  onToggleOwnerAllowed,
}: {
  mode: 'admin' | 'owner';
  storeId: string;
  storeSlug: string;
  storeName: string;
  storeLogoUrl: string | null;
  initialAppearance: StoreAppearanceConfig;
  templates: TemplateDefinition[];
  history: StoreAppearanceHistoryEntry[];
  onSaveDraft: (input: AppearanceActionInput) => Promise<{ ok: boolean; message: string }>;
  onPublish: (input: AppearanceActionInput) => Promise<{ ok: boolean; message: string }>;
  onDiscard: () => Promise<{ ok: boolean; message: string }>;
  onRestoreVersion: (historyId: string) => Promise<{ ok: boolean; message: string }>;
  onResetDefault: () => Promise<{ ok: boolean; message: string }>;
  onToggleOwnerAllowed?: (allowed: boolean) => Promise<{ ok: boolean; message: string }>;
}) {
  const initial = initialAppearance.draft ?? initialAppearance;
  const [templateId, setTemplateId] = useState<TemplateId>(initial.templateId);
  const [paletteId, setPaletteId] = useState<string>(initial.paletteId);
  const [customColors, setCustomColors] = useState<Partial<ColorPalette> | null>(initial.customColors);
  const [scope, setScope] = useState<ThemeScope>(initial.scope);
  const [ownerAllowed, setOwnerAllowed] = useState<boolean>(initialAppearance.ownerCustomizationAllowed);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewSurface, setPreviewSurface] = useState<PreviewSurface>('guest');
  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>('desktop');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const lockedForOwner = mode === 'owner';
  const activeTemplate = templates.find((t) => t.id === templateId) ?? templates[0]!;
  const resolved = resolveThemeTokens({ templateId, paletteId, customColors }, templates);
  const contrastCheck = validateCustomColors(customColors, PALETTE_MAP[paletteId] ?? activeTemplate.defaultPalette);

  const currentPayload = (): AppearanceActionInput => ({
    templateId,
    paletteId,
    customColors,
    headingFontKey: activeTemplate.headingFontKey,
    bodyFontKey: activeTemplate.bodyFontKey,
    scope,
  });

  const handleSelectTemplate = (tpl: TemplateDefinition) => {
    if (lockedForOwner) return;
    setTemplateId(tpl.id);
    setPaletteId(tpl.defaultPalette.id);
    setCustomColors(null);
    setFeedback(null);
  };

  const handleColorChange = (key: keyof ColorPalette, value: string) => {
    if (lockedForOwner) return;
    setCustomColors((prev) => ({ ...(prev ?? {}), [key]: value.toUpperCase() }));
  };

  const runAction = (fn: () => Promise<{ ok: boolean; message: string }>) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await fn();
      setFeedback(res);
    });
  };

  const publishedTemplate = templates.find((t) => t.id === initialAppearance.templateId) ?? templates[0]!;
  const publishedPalette = PALETTE_MAP[initialAppearance.paletteId] ?? publishedTemplate.defaultPalette;

  return (
    <div className="grid min-w-0 gap-6">
      {lockedForOwner ? (
        <div className="flex min-w-0 items-start gap-3 rounded-card border border-warning/40 bg-warning/10 p-4 text-sm text-ink">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
          <div className="min-w-0">
            <p className="font-semibold text-ink">Storefront template and theme are managed by ZENTRO Administration</p>
            <p className="text-xs text-ink-muted">
              Only Super Admin can change your assigned template or color theme. You can preview your assigned storefront below.
            </p>
          </div>
        </div>
      ) : null}

      {feedback ? (
        <div
          role="status"
          className={`rounded-control border px-4 py-3 text-sm font-medium ${
            feedback.ok ? 'border-success/40 bg-success/10 text-success' : 'border-danger/40 bg-danger/10 text-danger'
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      {/* Current Appearance Summary */}
      <section className="grid gap-4 rounded-card border border-line bg-card p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {storeLogoUrl ? (
              <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-control border border-line bg-white p-1">
                <img src={storeLogoUrl} alt={storeName} className="h-full w-full object-contain" />
              </div>
            ) : null}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gold">Current Published Appearance</p>
              <h3 className="font-display text-xl text-burgundy">{storeName}</h3>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full border border-line bg-cream px-3 py-1 font-semibold text-ink">
              Status: {initialAppearance.status.toUpperCase()}
            </span>
            {initialAppearance.draft ? (
              <span className="rounded-full bg-warning/15 px-3 py-1 font-semibold text-warning">Unsaved / Saved Draft</span>
            ) : null}
            {mode === 'admin' && onToggleOwnerAllowed ? (
              <button
                type="button"
                disabled={isPending}
                onClick={() => {
                  const next = !ownerAllowed;
                  setOwnerAllowed(next);
                  runAction(() => onToggleOwnerAllowed(next));
                }}
                className="inline-flex items-center gap-1.5 rounded-control border border-line bg-cream px-3 py-1.5 font-semibold text-ink hover:border-burgundy"
              >
                {ownerAllowed ? <Unlock className="h-3.5 w-3.5 text-success" /> : <Lock className="h-3.5 w-3.5 text-warning" />}
                <span>{ownerAllowed ? 'Owner Customization: Allowed' : 'Owner Customization: Locked'}</span>
              </button>
            ) : null}
          </div>
        </div>

        <dl className="grid gap-3 border-t border-line pt-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-ink-muted">Active Template</dt>
            <dd className="mt-0.5 font-semibold text-ink">{publishedTemplate.name}</dd>
          </div>
          <div>
            <dt className="text-ink-muted">Color Theme</dt>
            <dd className="mt-0.5 font-semibold text-ink">{publishedPalette.name}</dd>
          </div>
          <div>
            <dt className="text-ink-muted">Owner &amp; Staff Dashboard Theme</dt>
            <dd className="mt-0.5 font-semibold text-ink">
              {initialAppearance.scope === 'guest_and_dashboards' ? `${publishedPalette.name} (Enabled)` : 'Royal Heritage Burgundy (Default)'}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Last Published</dt>
            <dd className="mt-0.5 font-semibold text-ink">
              {initialAppearance.publishedAt ? new Date(initialAppearance.publishedAt).toLocaleString('en-IN') : 'Default (Never modified)'}
            </dd>
          </div>
        </dl>
      </section>

      {/* Template Gallery (Admin) or Read-Only Current Template (Owner) */}
      {mode === 'owner' ? (
        <section className="grid gap-4 rounded-card border border-line bg-card p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-xl text-burgundy">1. Current Storefront Template</h3>
              <p className="text-xs text-ink-muted">
                Your storefront template is managed by the platform administrator. Contact the administrator to request a template change.
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
              Assigned &amp; Active
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-[240px_1fr] sm:items-center">
            <div className="overflow-hidden rounded-card border border-line bg-cream aspect-[16/10]">
              <img src={activeTemplate.previewImage} alt={activeTemplate.name} className="h-full w-full object-cover object-top" />
            </div>
            <div className="grid gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="font-display text-lg font-semibold text-ink">{activeTemplate.name}</h4>
                <span className="rounded-full border border-line bg-cream px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                  {resolved.palette.name}
                </span>
              </div>
              <p className="text-xs text-ink-muted">{activeTemplate.description}</p>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {[resolved.palette.primary, resolved.palette.accent, resolved.palette.background, resolved.palette.card].map((hex, idx) => (
                  <span key={idx} title={hex} className="h-4 w-4 rounded-full border border-line" style={{ backgroundColor: hex }} />
                ))}
                <span className="ml-2 text-[11px] text-ink-muted">
                  {activeTemplate.headingFont} / {activeTemplate.bodyFont}
                </span>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewSurface('guest');
                    setPreviewDevice('desktop');
                    setPreviewOpen(true);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-control border border-burgundy/40 bg-cream px-3.5 text-xs font-semibold text-burgundy hover:bg-burgundy hover:text-cream"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Preview Assigned Template</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-xl text-burgundy">1. Select Storefront Template</h3>
              <p className="text-xs text-ink-muted">Choose from eight professionally crafted, responsive construction-retail templates.</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {templates.map((tpl) => {
            const selected = tpl.id === templateId;
            const disabled = false;
            return (
              <div
                key={tpl.id}
                className={`flex flex-col overflow-hidden rounded-card border bg-card transition ${
                  selected ? 'border-burgundy ring-2 ring-gold/50 shadow-hover' : 'border-line shadow-xs hover:shadow-rest'
                } ${disabled ? 'opacity-60' : ''}`}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-cream">
                  <img src={tpl.previewImage} alt={tpl.name} className="h-full w-full object-cover object-top" />
                  <div className="absolute left-2 top-2 flex flex-wrap gap-1">
                    {tpl.isDefault ? (
                      <span className="rounded-full bg-burgundy px-2 py-0.5 text-[10px] font-bold text-cream shadow-xs">Default</span>
                    ) : null}
                    {tpl.id === initialAppearance.templateId ? (
                      <span className="rounded-full bg-success px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">Live</span>
                    ) : null}
                    {!tpl.isActive ? (
                      <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold text-white">Inactive</span>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-2 p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-display text-base font-semibold text-ink">{tpl.name}</h4>
                      <p className="text-[11px] font-medium text-ink-muted">{tpl.tagline}</p>
                    </div>
                    {selected ? <Check className="h-4 w-4 shrink-0 text-burgundy" /> : null}
                  </div>
                  <p className="line-clamp-2 text-xs text-ink-muted">{tpl.description}</p>
                  <div className="mt-1 flex items-center gap-1.5">
                    {[tpl.defaultPalette.primary, tpl.defaultPalette.accent, tpl.defaultPalette.background, tpl.defaultPalette.card].map(
                      (hex, idx) => (
                        <span key={idx} title={hex} className="h-4 w-4 rounded-full border border-line" style={{ backgroundColor: hex }} />
                      ),
                    )}
                    <span className="ml-auto text-[10px] text-ink-muted">
                      {tpl.headingFont} / {tpl.bodyFont}
                    </span>
                  </div>

                  <div className="mt-auto grid grid-cols-2 gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTemplateId(tpl.id);
                        setPaletteId(tpl.defaultPalette.id);
                        setCustomColors(null);
                        setPreviewSurface('guest');
                        setPreviewDevice('desktop');
                        setPreviewOpen(true);
                      }}
                      className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-control border border-line bg-cream px-2.5 text-xs font-semibold text-ink hover:border-burgundy"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Preview</span>
                    </button>
                    <button
                      type="button"
                      disabled={lockedForOwner || disabled}
                      onClick={() => handleSelectTemplate(tpl)}
                      className={`inline-flex min-h-[36px] items-center justify-center rounded-control px-2.5 text-xs font-semibold transition ${
                        selected
                          ? 'bg-burgundy text-cream'
                          : 'border border-burgundy/40 bg-card text-burgundy hover:bg-burgundy hover:text-cream'
                      } disabled:opacity-50`}
                    >
                      {selected ? 'Selected' : 'Select'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          </div>
        </section>
      )}

      {/* Color Theme, Scope, Action Bar & History (Admin only) */}
      {mode === 'admin' ? (
        <>
          {/* Color Theme & Custom Colors */}
          <section className="grid min-w-0 gap-4 rounded-card border border-line bg-card p-4 shadow-xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-burgundy" />
            <div>
              <h3 className="font-display text-lg text-burgundy">2. Color Palette &amp; Brand Accents</h3>
              <p className="text-xs text-ink-muted">Use the template&apos;s approved palette or customize brand colors with WCAG contrast protection.</p>
            </div>
          </div>
          <button
            type="button"
            disabled={lockedForOwner}
            onClick={() => {
              setPaletteId(activeTemplate.defaultPalette.id);
              setCustomColors(null);
            }}
            className="inline-flex items-center gap-1 rounded-control border border-line bg-cream px-3 py-1.5 text-xs font-semibold text-ink hover:border-burgundy disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restore Default Colors</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {activeTemplate.supportedPaletteIds.map((pid) => {
            const p = PALETTE_MAP[pid];
            if (!p) return null;
            const active = paletteId === pid && !customColors;
            return (
              <button
                key={pid}
                type="button"
                disabled={lockedForOwner}
                onClick={() => {
                  setPaletteId(pid);
                  setCustomColors(null);
                }}
                className={`flex items-center gap-2 rounded-control border px-3 py-2 text-xs font-semibold transition ${
                  active ? 'border-burgundy bg-burgundy/10 text-burgundy' : 'border-line bg-cream/60 text-ink hover:border-burgundy/40'
                }`}
              >
                <span className="h-3.5 w-3.5 rounded-full border border-line" style={{ backgroundColor: p.primary }} />
                <span className="h-3.5 w-3.5 rounded-full border border-line" style={{ backgroundColor: p.accent }} />
                <span>{p.name}</span>
              </button>
            );
          })}
        </div>

        {activeTemplate.allowCustomColors ? (
          <div className="grid gap-3 border-t border-line pt-4 sm:grid-cols-3 lg:grid-cols-6">
            {(
              [
                ['primary', 'Primary'],
                ['secondary', 'Secondary'],
                ['accent', 'Accent'],
                ['background', 'Background'],
                ['card', 'Card BG'],
                ['text', 'Text'],
              ] as [keyof ColorPalette, string][]
            ).map(([key, label]) => {
              const currentHex = (customColors?.[key] as string | undefined) ?? (resolved.palette[key] as string);
              return (
                <label key={key} className="grid gap-1 text-xs">
                  <span className="font-medium text-ink-muted">{label}</span>
                  <div className="flex items-center gap-2 rounded-control border border-line bg-cream px-2 py-1.5">
                    <input
                      type="color"
                      disabled={lockedForOwner}
                      value={currentHex}
                      onChange={(e) => handleColorChange(key, e.target.value)}
                      className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <span className="font-mono text-[11px] text-ink">{currentHex}</span>
                  </div>
                </label>
              );
            })}
          </div>
        ) : null}

        {!contrastCheck.valid ? (
          <p className="rounded-control bg-danger/10 px-3 py-2 text-xs font-medium text-danger">{contrastCheck.errors.join(' ')}</p>
        ) : null}
      </section>

      {/* Theme Application Scope */}
      <section className="grid gap-3 rounded-card border border-line bg-card p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-burgundy" />
          <h3 className="font-display text-lg text-burgundy">3. Apply Selected Theme To</h3>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <label
            className={`flex cursor-pointer items-start gap-3 rounded-card border p-4 transition ${
              scope === 'guest_only' ? 'border-burgundy bg-burgundy/5' : 'border-line bg-cream/40'
            }`}
          >
            <input
              type="radio"
              name={`theme-scope-${storeId}`}
              disabled={lockedForOwner}
              checked={scope === 'guest_only'}
              onChange={() => setScope('guest_only')}
              className="mt-1"
            />
            <div className="text-xs">
              <p className="text-sm font-semibold text-ink">Guest Storefront Only (Default)</p>
              <p className="mt-1 text-ink-muted">
                Applies the selected template and color theme to your Guest Storefront. Store Owner and Staff dashboards remain in Royal Heritage Burgundy.
              </p>
            </div>
          </label>
          <label
            className={`flex cursor-pointer items-start gap-3 rounded-card border p-4 transition ${
              scope === 'guest_and_dashboards' ? 'border-burgundy bg-burgundy/5' : 'border-line bg-cream/40'
            }`}
          >
            <input
              type="radio"
              name={`theme-scope-${storeId}`}
              disabled={lockedForOwner}
              checked={scope === 'guest_and_dashboards'}
              onChange={() => setScope('guest_and_dashboards')}
              className="mt-1"
            />
            <div className="text-xs">
              <p className="text-sm font-semibold text-ink">Guest Storefront + Owner &amp; Staff Dashboards</p>
              <p className="mt-1 text-ink-muted">
                When enabled, the selected color theme will also be applied to your Store Owner dashboard and all Staff dashboards belonging to your store. Your dashboard features, permissions and business data will remain unchanged.
              </p>
            </div>
          </label>
        </div>
      </section>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-card p-4 shadow-xs">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setPreviewSurface('guest');
              setPreviewDevice('desktop');
              setPreviewOpen(true);
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-control border border-line bg-cream px-4 py-2 text-xs font-semibold text-ink hover:border-burgundy"
          >
            <Eye className="h-4 w-4" />
            <span>Live Preview (Desktop / Mobile / Dashboards)</span>
          </button>
          {initialAppearance.draft ? (
            <button
              type="button"
              disabled={isPending || lockedForOwner}
              onClick={() => runAction(() => onDiscard())}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-control border border-line bg-card px-4 py-2 text-xs font-semibold text-ink-muted hover:text-danger disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              <span>Discard Draft</span>
            </button>
          ) : null}
          <button
            type="button"
            disabled={isPending || lockedForOwner}
            onClick={() => {
              setTemplateId('royal_heritage');
              setPaletteId('royal_heritage');
              setCustomColors(null);
              setScope('guest_only');
              runAction(() => onResetDefault());
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-control border border-line bg-card px-4 py-2 text-xs font-semibold text-ink hover:border-burgundy disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset to Burgundy</span>
          </button>
        </div>

        {!lockedForOwner ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isPending || !contrastCheck.valid}
              onClick={() => runAction(() => onSaveDraft(currentPayload()))}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-control border border-burgundy bg-card px-4 py-2 text-xs font-semibold text-burgundy hover:bg-burgundy/5 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>Save Draft</span>
            </button>
            <button
              type="button"
              disabled={isPending || !contrastCheck.valid}
              onClick={() => runAction(() => onPublish(currentPayload()))}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-control bg-burgundy px-5 py-2 text-xs font-semibold text-cream shadow-xs hover:brightness-110 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>{isPending ? 'Publishing...' : 'Publish Changes'}</span>
            </button>
          </div>
        ) : null}
      </div>

      {/* Version History */}
      {history.length > 0 ? (
        <section className="grid gap-3 rounded-card border border-line bg-card p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-burgundy" />
            <h3 className="font-display text-base text-burgundy">Appearance Version History</h3>
          </div>
          <ul className="divide-y divide-line text-xs">
            {history.slice(0, 8).map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <span className="font-semibold text-ink">
                    {entry.previousTemplateId} &rarr; {entry.newTemplateId}
                  </span>
                  <span className="ml-2 text-ink-muted">
                    ({entry.newScope === 'guest_and_dashboards' ? 'Storefront + Dashboards' : 'Guest Only'})
                  </span>
                  <p className="text-[11px] text-ink-muted">
                    {new Date(entry.changedAt).toLocaleString('en-IN')}
                    {entry.changedByEmail ? ` · ${entry.changedByEmail}` : ''}
                  </p>
                </div>
                {!lockedForOwner ? (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => runAction(() => onRestoreVersion(entry.id))}
                    className="rounded-control border border-line bg-cream px-3 py-1.5 text-xs font-semibold text-burgundy hover:border-burgundy"
                  >
                    Restore Previous
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
        </>
      ) : null}

      {/* Centralized Live Preview Modal */}
      <StorefrontPreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        templateId={templateId}
        paletteId={paletteId}
        customColors={customColors}
        scope={scope}
        templates={templates}
        storeSlug={storeSlug}
        storeName={storeName}
        storeLogoUrl={storeLogoUrl}
        initialSurface={previewSurface}
        initialDevice={previewDevice}
        canEdit={!lockedForOwner && contrastCheck.valid}
        isPending={isPending}
        onSaveDraft={() => runAction(() => onSaveDraft(currentPayload()))}
        onPublish={() => runAction(() => onPublish(currentPayload()))}
        onResetDefault={() => {
          setTemplateId('royal_heritage');
          setPaletteId('royal_heritage');
          setCustomColors(null);
          setScope('guest_only');
          runAction(() => onResetDefault());
        }}
      />
    </div>
  );
}
