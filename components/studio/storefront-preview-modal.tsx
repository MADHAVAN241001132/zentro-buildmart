'use client';

import { useMemo, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Monitor,
  Palette,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import {
  DEFAULT_TEMPLATES,
  PALETTE_MAP,
  resolveThemeTokens,
  type ColorPalette,
  type TemplateDefinition,
  type TemplateId,
  type ThemeScope,
} from '@/lib/themes/templates';

export type PreviewDevice = 'desktop' | 'tablet' | 'mobile';
export type PreviewSurface = 'guest' | 'owner' | 'staff';

const DEVICE_WIDTHS: Record<PreviewDevice, number> = {
  desktop: 1440,
  tablet: 768,
  mobile: 390,
};

export function StorefrontPreviewModal({
  open,
  onClose,
  templateId,
  paletteId,
  customColors,
  scope,
  templates = DEFAULT_TEMPLATES,
  storeSlug,
  storeName,
  storeLogoUrl,
  initialSurface = 'guest',
  initialDevice = 'desktop',
  canEdit = false,
  isPending = false,
  onSaveDraft,
  onPublish,
  onResetDefault,
}: {
  open: boolean;
  onClose: () => void;
  templateId: TemplateId;
  paletteId: string;
  customColors?: Partial<ColorPalette> | null;
  scope: ThemeScope;
  templates?: TemplateDefinition[];
  storeSlug?: string | null;
  storeName: string;
  storeLogoUrl?: string | null;
  initialSurface?: PreviewSurface;
  initialDevice?: PreviewDevice;
  canEdit?: boolean;
  isPending?: boolean;
  onSaveDraft?: () => void;
  onPublish?: () => void;
  onResetDefault?: () => void;
}) {
  const [surface, setSurface] = useState<PreviewSurface>(initialSurface);
  const [device, setDevice] = useState<PreviewDevice>(initialDevice);
  const [fullscreen, setFullscreen] = useState(false);
  const [refreshNonce, setRefreshNonce] = useState(0);

  const resolved = useMemo(
    () => resolveThemeTokens({ templateId, paletteId, customColors: customColors ?? null }, templates),
    [templateId, paletteId, customColors, templates],
  );

  const dashboardPalette =
    scope === 'guest_and_dashboards'
      ? resolved.palette
      : PALETTE_MAP.royal_heritage ?? templates[0]!.defaultPalette;

  const iframeSrc = useMemo(() => {
    const params = new URLSearchParams();
    params.set('templateId', templateId);
    params.set('paletteId', paletteId);
    if (storeSlug) params.set('storeSlug', storeSlug);
    if (storeName) params.set('storeName', storeName);
    if (storeLogoUrl) params.set('storeLogoUrl', storeLogoUrl);
    if (customColors && Object.keys(customColors).length > 0) {
      params.set('customColors', JSON.stringify(customColors));
    }
    params.set('v', String(refreshNonce));
    return `/preview/storefront?${params.toString()}`;
  }, [templateId, paletteId, storeSlug, storeName, storeLogoUrl, customColors, refreshNonce]);

  if (!open) return null;

  const targetWidth = DEVICE_WIDTHS[device];

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs ${fullscreen ? 'p-0' : 'p-2 sm:p-4'}`}
      role="dialog"
      aria-modal="true"
      aria-label="Storefront Template Live Preview"
    >
      <div
        className={`flex flex-col overflow-hidden border border-line bg-card shadow-2xl ${
          fullscreen ? 'h-screen w-screen rounded-none' : 'h-[92vh] w-full max-w-[1520px] rounded-card'
        }`}
      >
        {/* Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-cream px-3 py-2.5 sm:px-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-display text-sm font-semibold text-burgundy sm:text-base">
                {resolved.template.name} — {resolved.palette.name}
              </p>
              <span className="rounded-full border border-line bg-card px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
                {device.toUpperCase()} · {targetWidth}px
              </span>
              <span className="rounded-full bg-burgundy/10 px-2 py-0.5 text-[10px] font-semibold text-burgundy">
                {scope === 'guest_and_dashboards' ? 'Storefront + Dashboards' : 'Guest Storefront Only'}
              </span>
            </div>
            <p className="text-[11px] text-ink-muted">
              Isolated live preview for {storeName || 'New Store'} — no changes are published until you save or publish.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Surface Switcher */}
            <div className="flex items-center rounded-control border border-line bg-card p-0.5">
              {(
                [
                  ['guest', 'Guest Storefront'],
                  ['owner', 'Owner Dashboard'],
                  ['staff', 'Staff Dashboard'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSurface(key)}
                  className={`rounded px-2.5 py-1 text-xs font-semibold transition ${
                    surface === key ? 'bg-burgundy text-cream' : 'text-ink hover:bg-cream'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Device Switcher */}
            <div className="flex items-center rounded-control border border-line bg-card p-0.5">
              {(
                [
                  ['desktop', 'Desktop', Monitor],
                  ['tablet', 'Tablet', Tablet],
                  ['mobile', 'Mobile', Smartphone],
                ] as const
              ).map(([key, label, Icon]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDevice(key)}
                  title={`${label} (${DEVICE_WIDTHS[key]}px)`}
                  className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold transition ${
                    device === key ? 'bg-burgundy text-cream' : 'text-ink hover:bg-cream'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setRefreshNonce((n) => n + 1)}
              title="Refresh preview"
              aria-label="Refresh preview"
              className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-line bg-card text-ink hover:border-burgundy"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setFullscreen((f) => !f)}
              title={fullscreen ? 'Exit fullscreen' : 'Fullscreen preview'}
              aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen preview'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-line bg-card text-ink hover:border-burgundy"
            >
              {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-line bg-card text-ink hover:bg-burgundy hover:text-cream"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Preview Viewport */}
        <div className="flex flex-1 items-start justify-center overflow-auto bg-neutral-900/15 p-3 sm:p-5">
          {surface === 'guest' ? (
            <div
              className="h-full shrink-0 overflow-hidden rounded-card border border-line bg-white shadow-2xl transition-all duration-200"
              style={{ width: `${targetWidth}px`, minWidth: `${targetWidth}px`, minHeight: '640px' }}
            >
              <iframe
                key={iframeSrc}
                title={`Guest Storefront Preview (${device})`}
                src={iframeSrc}
                className="block h-full w-full border-0 bg-white"
                style={{ width: `${targetWidth}px`, minHeight: '640px' }}
              />
            </div>
          ) : (
            <div
              className="shrink-0 overflow-hidden rounded-card border shadow-2xl transition-all duration-200"
              style={{
                width: `${targetWidth}px`,
                maxWidth: '100%',
                minHeight: '560px',
                backgroundColor: dashboardPalette.background,
                borderColor: dashboardPalette.border,
                color: dashboardPalette.text,
              }}
            >
              <div className={`grid min-h-[560px] ${device === 'mobile' ? 'grid-cols-1' : 'grid-cols-[220px_1fr]'}`}>
                {/* Sidebar */}
                <aside
                  className="flex flex-col gap-3 p-4"
                  style={{
                    background: `linear-gradient(180deg, ${dashboardPalette.sidebarStart}, ${dashboardPalette.sidebarEnd})`,
                    color: dashboardPalette.sidebarText,
                  }}
                >
                  <div className="flex items-center gap-2.5 border-b border-white/15 pb-3">
                    {storeLogoUrl ? (
                      <img src={storeLogoUrl} alt={storeName} className="h-8 w-8 rounded bg-white object-contain p-0.5" />
                    ) : null}
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold" style={{ color: dashboardPalette.sidebarAccent }}>
                        {surface === 'owner' ? 'ZENTRO Owner' : 'ZENTRO Staff'}
                      </p>
                      <p className="truncate text-[11px] opacity-80">{storeName || 'Demonstration Store'}</p>
                    </div>
                  </div>
                  <nav className={`grid gap-1 text-xs ${device === 'mobile' ? 'grid-cols-3' : 'grid-cols-1'}`}>
                    {[
                      'Dashboard',
                      'Products',
                      'Categories',
                      'Inventory',
                      'Orders & POS',
                      ...(surface === 'owner' ? ['Quotations', 'Reports & PDF', 'Storefront Studio'] : []),
                    ].map((item, idx) => (
                      <span
                        key={item}
                        className="rounded px-2.5 py-1.5 font-medium"
                        style={
                          idx === 0
                            ? { backgroundColor: 'rgba(255,255,255,0.16)', color: dashboardPalette.sidebarAccent, fontWeight: 700 }
                            : { opacity: 0.85 }
                        }
                      >
                        {item}
                      </span>
                    ))}
                  </nav>
                </aside>

                {/* Main Portal Area */}
                <div className="flex flex-col gap-5 p-4 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4" style={{ borderColor: dashboardPalette.border }}>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: dashboardPalette.textMuted }}>
                        {scope === 'guest_and_dashboards'
                          ? `${resolved.palette.name} Theme Active`
                          : 'Default Royal Heritage Burgundy (Guest Storefront Only)'}
                      </p>
                      <h4 className="font-display text-xl font-semibold" style={{ color: dashboardPalette.primary }}>
                        {surface === 'owner' ? 'Store Owner Portal' : 'Store Staff Portal'} — {storeName || 'Preview'}
                      </h4>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className="rounded-control border px-3 py-1.5 text-xs font-semibold"
                        style={{ borderColor: dashboardPalette.border, backgroundColor: dashboardPalette.card, color: dashboardPalette.text }}
                      >
                        Export PDF
                      </span>
                      <span
                        className="rounded-control px-3 py-1.5 text-xs font-semibold"
                        style={{ backgroundColor: dashboardPalette.primary, color: dashboardPalette.onPrimary }}
                      >
                        + Add Product
                      </span>
                    </div>
                  </div>

                  {/* KPI Row */}
                  <div className={`grid gap-3 ${device === 'mobile' ? 'grid-cols-1' : 'grid-cols-3'}`}>
                    {[
                      { label: 'Active Products', value: '12 SKUs', note: 'In stock & synced' },
                      { label: 'Showroom Categories', value: '5 Groups', note: 'Catalogue ready' },
                      { label: 'Dashboard Theme', value: scope === 'guest_and_dashboards' ? resolved.palette.name : 'Burgundy', note: surface === 'owner' ? 'Owner View' : 'Staff View' },
                    ].map((kpi, i) => (
                      <div
                        key={kpi.label}
                        className="rounded-card border p-3.5"
                        style={{ backgroundColor: dashboardPalette.card, borderColor: dashboardPalette.border }}
                      >
                        <p className="text-[11px]" style={{ color: dashboardPalette.textMuted }}>{kpi.label}</p>
                        <p className="mt-1 text-lg font-bold" style={{ color: dashboardPalette.chartSeries[i % 5] }}>{kpi.value}</p>
                        <p className="mt-0.5 text-[10px]" style={{ color: dashboardPalette.textMuted }}>{kpi.note}</p>
                      </div>
                    ))}
                  </div>

                  {/* Sample Chart & Table */}
                  <div className="rounded-card border p-4" style={{ backgroundColor: dashboardPalette.card, borderColor: dashboardPalette.border }}>
                    <p className="mb-3 text-xs font-semibold" style={{ color: dashboardPalette.primary }}>
                      Portal Chart &amp; Palette Verification
                    </p>
                    <div className="flex h-24 items-end gap-3">
                      {dashboardPalette.chartSeries.map((color, idx) => (
                        <div key={idx} className="flex flex-1 flex-col items-center gap-1">
                          <div
                            className="w-full rounded-t"
                            style={{ height: `${35 + ((idx * 17) % 55)}px`, backgroundColor: color }}
                          />
                          <span className="text-[10px]" style={{ color: dashboardPalette.textMuted }}>S{idx + 1}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Action Footer */}
        {canEdit && (onSaveDraft || onPublish || onResetDefault) ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-cream px-4 py-2.5">
            <p className="text-xs text-ink-muted">
              <Palette className="mr-1 inline h-3.5 w-3.5 text-burgundy" />
              <ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-success" />
              Previewing <strong>{resolved.template.name}</strong>
            </p>
            <div className="flex flex-wrap gap-2">
              {onResetDefault ? (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={onResetDefault}
                  className="inline-flex items-center gap-1 rounded-control border border-line bg-card px-3 py-1.5 text-xs font-semibold text-ink hover:border-burgundy disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset to Burgundy</span>
                </button>
              ) : null}
              {onSaveDraft ? (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={onSaveDraft}
                  className="inline-flex items-center gap-1 rounded-control border border-burgundy bg-card px-3 py-1.5 text-xs font-semibold text-burgundy hover:bg-burgundy/5 disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Draft</span>
                </button>
              ) : null}
              {onPublish ? (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={onPublish}
                  className="inline-flex items-center gap-1 rounded-control bg-burgundy px-4 py-1.5 text-xs font-semibold text-cream hover:brightness-110 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{isPending ? 'Publishing...' : 'Publish Changes'}</span>
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
