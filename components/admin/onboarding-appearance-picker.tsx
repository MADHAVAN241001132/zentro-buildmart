'use client';

import { useState } from 'react';
import { Check, Eye, Monitor, Palette, ShieldCheck, Smartphone, Tablet, X } from 'lucide-react';
import {
  DEFAULT_TEMPLATES,
  PALETTE_MAP,
  isTemplateId,
  resolveThemeTokens,
  type TemplateDefinition,
  type TemplateId,
  type ThemeScope,
} from '@/lib/themes/templates';

export function OnboardingAppearancePicker({
  defaultTemplateId,
  defaultPaletteId,
  defaultScope,
  storeName,
}: {
  defaultTemplateId?: string;
  defaultPaletteId?: string;
  defaultScope?: string;
  storeName: string;
}) {
  const initialTpl: TemplateId = isTemplateId(defaultTemplateId) ? defaultTemplateId : 'royal_heritage';
  const [templateId, setTemplateId] = useState<TemplateId>(initialTpl);
  const [paletteId, setPaletteId] = useState<string>(defaultPaletteId || initialTpl);
  const [scope, setScope] = useState<ThemeScope>(defaultScope === 'guest_and_dashboards' ? 'guest_and_dashboards' : 'guest_only');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewTab, setPreviewTab] = useState<'desktop' | 'tablet' | 'mobile' | 'owner' | 'staff'>('desktop');

  const activeTemplate = DEFAULT_TEMPLATES.find((t) => t.id === templateId) ?? DEFAULT_TEMPLATES[0]!;
  const resolved = resolveThemeTokens({ templateId, paletteId });
  const dashboardPalette = scope === 'guest_and_dashboards' ? resolved.palette : DEFAULT_TEMPLATES[0]!.defaultPalette;

  const handleSelect = (tpl: TemplateDefinition) => {
    setTemplateId(tpl.id);
    setPaletteId(tpl.defaultPalette.id);
  };

  return (
    <div className="sm:col-span-2 grid gap-5 border-t border-line pt-5">
      <input type="hidden" name="templateId" value={templateId} />
      <input type="hidden" name="paletteId" value={paletteId} />
      <input type="hidden" name="themeScope" value={scope} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg text-burgundy">Storefront Theme &amp; Template</h3>
          <p className="text-xs text-ink-muted">
            Select the visual template for this store&apos;s Guest Storefront. Royal Heritage is preselected by default.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setPreviewTab('desktop');
            setPreviewOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-control border border-line bg-cream px-3 py-1.5 text-xs font-semibold text-ink hover:border-burgundy"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>Preview Selected ({activeTemplate.name})</span>
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {DEFAULT_TEMPLATES.map((tpl) => {
          const selected = tpl.id === templateId;
          return (
            <div
              key={tpl.id}
              className={`flex flex-col overflow-hidden rounded-card border bg-card transition ${
                selected ? 'border-burgundy ring-2 ring-gold/50 shadow-rest' : 'border-line hover:border-burgundy/40'
              }`}
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-cream">
                <img src={tpl.previewImage} alt={tpl.name} className="h-full w-full object-cover object-top" />
                {tpl.isDefault ? (
                  <span className="absolute left-2 top-2 rounded-full bg-burgundy px-2 py-0.5 text-[10px] font-bold text-cream">
                    Default
                  </span>
                ) : null}
              </div>
              <div className="flex flex-1 flex-col gap-1.5 p-3">
                <div className="flex items-start justify-between gap-1">
                  <p className="font-display text-sm font-semibold text-ink">{tpl.name}</p>
                  {selected ? <Check className="h-4 w-4 shrink-0 text-burgundy" /> : null}
                </div>
                <p className="text-[11px] text-ink-muted line-clamp-2">{tpl.description}</p>
                <div className="mt-1 flex items-center gap-1">
                  {[tpl.defaultPalette.primary, tpl.defaultPalette.accent, tpl.defaultPalette.background].map((hex, i) => (
                    <span key={i} className="h-3.5 w-3.5 rounded-full border border-line" style={{ backgroundColor: hex }} />
                  ))}
                  <span className="ml-auto text-[10px] text-ink-muted">{tpl.headingFont}</span>
                </div>
                <div className="mt-auto grid grid-cols-2 gap-1.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      handleSelect(tpl);
                      setPreviewTab('desktop');
                      setPreviewOpen(true);
                    }}
                    className="rounded-control border border-line bg-cream px-2 py-1.5 text-[11px] font-semibold text-ink hover:border-burgundy"
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelect(tpl)}
                    className={`rounded-control px-2 py-1.5 text-[11px] font-semibold ${
                      selected ? 'bg-burgundy text-cream' : 'border border-burgundy/40 text-burgundy hover:bg-burgundy hover:text-cream'
                    }`}
                  >
                    {selected ? 'Selected' : 'Select'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Color Palette */}
      <div className="grid gap-2 rounded-control border border-line bg-cream/40 p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-ink">Color Theme</span>
          <button
            type="button"
            onClick={() => setPaletteId(activeTemplate.defaultPalette.id)}
            className="text-[11px] font-semibold text-burgundy hover:underline"
          >
            Restore template default
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {activeTemplate.supportedPaletteIds.map((pid) => {
            const p = PALETTE_MAP[pid];
            if (!p) return null;
            const active = paletteId === pid;
            return (
              <button
                key={pid}
                type="button"
                onClick={() => setPaletteId(pid)}
                className={`flex items-center gap-1.5 rounded-control border px-2.5 py-1.5 text-xs font-medium ${
                  active ? 'border-burgundy bg-burgundy/10 font-semibold text-burgundy' : 'border-line bg-card text-ink'
                }`}
              >
                <span className="h-3 w-3 rounded-full border border-line" style={{ backgroundColor: p.primary }} />
                <span className="h-3 w-3 rounded-full border border-line" style={{ backgroundColor: p.accent }} />
                <span>{p.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Apply Theme To */}
      <div className="grid gap-2 rounded-control border border-line bg-cream/40 p-3.5">
        <p className="text-xs font-semibold text-ink">Apply Theme To</p>
        <div className="grid gap-2.5 sm:grid-cols-2">
          <label className={`flex cursor-pointer items-start gap-2.5 rounded-control border p-3 text-xs ${scope === 'guest_only' ? 'border-burgundy bg-card' : 'border-line bg-card/60'}`}>
            <input type="radio" checked={scope === 'guest_only'} onChange={() => setScope('guest_only')} className="mt-0.5" />
            <div>
              <p className="font-semibold text-ink">Guest Storefront Only (Default)</p>
              <p className="text-ink-muted">Owner and Staff dashboards remain in Royal Heritage Burgundy.</p>
            </div>
          </label>
          <label className={`flex cursor-pointer items-start gap-2.5 rounded-control border p-3 text-xs ${scope === 'guest_and_dashboards' ? 'border-burgundy bg-card' : 'border-line bg-card/60'}`}>
            <input type="radio" checked={scope === 'guest_and_dashboards'} onChange={() => setScope('guest_and_dashboards')} className="mt-0.5" />
            <div>
              <p className="font-semibold text-ink">Guest Storefront + Owner &amp; Staff Dashboards</p>
              <p className="text-ink-muted">Applies the selected color theme to this store&apos;s Owner &amp; Staff dashboards.</p>
            </div>
          </label>
        </div>
      </div>

      {/* Onboarding Preview Modal */}
      {previewOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3" role="dialog" aria-modal="true">
          <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-card border border-line bg-card shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-cream px-4 py-3">
              <p className="font-display text-base text-burgundy">
                Onboarding Preview: {activeTemplate.name} ({resolved.palette.name})
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['desktop', 'Desktop', Monitor],
                    ['tablet', 'Tablet', Tablet],
                    ['mobile', 'Mobile', Smartphone],
                    ['owner', 'Owner Dashboard', Palette],
                    ['staff', 'Staff Dashboard', ShieldCheck],
                  ] as const
                ).map(([k, lbl, Icon]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setPreviewTab(k)}
                    className={`inline-flex items-center gap-1 rounded-control px-2.5 py-1 text-xs font-semibold ${
                      previewTab === k ? 'bg-burgundy text-cream' : 'border border-line bg-card text-ink'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{lbl}</span>
                  </button>
                ))}
                <button type="button" onClick={() => setPreviewOpen(false)} className="ml-2 rounded border border-line bg-card p-1">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-4">
              {previewTab === 'owner' || previewTab === 'staff' ? (
                <div
                  className="grid min-h-[320px] overflow-hidden rounded-card border lg:grid-cols-[180px_1fr]"
                  style={{ backgroundColor: dashboardPalette.background, borderColor: dashboardPalette.border, color: dashboardPalette.text }}
                >
                  <div className="p-4" style={{ background: `linear-gradient(180deg, ${dashboardPalette.sidebarStart}, ${dashboardPalette.sidebarEnd})`, color: dashboardPalette.sidebarText }}>
                    <p className="font-display text-sm font-bold" style={{ color: dashboardPalette.sidebarAccent }}>
                      {previewTab === 'owner' ? 'Store Owner' : 'Store Staff'}
                    </p>
                    <p className="text-xs opacity-80">{storeName || 'New Store'}</p>
                  </div>
                  <div className="p-5">
                    <h4 className="font-display text-lg" style={{ color: dashboardPalette.primary }}>
                      {scope === 'guest_and_dashboards' ? `${resolved.palette.name} Dashboard` : 'Royal Heritage Burgundy Dashboard'}
                    </h4>
                    <p className="mt-1 text-xs" style={{ color: dashboardPalette.textMuted }}>
                      {scope === 'guest_and_dashboards'
                        ? 'Theme application is enabled for Owner & Staff dashboards.'
                        : 'Guest Storefront Only mode keeps dashboards in Royal Heritage Burgundy.'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mx-auto overflow-hidden rounded-card border border-line bg-white shadow-sm" style={{ width: previewTab === 'mobile' ? '360px' : previewTab === 'tablet' ? '720px' : '100%' }}>
                  <img src={activeTemplate.previewImage} alt={activeTemplate.name} className="w-full object-contain" />
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
