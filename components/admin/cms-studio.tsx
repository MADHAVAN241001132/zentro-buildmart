'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  History,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Monitor,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Smartphone,
  Tablet,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  DEFAULT_PLATFORM_CMS,
  type CmsSectionId,
  type PlatformCmsConfig,
} from '@/lib/cms/landing-cms';
import type { CmsAdminState } from '@/lib/services/cms';
import {
  discardCmsDraftAction,
  publishCmsAction,
  restoreCmsVersionAction,
  restoreDefaultCmsAction,
  saveCmsDraftAction,
  uploadPlatformAssetAction,
} from '@/app/admin/(portal)/settings/cms-actions';
import { formatIST } from '@/lib/format-ist';
import { ZentroLogo } from '@/components/ui/zentro-logo';

const INPUT =
  'w-full min-w-0 rounded-control border border-line bg-white px-3 py-2 text-sm text-ink focus:border-burgundy focus:outline-none focus:ring-2 focus:ring-gold/40';
const TEXTAREA =
  'w-full min-w-0 rounded-control border border-line bg-white px-3 py-2 text-sm text-ink focus:border-burgundy focus:outline-none focus:ring-2 focus:ring-gold/40 min-h-[84px]';

type ActiveTarget = 'navbar' | 'footer' | CmsSectionId;

function ImageAssetField({
  label,
  hint,
  value,
  defaultValue,
  slot,
  onChange,
}: {
  label: string;
  hint?: string;
  value: string;
  defaultValue: string;
  slot: string;
  onChange: (nextUrl: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErr(null);
    const fd = new FormData();
    fd.append('file', file);
    fd.append('slot', slot);
    const res = await uploadPlatformAssetAction(fd);
    setUploading(false);
    if (res.ok && res.url) {
      onChange(res.url);
    } else {
      setErr(res.message);
    }
    e.target.value = '';
  };

  return (
    <div className="grid min-w-0 gap-2 rounded-control border border-line bg-cream/30 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-ink">{label}</p>
          {hint ? <p className="text-[11px] text-ink-muted">{hint}</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <label className="inline-flex cursor-pointer items-center gap-1 rounded-control border border-burgundy/30 bg-white px-2.5 py-1 text-xs font-semibold text-burgundy hover:bg-cream">
            <Upload className="h-3.5 w-3.5" />
            <span>{uploading ? 'Uploading...' : value ? 'Replace' : 'Upload'}</span>
            <input type="file" accept="image/*" onChange={handleFile} disabled={uploading} className="sr-only" />
          </label>
          {value ? (
            <button
              type="button"
              onClick={() => onChange('')}
              className="inline-flex items-center gap-1 rounded-control border border-danger/30 bg-white px-2.5 py-1 text-xs font-semibold text-danger hover:bg-danger/5"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Remove</span>
            </button>
          ) : null}
          {value !== defaultValue ? (
            <button
              type="button"
              onClick={() => onChange(defaultValue)}
              className="inline-flex items-center gap-1 rounded-control border border-line bg-white px-2.5 py-1 text-xs font-semibold text-ink-muted hover:text-ink"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Default</span>
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt={label} className="h-14 w-24 shrink-0 rounded-control border border-line bg-white object-contain p-1" />
        ) : (
          <div className="flex h-14 w-24 shrink-0 items-center justify-center rounded-control border border-dashed border-line bg-white text-[11px] text-ink-muted">
            {slot.includes('logo') ? <ZentroLogo size={32} /> : <ImageIcon className="h-5 w-5" />}
          </div>
        )}
        <input
          type="url"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Or paste an image URL (https://...)"
          className={INPUT}
        />
      </div>
      {err ? <p className="text-xs text-danger">{err}</p> : null}
    </div>
  );
}

export function CmsStudio({
  initialState,
  mode,
}: {
  initialState: CmsAdminState;
  mode: 'branding' | 'landing';
}) {
  const router = useRouter();
  const [config, setConfig] = useState<PlatformCmsConfig>(initialState.draft);
  const [activeTarget, setActiveTarget] = useState<ActiveTarget>('hero');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'tablet' | 'mobile' | null>(null);
  const [previewFullscreen, setPreviewFullscreen] = useState(false);
  const [previewNonce, setPreviewNonce] = useState(0);
  const [pending, startTransition] = useTransition();

  const runAction = (fn: () => Promise<{ ok: boolean; message: string }>) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await fn();
      setFeedback(res);
      if (res.ok) router.refresh();
    });
  };

  const pushLivePreviewState = async () => {
    const res = await fetch('/api/admin/cms/preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error((body as { error?: string }).error || 'Could not update live preview');
    }
    setPreviewNonce((n) => n + 1);
  };

  const handlePreview = (viewport: 'desktop' | 'tablet' | 'mobile') => {
    setFeedback(null);
    startTransition(async () => {
      try {
        await pushLivePreviewState();
        setPreviewViewport(viewport);
      } catch (err) {
        setFeedback({ ok: false, message: err instanceof Error ? err.message : 'Preview failed' });
      }
    });
  };

  useEffect(() => {
    if (!previewViewport) return;
    const timer = setTimeout(() => {
      void pushLivePreviewState().catch(() => {});
    }, 450);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config, previewViewport]);

  const moveSection = (index: number, delta: -1 | 1) => {
    const next = [...config.sectionOrder];
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= next.length) return;
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved!);
    setConfig({ ...config, sectionOrder: next });
  };

  const toggleSectionVisible = (id: CmsSectionId) => {
    setConfig({
      ...config,
      sectionOrder: config.sectionOrder.map((s) =>
        s.id === id && !s.required ? { ...s, visible: !s.visible } : s,
      ),
    });
  };

  const workflowBar = (
    <div className="grid min-w-0 gap-3 rounded-card border border-line bg-card p-3.5 shadow-xs sm:p-4">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
              initialState.status === 'draft_changes'
                ? 'bg-gold/25 text-burgundy'
                : 'bg-emerald-50 text-emerald-700'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {initialState.status === 'draft_changes' ? 'Unpublished Draft Changes' : 'Published & Live'}
          </span>
          {initialState.lastModifiedAt ? (
            <span>Modified: {formatIST(initialState.lastModifiedAt)}</span>
          ) : null}
          {initialState.lastPublishedAt ? (
            <span>· Published: {formatIST(initialState.lastPublishedAt)}</span>
          ) : null}
        </div>

        {initialState.versions.length > 0 ? (
          <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
            <History className="h-3.5 w-3.5 shrink-0 text-burgundy" />
            <select
              aria-label="Restore previous version"
              defaultValue=""
              onChange={(e) => {
                const vid = e.target.value;
                if (!vid) return;
                runAction(() => restoreCmsVersionAction(vid));
                e.target.value = '';
              }}
              className="w-full min-w-0 max-w-full rounded-control border border-line bg-white px-2.5 py-1.5 text-xs text-ink sm:w-auto"
            >
              <option value="">Restore previous version...</option>
              {initialState.versions.map((v) => (
                <option key={v.id} value={v.id}>
                  v{v.versionNumber} — {formatIST(v.createdAt)} {v.isPublished ? '(Current Live)' : ''}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => runAction(() => saveCmsDraftAction(config))}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-control border border-burgundy/30 bg-white px-3.5 py-1.5 text-xs font-semibold text-burgundy hover:bg-cream disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          <span>Save Draft</span>
        </button>

        <button
          type="button"
          disabled={pending}
          onClick={() => handlePreview('desktop')}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-control border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-cream disabled:opacity-50"
        >
          <Monitor className="h-3.5 w-3.5" />
          <span>Preview Desktop</span>
        </button>

        <button
          type="button"
          disabled={pending}
          onClick={() => handlePreview('tablet')}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-control border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-cream disabled:opacity-50"
        >
          <Tablet className="h-3.5 w-3.5" />
          <span>Preview Tablet</span>
        </button>

        <button
          type="button"
          disabled={pending}
          onClick={() => handlePreview('mobile')}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-control border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-cream disabled:opacity-50"
        >
          <Smartphone className="h-3.5 w-3.5" />
          <span>Preview Mobile</span>
        </button>

        <button
          type="button"
          disabled={pending}
          onClick={() => runAction(() => publishCmsAction(config))}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-control bg-burgundy px-4 py-1.5 text-xs font-semibold text-cream hover:bg-burgundy-deep disabled:opacity-50"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>Publish Changes</span>
        </button>

        <button
          type="button"
          disabled={pending}
          onClick={() =>
            runAction(async () => {
              const res = await discardCmsDraftAction();
              if (res.ok) setConfig(initialState.published);
              return res;
            })
          }
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-control border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink-muted hover:text-ink disabled:opacity-50"
        >
          <span>Discard Changes</span>
        </button>

        <button
          type="button"
          disabled={pending}
          onClick={() =>
            runAction(async () => {
              const res = await restoreDefaultCmsAction();
              if (res.ok) setConfig(DEFAULT_PLATFORM_CMS);
              return res;
            })
          }
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-control border border-danger/30 bg-white px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger/5 disabled:opacity-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Restore Default Content</span>
        </button>
      </div>

      {feedback ? (
        <p
          role="status"
          className={`rounded-control px-3 py-2 text-xs font-medium ${
            feedback.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-danger/10 text-danger'
          }`}
        >
          {feedback.message}
        </p>
      ) : null}
    </div>
  );

  const previewWidthMap = { desktop: 1440, tablet: 768, mobile: 390 } as const;
  const previewModal = previewViewport ? (
    <div
      className={`fixed inset-0 z-50 flex flex-col bg-black/75 backdrop-blur-xs ${previewFullscreen ? 'p-0' : 'p-2 sm:p-5'}`}
      role="dialog"
      aria-modal="true"
      aria-label="Live Landing Page Preview"
    >
      <div className={`mx-auto flex w-full flex-wrap items-center justify-between gap-2 bg-burgundy px-4 py-2.5 text-cream ${previewFullscreen ? 'max-w-none rounded-none' : 'max-w-[1520px] rounded-t-card'}`}>
        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
          <span>Live Landing Preview</span>
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-gold">
            {previewViewport.toUpperCase()} · {previewWidthMap[previewViewport]}px
          </span>
          <div className="ml-1 flex flex-wrap gap-1">
            {(
              [
                ['desktop', 'Desktop', Monitor],
                ['tablet', 'Tablet', Tablet],
                ['mobile', 'Mobile', Smartphone],
              ] as const
            ).map(([vp, label, Icon]) => (
              <button
                key={vp}
                type="button"
                onClick={() => setPreviewViewport(vp)}
                className={`inline-flex items-center gap-1 rounded-control px-2.5 py-1 text-xs ${
                  previewViewport === vp ? 'bg-gold font-bold text-burgundy-deep' : 'bg-white/10 text-cream hover:bg-white/20'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
                <span className="hidden opacity-75 md:inline">({previewWidthMap[vp]}px)</span>
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={pending}
            onClick={() => runAction(() => saveCmsDraftAction(config))}
            className="inline-flex items-center gap-1 rounded-control bg-white/10 px-2.5 py-1.5 text-xs font-semibold hover:bg-white/20 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Save Draft</span>
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => runAction(() => publishCmsAction(config))}
            className="inline-flex items-center gap-1 rounded-control bg-gold px-2.5 py-1.5 text-xs font-bold text-burgundy-deep hover:brightness-110 disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Publish Changes</span>
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              runAction(async () => {
                const res = await discardCmsDraftAction();
                if (res.ok) setConfig(initialState.published);
                return res;
              })
            }
            className="inline-flex items-center gap-1 rounded-control bg-white/10 px-2.5 py-1.5 text-xs font-semibold hover:bg-white/20 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Discard</span>
          </button>
          <a
            href={`/?preview=cms&live=1&v=${previewNonce}`}
            target="_blank"
            rel="noopener noreferrer"
            title="Open Preview in New Tab"
            className="inline-flex items-center gap-1 rounded-control bg-white/10 px-2.5 py-1.5 text-xs font-semibold hover:bg-white/20"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">New Tab</span>
          </a>
          <button
            type="button"
            disabled={pending}
            onClick={() => handlePreview(previewViewport)}
            title="Refresh preview with latest editor changes"
            aria-label="Refresh preview"
            className="inline-flex items-center gap-1 rounded-control bg-white/10 px-2.5 py-1.5 text-xs font-semibold hover:bg-white/20"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setPreviewFullscreen((f) => !f)}
            title={previewFullscreen ? 'Exit fullscreen' : 'Fullscreen preview'}
            aria-label={previewFullscreen ? 'Exit fullscreen' : 'Fullscreen preview'}
            className="rounded-control bg-white/10 p-1.5 hover:bg-white/20"
          >
            {previewFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setPreviewViewport(null);
              setPreviewFullscreen(false);
            }}
            aria-label="Close preview"
            className="rounded-control bg-white/10 p-1.5 hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className={`mx-auto flex flex-1 w-full items-start justify-center overflow-auto bg-neutral-900 p-3 sm:p-4 ${previewFullscreen ? 'max-w-none rounded-none' : 'max-w-[1520px] rounded-b-card'}`}>
        <div
          className="h-full shrink-0 overflow-hidden rounded-lg border border-gold/40 bg-white shadow-2xl transition-all duration-200"
          style={{
            width: `${previewWidthMap[previewViewport]}px`,
            minWidth: `${previewWidthMap[previewViewport]}px`,
            minHeight: '72vh',
          }}
        >
          <iframe
            key={`cms-preview-${previewNonce}`}
            title={`Landing Page Live Preview (${previewViewport})`}
            src={`/?preview=cms&live=1&v=${previewNonce}`}
            style={{
              width: `${previewWidthMap[previewViewport]}px`,
              height: '100%',
              minHeight: '72vh',
            }}
            className="block border-0 bg-white"
          />
        </div>
      </div>
    </div>
  ) : null;

  if (mode === 'branding') {
    const b = config.branding;
    const setB = (patch: Partial<PlatformCmsConfig['branding']>) =>
      setConfig({ ...config, branding: { ...b, ...patch } });

    return (
      <div className="grid min-w-0 gap-5">
        {workflowBar}
        {previewModal}

        <div className="grid min-w-0 gap-5 rounded-card border border-line bg-card p-4 shadow-xs sm:p-5">
          <div>
            <h2 className="font-display text-2xl text-burgundy">Platform Branding</h2>
            <p className="text-xs text-ink-muted">
              Manage ZENTRO BuildMart &amp; ZENTRO Networks logos, favicon, login page welcome content, footer branding, and contact details. Individual store logos are never overwritten.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <ImageAssetField
              label="ZENTRO BuildMart Logo"
              hint="Shown in public navbar and platform headers"
              value={b.zentroBuildmartLogoUrl}
              defaultValue={DEFAULT_PLATFORM_CMS.branding.zentroBuildmartLogoUrl}
              slot="buildmart-logo"
              onChange={(url) => setB({ zentroBuildmartLogoUrl: url })}
            />
            <ImageAssetField
              label="ZENTRO Networks Logo"
              hint="Parent company logo for About ZENTRO Networks section"
              value={b.zentroNetworksLogoUrl}
              defaultValue={DEFAULT_PLATFORM_CMS.branding.zentroNetworksLogoUrl}
              slot="networks-logo"
              onChange={(url) => setB({ zentroNetworksLogoUrl: url })}
            />
            <ImageAssetField
              label="Website Favicon"
              hint="Browser tab icon (PNG or ICO)"
              value={b.faviconUrl}
              defaultValue={DEFAULT_PLATFORM_CMS.branding.faviconUrl}
              slot="favicon"
              onChange={(url) => setB({ faviconUrl: url })}
            />
            <ImageAssetField
              label="Login Page Logo"
              hint="Displayed on the /login screen"
              value={b.loginLogoUrl}
              defaultValue={DEFAULT_PLATFORM_CMS.branding.loginLogoUrl}
              slot="login-logo"
              onChange={(url) => setB({ loginLogoUrl: url })}
            />
            <ImageAssetField
              label="Footer Logo"
              hint="Displayed in the public landing page footer"
              value={b.footerLogoUrl}
              defaultValue={DEFAULT_PLATFORM_CMS.branding.footerLogoUrl}
              slot="footer-logo"
              onChange={(url) => setB({ footerLogoUrl: url })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-xs font-semibold text-ink">
              <span>Platform Name</span>
              <input className={INPUT} value={b.platformName} onChange={(e) => setB({ platformName: e.target.value })} />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-ink">
              <span>Platform Tagline</span>
              <input className={INPUT} value={b.platformTagline} onChange={(e) => setB({ platformTagline: e.target.value })} />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-ink">
              <span>Login Page Welcome Heading</span>
              <input className={INPUT} value={b.loginWelcomeTitle} onChange={(e) => setB({ loginWelcomeTitle: e.target.value })} />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-ink">
              <span>Login Page Welcome Subtitle</span>
              <input className={INPUT} value={b.loginWelcomeSubtitle} onChange={(e) => setB({ loginWelcomeSubtitle: e.target.value })} />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-ink">
              <span>Footer Brand Tagline</span>
              <input className={INPUT} value={b.footerTagline} onChange={(e) => setB({ footerTagline: e.target.value })} />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-ink">
              <span>Contact Phone Number</span>
              <input className={INPUT} value={b.contactPhone} onChange={(e) => setB({ contactPhone: e.target.value })} />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-ink">
              <span>Contact Email Address</span>
              <input type="email" className={INPUT} value={b.contactEmail} onChange={(e) => setB({ contactEmail: e.target.value })} />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-ink">
              <span>Business Address</span>
              <input className={INPUT} value={b.businessAddress} onChange={(e) => setB({ businessAddress: e.target.value })} />
            </label>
          </div>

          <div className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="grid gap-1 text-xs font-semibold text-ink">
              <span>Website URL</span>
              <input className={INPUT} value={b.socialLinks.website} onChange={(e) => setB({ socialLinks: { ...b.socialLinks, website: e.target.value } })} />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-ink">
              <span>LinkedIn URL</span>
              <input className={INPUT} value={b.socialLinks.linkedin} onChange={(e) => setB({ socialLinks: { ...b.socialLinks, linkedin: e.target.value } })} />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-ink">
              <span>Instagram URL</span>
              <input className={INPUT} value={b.socialLinks.instagram} onChange={(e) => setB({ socialLinks: { ...b.socialLinks, instagram: e.target.value } })} />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-ink">
              <span>YouTube URL</span>
              <input className={INPUT} value={b.socialLinks.youtube} onChange={(e) => setB({ socialLinks: { ...b.socialLinks, youtube: e.target.value } })} />
            </label>
          </div>
        </div>
      </div>
    );
  }

  // LANDING PAGE MANAGEMENT MODE
  const s = config.sections;

  return (
    <div className="grid min-w-0 gap-5">
      {workflowBar}
      {previewModal}

      <div className="grid min-w-0 gap-5 lg:grid-cols-[300px_1fr] lg:items-start">
        {/* Section Manager Sidebar */}
        <aside className="grid min-w-0 gap-2 rounded-card border border-line bg-card p-3 shadow-xs">
          <p className="px-2 py-1 text-xs font-bold uppercase tracking-wider text-burgundy">
            Sections &amp; Order
          </p>

          <button
            type="button"
            onClick={() => setActiveTarget('navbar')}
            className={`flex items-center justify-between rounded-control px-3 py-2 text-left text-xs font-semibold ${
              activeTarget === 'navbar' ? 'bg-burgundy text-cream' : 'bg-cream/50 text-ink hover:bg-cream'
            }`}
          >
            <span>Navigation Bar</span>
            <span className="text-[10px] opacity-80">Fixed</span>
          </button>

          {config.sectionOrder.map((sec, idx) => (
            <div
              key={sec.id}
              className={`flex items-center justify-between gap-1 rounded-control border px-2 py-1.5 text-xs ${
                activeTarget === sec.id
                  ? 'border-burgundy bg-burgundy/10 font-semibold text-burgundy'
                  : 'border-line bg-white text-ink'
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveTarget(sec.id)}
                className="min-w-0 flex-1 truncate py-1 text-left"
              >
                {sec.label}
              </button>
              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  title="Move Up"
                  onClick={() => moveSection(idx, -1)}
                  disabled={idx === 0}
                  className="rounded p-1 hover:bg-cream disabled:opacity-30"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title="Move Down"
                  onClick={() => moveSection(idx, 1)}
                  disabled={idx === config.sectionOrder.length - 1}
                  className="rounded p-1 hover:bg-cream disabled:opacity-30"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title={sec.required ? 'Required section' : sec.visible ? 'Hide section' : 'Show section'}
                  onClick={() => toggleSectionVisible(sec.id)}
                  disabled={sec.required}
                  className={`rounded p-1 hover:bg-cream disabled:opacity-40 ${
                    sec.visible ? 'text-emerald-700' : 'text-ink-muted'
                  }`}
                >
                  {sec.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={() => setActiveTarget('footer')}
            className={`flex items-center justify-between rounded-control px-3 py-2 text-left text-xs font-semibold ${
              activeTarget === 'footer' ? 'bg-burgundy text-cream' : 'bg-cream/50 text-ink hover:bg-cream'
            }`}
          >
            <span>Footer</span>
            <span className="text-[10px] opacity-80">Required</span>
          </button>
        </aside>

        {/* Active Section Visual Editor */}
        <div className="grid min-w-0 gap-4 rounded-card border border-line bg-card p-4 shadow-xs sm:p-5">
          {activeTarget === 'navbar' ? (
            <div className="grid gap-4">
              <h3 className="font-display text-xl text-burgundy">Navigation Bar</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-xs font-semibold">
                  <span>Primary CTA Button Label</span>
                  <input className={INPUT} value={config.navbar.primaryCtaLabel} onChange={(e) => setConfig({ ...config, navbar: { ...config.navbar, primaryCtaLabel: e.target.value } })} />
                </label>
                <label className="grid gap-1 text-xs font-semibold">
                  <span>Primary CTA Destination</span>
                  <input className={INPUT} value={config.navbar.primaryCtaHref} onChange={(e) => setConfig({ ...config, navbar: { ...config.navbar, primaryCtaHref: e.target.value } })} />
                </label>
                <label className="grid gap-1 text-xs font-semibold">
                  <span>Secondary CTA Label</span>
                  <input className={INPUT} value={config.navbar.secondaryCtaLabel} onChange={(e) => setConfig({ ...config, navbar: { ...config.navbar, secondaryCtaLabel: e.target.value } })} />
                </label>
                <label className="grid gap-1 text-xs font-semibold">
                  <span>Secondary CTA Destination</span>
                  <input className={INPUT} value={config.navbar.secondaryCtaHref} onChange={(e) => setConfig({ ...config, navbar: { ...config.navbar, secondaryCtaHref: e.target.value } })} />
                </label>
              </div>
              <div className="grid gap-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold">Navigation Links</p>
                  <button
                    type="button"
                    onClick={() =>
                      setConfig({
                        ...config,
                        navbar: {
                          ...config.navbar,
                          links: [...config.navbar.links, { id: `nav-${Date.now()}`, label: 'New Link', href: '#about', visible: true }],
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-control bg-burgundy px-2.5 py-1 text-xs font-semibold text-cream"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Link
                  </button>
                </div>
                {config.navbar.links.map((lnk, i) => (
                  <div key={lnk.id} className="grid gap-2 rounded-control border border-line bg-cream/30 p-2.5 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-center">
                    <input
                      className={INPUT}
                      value={lnk.label}
                      onChange={(e) => {
                        const next = [...config.navbar.links];
                        next[i] = { ...lnk, label: e.target.value };
                        setConfig({ ...config, navbar: { ...config.navbar, links: next } });
                      }}
                    />
                    <input
                      className={INPUT}
                      value={lnk.href}
                      onChange={(e) => {
                        const next = [...config.navbar.links];
                        next[i] = { ...lnk, href: e.target.value };
                        setConfig({ ...config, navbar: { ...config.navbar, links: next } });
                      }}
                    />
                    <label className="flex items-center gap-1 text-xs">
                      <input
                        type="checkbox"
                        checked={lnk.visible}
                        onChange={(e) => {
                          const next = [...config.navbar.links];
                          next[i] = { ...lnk, visible: e.target.checked };
                          setConfig({ ...config, navbar: { ...config.navbar, links: next } });
                        }}
                      />
                      Visible
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setConfig({
                          ...config,
                          navbar: { ...config.navbar, links: config.navbar.links.filter((_, idx) => idx !== i) },
                        })
                      }
                      className="rounded p-1.5 text-danger hover:bg-danger/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {activeTarget === 'hero' ? (
            <div className="grid gap-4">
              <h3 className="font-display text-xl text-burgundy">Hero Banner</h3>
              <div className="rounded-card border border-gold/40 bg-gradient-to-r from-[#45081C] to-[#6A0D2A] p-4 text-cream">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">{s.hero.badgeText}</p>
                <p className="mt-1 font-display text-xl font-bold">
                  {s.hero.mainHeading} <span className="text-gold">{s.hero.highlightedText}</span>
                </p>
                <p className="mt-1 text-xs text-gold">{s.hero.secondaryHeading}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-xs font-semibold">
                  <span>Badge Text</span>
                  <input className={INPUT} value={s.hero.badgeText} onChange={(e) => setConfig({ ...config, sections: { ...s, hero: { ...s.hero, badgeText: e.target.value } } })} />
                </label>
                <label className="grid gap-1 text-xs font-semibold">
                  <span>Secondary Heading / Tagline</span>
                  <input className={INPUT} value={s.hero.secondaryHeading} onChange={(e) => setConfig({ ...config, sections: { ...s, hero: { ...s.hero, secondaryHeading: e.target.value } } })} />
                </label>
                <label className="grid gap-1 text-xs font-semibold">
                  <span>Main Heading</span>
                  <input className={INPUT} value={s.hero.mainHeading} onChange={(e) => setConfig({ ...config, sections: { ...s, hero: { ...s.hero, mainHeading: e.target.value } } })} />
                </label>
                <label className="grid gap-1 text-xs font-semibold">
                  <span>Highlighted Text</span>
                  <input className={INPUT} value={s.hero.highlightedText} onChange={(e) => setConfig({ ...config, sections: { ...s, hero: { ...s.hero, highlightedText: e.target.value } } })} />
                </label>
              </div>
              <label className="grid gap-1 text-xs font-semibold">
                <span>Primary Description</span>
                <textarea className={TEXTAREA} value={s.hero.description1} onChange={(e) => setConfig({ ...config, sections: { ...s, hero: { ...s.hero, description1: e.target.value } } })} />
              </label>
              <label className="grid gap-1 text-xs font-semibold">
                <span>Supporting Paragraph</span>
                <textarea className={TEXTAREA} value={s.hero.description2} onChange={(e) => setConfig({ ...config, sections: { ...s, hero: { ...s.hero, description2: e.target.value } } })} />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-xs font-semibold">
                  <span>Primary Button Text</span>
                  <input className={INPUT} value={s.hero.primaryButtonText} onChange={(e) => setConfig({ ...config, sections: { ...s, hero: { ...s.hero, primaryButtonText: e.target.value } } })} />
                </label>
                <label className="grid gap-1 text-xs font-semibold">
                  <span>Primary Button Destination</span>
                  <input className={INPUT} value={s.hero.primaryButtonHref} onChange={(e) => setConfig({ ...config, sections: { ...s, hero: { ...s.hero, primaryButtonHref: e.target.value } } })} />
                </label>
                <label className="grid gap-1 text-xs font-semibold">
                  <span>Secondary Button Text</span>
                  <input className={INPUT} value={s.hero.secondaryButtonText} onChange={(e) => setConfig({ ...config, sections: { ...s, hero: { ...s.hero, secondaryButtonText: e.target.value } } })} />
                </label>
                <label className="grid gap-1 text-xs font-semibold">
                  <span>Secondary Button Destination</span>
                  <input className={INPUT} value={s.hero.secondaryButtonHref} onChange={(e) => setConfig({ ...config, sections: { ...s, hero: { ...s.hero, secondaryButtonHref: e.target.value } } })} />
                </label>
              </div>
              <label className="grid gap-1 text-xs font-semibold sm:max-w-xs">
                <span>Image Positioning</span>
                <select
                  className={INPUT}
                  value={s.hero.imagePosition}
                  onChange={(e) => setConfig({ ...config, sections: { ...s, hero: { ...s.hero, imagePosition: e.target.value as 'right' | 'left' | 'background' } } })}
                >
                  <option value="right">Right Column</option>
                  <option value="left">Left Column</option>
                  <option value="background">Full Banner Backdrop</option>
                </select>
              </label>
              <ImageAssetField
                label="Hero Banner Image (Desktop / General)"
                value={s.hero.desktopBannerImageUrl || s.hero.bannerImageUrl}
                defaultValue=""
                slot="hero-desktop"
                onChange={(url) => setConfig({ ...config, sections: { ...s, hero: { ...s.hero, desktopBannerImageUrl: url, bannerImageUrl: url } } })}
              />
              <ImageAssetField
                label="Hero Banner Image (Mobile Override, optional)"
                value={s.hero.mobileBannerImageUrl}
                defaultValue=""
                slot="hero-mobile"
                onChange={(url) => setConfig({ ...config, sections: { ...s, hero: { ...s.hero, mobileBannerImageUrl: url } } })}
              />
            </div>
          ) : null}

          {activeTarget === 'faq' ? (
            <div className="grid gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-xl text-burgundy">Frequently Asked Questions</h3>
                <button
                  type="button"
                  onClick={() =>
                    setConfig({
                      ...config,
                      sections: {
                        ...s,
                        faq: {
                          ...s.faq,
                          items: [
                            ...s.faq.items,
                            { id: `faq-${Date.now()}`, question: 'New Question', answer: 'Answer details here.', enabled: true },
                          ],
                        },
                      },
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-control bg-burgundy px-3 py-1.5 text-xs font-semibold text-cream"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Question
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-xs font-semibold">
                  <span>Section Heading</span>
                  <input className={INPUT} value={s.faq.heading} onChange={(e) => setConfig({ ...config, sections: { ...s, faq: { ...s.faq, heading: e.target.value } } })} />
                </label>
                <label className="grid gap-1 text-xs font-semibold">
                  <span>Subheading</span>
                  <input className={INPUT} value={s.faq.subheading} onChange={(e) => setConfig({ ...config, sections: { ...s, faq: { ...s.faq, subheading: e.target.value } } })} />
                </label>
              </div>
              {s.faq.items.map((item, i) => (
                <div key={item.id} className="grid gap-2 rounded-control border border-line bg-cream/30 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-burgundy">FAQ #{i + 1}</span>
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1 text-xs">
                        <input
                          type="checkbox"
                          checked={item.enabled}
                          onChange={(e) => {
                            const next = [...s.faq.items];
                            next[i] = { ...item, enabled: e.target.checked };
                            setConfig({ ...config, sections: { ...s, faq: { ...s.faq, items: next } } });
                          }}
                        />
                        Enabled
                      </label>
                      <button
                        type="button"
                        disabled={i === 0}
                        onClick={() => {
                          const next = [...s.faq.items];
                          const [m] = next.splice(i, 1);
                          next.splice(i - 1, 0, m!);
                          setConfig({ ...config, sections: { ...s, faq: { ...s.faq, items: next } } });
                        }}
                        className="rounded p-1 hover:bg-white disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={i === s.faq.items.length - 1}
                        onClick={() => {
                          const next = [...s.faq.items];
                          const [m] = next.splice(i, 1);
                          next.splice(i + 1, 0, m!);
                          setConfig({ ...config, sections: { ...s, faq: { ...s.faq, items: next } } });
                        }}
                        className="rounded p-1 hover:bg-white disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfig({
                            ...config,
                            sections: { ...s, faq: { ...s.faq, items: s.faq.items.filter((_, idx) => idx !== i) } },
                          })
                        }
                        className="rounded p-1 text-danger hover:bg-danger/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <input
                    className={INPUT}
                    value={item.question}
                    onChange={(e) => {
                      const next = [...s.faq.items];
                      next[i] = { ...item, question: e.target.value };
                      setConfig({ ...config, sections: { ...s, faq: { ...s.faq, items: next } } });
                    }}
                  />
                  <textarea
                    className={TEXTAREA}
                    value={item.answer}
                    onChange={(e) => {
                      const next = [...s.faq.items];
                      next[i] = { ...item, answer: e.target.value };
                      setConfig({ ...config, sections: { ...s, faq: { ...s.faq, items: next } } });
                    }}
                  />
                </div>
              ))}
            </div>
          ) : null}

          {activeTarget === 'problemsSolutions' ? (
            <div className="grid gap-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl text-burgundy">Problems &amp; Solutions</h3>
                <button
                  type="button"
                  onClick={() =>
                    setConfig({
                      ...config,
                      sections: {
                        ...s,
                        problemsSolutions: {
                          ...s.problemsSolutions,
                          cards: [
                            ...s.problemsSolutions.cards,
                            { id: `ps-${Date.now()}`, problem: 'Challenge', solution: 'BuildMart solution', icon: 'CheckCircle2' },
                          ],
                        },
                      },
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-control bg-burgundy px-3 py-1.5 text-xs font-semibold text-cream"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Card
                </button>
              </div>
              <input className={INPUT} value={s.problemsSolutions.heading} onChange={(e) => setConfig({ ...config, sections: { ...s, problemsSolutions: { ...s.problemsSolutions, heading: e.target.value } } })} />
              <input className={INPUT} value={s.problemsSolutions.subheading} onChange={(e) => setConfig({ ...config, sections: { ...s, problemsSolutions: { ...s.problemsSolutions, subheading: e.target.value } } })} />
              {s.problemsSolutions.cards.map((card, i) => (
                <div key={card.id} className="grid gap-2 rounded-control border border-line bg-cream/30 p-3">
                  <div className="flex justify-between">
                    <span className="text-xs font-bold text-burgundy">Card #{i + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setConfig({
                          ...config,
                          sections: {
                            ...s,
                            problemsSolutions: {
                              ...s.problemsSolutions,
                              cards: s.problemsSolutions.cards.filter((_, idx) => idx !== i),
                            },
                          },
                        })
                      }
                      className="text-xs text-danger"
                    >
                      Delete
                    </button>
                  </div>
                  <input className={INPUT} placeholder="Problem" value={card.problem} onChange={(e) => {
                    const next = [...s.problemsSolutions.cards];
                    next[i] = { ...card, problem: e.target.value };
                    setConfig({ ...config, sections: { ...s, problemsSolutions: { ...s.problemsSolutions, cards: next } } });
                  }} />
                  <input className={INPUT} placeholder="Solution" value={card.solution} onChange={(e) => {
                    const next = [...s.problemsSolutions.cards];
                    next[i] = { ...card, solution: e.target.value };
                    setConfig({ ...config, sections: { ...s, problemsSolutions: { ...s.problemsSolutions, cards: next } } });
                  }} />
                </div>
              ))}
            </div>
          ) : null}

          {activeTarget === 'features' ? (
            <div className="grid gap-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl text-burgundy">Platform Features</h3>
                <button
                  type="button"
                  onClick={() =>
                    setConfig({
                      ...config,
                      sections: {
                        ...s,
                        features: {
                          ...s.features,
                          cards: [
                            ...s.features.cards,
                            { id: `feat-${Date.now()}`, title: 'New Feature', description: 'Feature description', icon: 'Sparkles', imageUrl: '', visible: true },
                          ],
                        },
                      },
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-control bg-burgundy px-3 py-1.5 text-xs font-semibold text-cream"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Feature
                </button>
              </div>
              <input className={INPUT} value={s.features.heading} onChange={(e) => setConfig({ ...config, sections: { ...s, features: { ...s.features, heading: e.target.value } } })} />
              <input className={INPUT} value={s.features.subheading} onChange={(e) => setConfig({ ...config, sections: { ...s, features: { ...s.features, subheading: e.target.value } } })} />
              {s.features.cards.map((card, i) => (
                <div key={card.id} className="grid gap-2 rounded-control border border-line bg-cream/30 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-burgundy">Feature #{i + 1}</span>
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1 text-xs">
                        <input
                          type="checkbox"
                          checked={card.visible}
                          onChange={(e) => {
                            const next = [...s.features.cards];
                            next[i] = { ...card, visible: e.target.checked };
                            setConfig({ ...config, sections: { ...s, features: { ...s.features, cards: next } } });
                          }}
                        />
                        Visible
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setConfig({
                            ...config,
                            sections: { ...s, features: { ...s.features, cards: s.features.cards.filter((_, idx) => idx !== i) } },
                          })
                        }
                        className="text-xs text-danger"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <input className={INPUT} value={card.title} onChange={(e) => {
                    const next = [...s.features.cards];
                    next[i] = { ...card, title: e.target.value };
                    setConfig({ ...config, sections: { ...s, features: { ...s.features, cards: next } } });
                  }} />
                  <textarea className={TEXTAREA} value={card.description} onChange={(e) => {
                    const next = [...s.features.cards];
                    next[i] = { ...card, description: e.target.value };
                    setConfig({ ...config, sections: { ...s, features: { ...s.features, cards: next } } });
                  }} />
                </div>
              ))}
            </div>
          ) : null}

          {activeTarget === 'industries' ? (
            <div className="grid gap-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl text-burgundy">Industries We Serve</h3>
                <button
                  type="button"
                  onClick={() =>
                    setConfig({
                      ...config,
                      sections: {
                        ...s,
                        industries: {
                          ...s.industries,
                          items: [...s.industries.items, { id: `ind-${Date.now()}`, name: 'New Industry', description: 'Industry description', imageUrl: '' }],
                        },
                      },
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-control bg-burgundy px-3 py-1.5 text-xs font-semibold text-cream"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Industry
                </button>
              </div>
              <input className={INPUT} value={s.industries.heading} onChange={(e) => setConfig({ ...config, sections: { ...s, industries: { ...s.industries, heading: e.target.value } } })} />
              <input className={INPUT} value={s.industries.subheading} onChange={(e) => setConfig({ ...config, sections: { ...s, industries: { ...s.industries, subheading: e.target.value } } })} />
              {s.industries.items.map((item, i) => (
                <div key={item.id} className="grid gap-2 rounded-control border border-line bg-cream/30 p-3">
                  <div className="flex justify-between">
                    <span className="text-xs font-bold text-burgundy">{item.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setConfig({
                          ...config,
                          sections: { ...s, industries: { ...s.industries, items: s.industries.items.filter((_, idx) => idx !== i) } },
                        })
                      }
                      className="text-xs text-danger"
                    >
                      Remove
                    </button>
                  </div>
                  <input className={INPUT} value={item.name} onChange={(e) => {
                    const next = [...s.industries.items];
                    next[i] = { ...item, name: e.target.value };
                    setConfig({ ...config, sections: { ...s, industries: { ...s.industries, items: next } } });
                  }} />
                  <input className={INPUT} value={item.description} onChange={(e) => {
                    const next = [...s.industries.items];
                    next[i] = { ...item, description: e.target.value };
                    setConfig({ ...config, sections: { ...s, industries: { ...s.industries, items: next } } });
                  }} />
                </div>
              ))}
            </div>
          ) : null}

          {activeTarget === 'pricing' ? (
            <div className="grid gap-4">
              <h3 className="font-display text-xl text-burgundy">Subscription Pricing Section</h3>
              <p className="rounded-control border border-gold/40 bg-cream/60 px-3 py-2 text-xs text-ink">
                Plan names, monthly/annual prices, included features, and resource limits are pulled dynamically from <strong>Admin → Subscriptions</strong> and are never duplicated here.
              </p>
              <label className="grid gap-1 text-xs font-semibold">
                <span>Section Heading</span>
                <input className={INPUT} value={s.pricing.heading} onChange={(e) => setConfig({ ...config, sections: { ...s, pricing: { ...s.pricing, heading: e.target.value } } })} />
              </label>
              <label className="grid gap-1 text-xs font-semibold">
                <span>Section Description</span>
                <textarea className={TEXTAREA} value={s.pricing.description} onChange={(e) => setConfig({ ...config, sections: { ...s, pricing: { ...s.pricing, description: e.target.value } } })} />
              </label>
              <label className="grid gap-1 text-xs font-semibold">
                <span>Supporting Text</span>
                <input className={INPUT} value={s.pricing.supportingText} onChange={(e) => setConfig({ ...config, sections: { ...s, pricing: { ...s.pricing, supportingText: e.target.value } } })} />
              </label>
              <label className="grid gap-1 text-xs font-semibold">
                <span>Button Label</span>
                <input className={INPUT} value={s.pricing.ctaLabel} onChange={(e) => setConfig({ ...config, sections: { ...s, pricing: { ...s.pricing, ctaLabel: e.target.value } } })} />
              </label>
            </div>
          ) : null}

          {activeTarget === 'footer' ? (
            <div className="grid gap-4">
              <h3 className="font-display text-xl text-burgundy">Footer</h3>
              <label className="grid gap-1 text-xs font-semibold">
                <span>Company Information</span>
                <textarea className={TEXTAREA} value={s.footer.companyInfo} onChange={(e) => setConfig({ ...config, sections: { ...s, footer: { ...s.footer, companyInfo: e.target.value } } })} />
              </label>
              <label className="grid gap-1 text-xs font-semibold">
                <span>Copyright Text</span>
                <input className={INPUT} value={s.footer.copyrightText} onChange={(e) => setConfig({ ...config, sections: { ...s, footer: { ...s.footer, copyrightText: e.target.value } } })} />
              </label>
              <label className="grid gap-1 text-xs font-semibold">
                <span>Supporting Text</span>
                <input className={INPUT} value={s.footer.supportingText} onChange={(e) => setConfig({ ...config, sections: { ...s, footer: { ...s.footer, supportingText: e.target.value } } })} />
              </label>
            </div>
          ) : null}

          {activeTarget !== 'navbar' &&
          activeTarget !== 'hero' &&
          activeTarget !== 'faq' &&
          activeTarget !== 'problemsSolutions' &&
          activeTarget !== 'features' &&
          activeTarget !== 'industries' &&
          activeTarget !== 'pricing' &&
          activeTarget !== 'footer' ? (
            <GenericSectionEditor
              target={activeTarget}
              config={config}
              onChange={setConfig}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function GenericSectionEditor({
  target,
  config,
  onChange,
}: {
  target: CmsSectionId;
  config: PlatformCmsConfig;
  onChange: (next: PlatformCmsConfig) => void;
}) {
  const s = config.sections;
  switch (target) {
    case 'about':
      return (
        <div className="grid gap-3">
          <h3 className="font-display text-xl text-burgundy">About BuildMart</h3>
          <label className="grid gap-1 text-xs font-semibold">
            <span>Heading</span>
            <input className={INPUT} value={s.about.heading} onChange={(e) => onChange({ ...config, sections: { ...s, about: { ...s.about, heading: e.target.value } } })} />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            <span>Description</span>
            <textarea className={TEXTAREA} value={s.about.description} onChange={(e) => onChange({ ...config, sections: { ...s, about: { ...s.about, description: e.target.value } } })} />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            <span>Supporting Text</span>
            <textarea className={TEXTAREA} value={s.about.supportingText} onChange={(e) => onChange({ ...config, sections: { ...s, about: { ...s.about, supportingText: e.target.value } } })} />
          </label>
          <ImageAssetField label="About Section Image" value={s.about.imageUrl} defaultValue="" slot="about-img" onChange={(url) => onChange({ ...config, sections: { ...s, about: { ...s.about, imageUrl: url } } })} />
        </div>
      );
    case 'howItWorks':
      return (
        <div className="grid gap-3">
          <h3 className="font-display text-xl text-burgundy">How It Works</h3>
          <input className={INPUT} value={s.howItWorks.heading} onChange={(e) => onChange({ ...config, sections: { ...s, howItWorks: { ...s.howItWorks, heading: e.target.value } } })} />
          <input className={INPUT} value={s.howItWorks.subheading} onChange={(e) => onChange({ ...config, sections: { ...s, howItWorks: { ...s.howItWorks, subheading: e.target.value } } })} />
          {s.howItWorks.steps.map((step, i) => (
            <div key={step.id} className="grid gap-2 rounded-control border border-line bg-cream/30 p-3">
              <div className="grid gap-2 sm:grid-cols-[80px_1fr]">
                <input className={INPUT} value={step.stepNumber} onChange={(e) => {
                  const next = [...s.howItWorks.steps];
                  next[i] = { ...step, stepNumber: e.target.value };
                  onChange({ ...config, sections: { ...s, howItWorks: { ...s.howItWorks, steps: next } } });
                }} />
                <input className={INPUT} value={step.title} onChange={(e) => {
                  const next = [...s.howItWorks.steps];
                  next[i] = { ...step, title: e.target.value };
                  onChange({ ...config, sections: { ...s, howItWorks: { ...s.howItWorks, steps: next } } });
                }} />
              </div>
              <input className={INPUT} value={step.description} onChange={(e) => {
                const next = [...s.howItWorks.steps];
                next[i] = { ...step, description: e.target.value };
                onChange({ ...config, sections: { ...s, howItWorks: { ...s.howItWorks, steps: next } } });
              }} />
            </div>
          ))}
        </div>
      );
    case 'qrDemo':
      return (
        <div className="grid gap-3">
          <h3 className="font-display text-xl text-burgundy">QR Shopping Experience</h3>
          <input className={INPUT} value={s.qrDemo.title} onChange={(e) => onChange({ ...config, sections: { ...s, qrDemo: { ...s.qrDemo, title: e.target.value } } })} />
          <textarea className={TEXTAREA} value={s.qrDemo.description} onChange={(e) => onChange({ ...config, sections: { ...s, qrDemo: { ...s.qrDemo, description: e.target.value } } })} />
          <input className={INPUT} value={s.qrDemo.supportingContent} onChange={(e) => onChange({ ...config, sections: { ...s, qrDemo: { ...s.qrDemo, supportingContent: e.target.value } } })} />
          <div className="grid gap-2 sm:grid-cols-2">
            <input className={INPUT} value={s.qrDemo.demoButtonText} onChange={(e) => onChange({ ...config, sections: { ...s, qrDemo: { ...s.qrDemo, demoButtonText: e.target.value } } })} />
            <input className={INPUT} value={s.qrDemo.demoHref} onChange={(e) => onChange({ ...config, sections: { ...s, qrDemo: { ...s.qrDemo, demoHref: e.target.value } } })} />
          </div>
          <ImageAssetField label="QR Demo Image" value={s.qrDemo.imageUrl} defaultValue="" slot="qr-demo" onChange={(url) => onChange({ ...config, sections: { ...s, qrDemo: { ...s.qrDemo, imageUrl: url } } })} />
        </div>
      );
    case 'brandSection':
      return (
        <div className="grid gap-3">
          <h3 className="font-display text-xl text-burgundy">About ZENTRO Networks</h3>
          <input className={INPUT} value={s.brandSection.companyName} onChange={(e) => onChange({ ...config, sections: { ...s, brandSection: { ...s.brandSection, companyName: e.target.value } } })} />
          <input className={INPUT} value={s.brandSection.companyTagline} onChange={(e) => onChange({ ...config, sections: { ...s, brandSection: { ...s.brandSection, companyTagline: e.target.value } } })} />
          <textarea className={TEXTAREA} value={s.brandSection.companyDescription} onChange={(e) => onChange({ ...config, sections: { ...s, brandSection: { ...s.brandSection, companyDescription: e.target.value } } })} />
          <input className={INPUT} value={s.brandSection.websiteUrl} onChange={(e) => onChange({ ...config, sections: { ...s, brandSection: { ...s.brandSection, websiteUrl: e.target.value } } })} />
        </div>
      );
    case 'contact':
      return (
        <div className="grid gap-3">
          <h3 className="font-display text-xl text-burgundy">Contact Section</h3>
          <input className={INPUT} value={s.contact.heading} onChange={(e) => onChange({ ...config, sections: { ...s, contact: { ...s.contact, heading: e.target.value } } })} />
          <textarea className={TEXTAREA} value={s.contact.description} onChange={(e) => onChange({ ...config, sections: { ...s, contact: { ...s.contact, description: e.target.value } } })} />
          <input className={INPUT} value={s.contact.phone} onChange={(e) => onChange({ ...config, sections: { ...s, contact: { ...s.contact, phone: e.target.value } } })} />
          <input className={INPUT} value={s.contact.email} onChange={(e) => onChange({ ...config, sections: { ...s, contact: { ...s.contact, email: e.target.value } } })} />
          <input className={INPUT} value={s.contact.address} onChange={(e) => onChange({ ...config, sections: { ...s, contact: { ...s.contact, address: e.target.value } } })} />
        </div>
      );
    case 'enquiry':
      return (
        <div className="grid gap-3">
          <h3 className="font-display text-xl text-burgundy">Demo Request Section</h3>
          <input className={INPUT} value={s.enquiry.heading} onChange={(e) => onChange({ ...config, sections: { ...s, enquiry: { ...s.enquiry, heading: e.target.value } } })} />
          <textarea className={TEXTAREA} value={s.enquiry.description} onChange={(e) => onChange({ ...config, sections: { ...s, enquiry: { ...s.enquiry, description: e.target.value } } })} />
          <input className={INPUT} value={s.enquiry.submitButtonLabel} onChange={(e) => onChange({ ...config, sections: { ...s, enquiry: { ...s.enquiry, submitButtonLabel: e.target.value } } })} />
        </div>
      );
    case 'finalCta':
      return (
        <div className="grid gap-3">
          <h3 className="font-display text-xl text-burgundy">Final Call to Action</h3>
          <input className={INPUT} value={s.finalCta.heading} onChange={(e) => onChange({ ...config, sections: { ...s, finalCta: { ...s.finalCta, heading: e.target.value } } })} />
          <textarea className={TEXTAREA} value={s.finalCta.description} onChange={(e) => onChange({ ...config, sections: { ...s, finalCta: { ...s.finalCta, description: e.target.value } } })} />
          <div className="grid gap-2 sm:grid-cols-2">
            <input className={INPUT} value={s.finalCta.buttonLabel} onChange={(e) => onChange({ ...config, sections: { ...s, finalCta: { ...s.finalCta, buttonLabel: e.target.value } } })} />
            <input className={INPUT} value={s.finalCta.buttonHref} onChange={(e) => onChange({ ...config, sections: { ...s, finalCta: { ...s.finalCta, buttonHref: e.target.value } } })} />
          </div>
        </div>
      );
    case 'onboarding':
      return (
        <div className="grid gap-3">
          <h3 className="font-display text-xl text-burgundy">Business Onboarding Section</h3>
          <input className={INPUT} value={s.onboarding.heading} onChange={(e) => onChange({ ...config, sections: { ...s, onboarding: { ...s.onboarding, heading: e.target.value } } })} />
          <textarea className={TEXTAREA} value={s.onboarding.description} onChange={(e) => onChange({ ...config, sections: { ...s, onboarding: { ...s.onboarding, description: e.target.value } } })} />
          <input className={INPUT} value={s.onboarding.ctaLabel} onChange={(e) => onChange({ ...config, sections: { ...s, onboarding: { ...s.onboarding, ctaLabel: e.target.value } } })} />
        </div>
      );
    case 'ownerBenefits':
    case 'customerBenefits': {
      const group = s[target];
      return (
        <div className="grid gap-3">
          <h3 className="font-display text-xl text-burgundy">
            {target === 'ownerBenefits' ? 'Business Owner Benefits' : 'Customer Benefits'}
          </h3>
          <input className={INPUT} value={group.heading} onChange={(e) => onChange({ ...config, sections: { ...s, [target]: { ...group, heading: e.target.value } } })} />
          <input className={INPUT} value={group.subheading} onChange={(e) => onChange({ ...config, sections: { ...s, [target]: { ...group, subheading: e.target.value } } })} />
          {group.cards.map((c, i) => (
            <div key={c.id} className="grid gap-2 rounded-control border border-line bg-cream/30 p-3">
              <input className={INPUT} value={c.title} onChange={(e) => {
                const next = [...group.cards];
                next[i] = { ...c, title: e.target.value };
                onChange({ ...config, sections: { ...s, [target]: { ...group, cards: next } } });
              }} />
              <input className={INPUT} value={c.description} onChange={(e) => {
                const next = [...group.cards];
                next[i] = { ...c, description: e.target.value };
                onChange({ ...config, sections: { ...s, [target]: { ...group, cards: next } } });
              }} />
            </div>
          ))}
        </div>
      );
    }
    case 'valueStrip':
      return (
        <div className="grid gap-3">
          <h3 className="font-display text-xl text-burgundy">Product Value Strip</h3>
          {s.valueStrip.items.map((item, i) => (
            <input key={item.id} className={INPUT} value={item.label} onChange={(e) => {
              const next = [...s.valueStrip.items];
              next[i] = { ...item, label: e.target.value };
              onChange({ ...config, sections: { ...s, valueStrip: { ...s.valueStrip, items: next } } });
            }} />
          ))}
        </div>
      );
    case 'threeExperiences':
      return (
        <div className="grid gap-3">
          <h3 className="font-display text-xl text-burgundy">Three Connected Experiences</h3>
          <input className={INPUT} value={s.threeExperiences.heading} onChange={(e) => onChange({ ...config, sections: { ...s, threeExperiences: { ...s.threeExperiences, heading: e.target.value } } })} />
          <input className={INPUT} value={s.threeExperiences.subheading} onChange={(e) => onChange({ ...config, sections: { ...s, threeExperiences: { ...s.threeExperiences, subheading: e.target.value } } })} />
          {s.threeExperiences.cards.map((c, i) => (
            <div key={c.id} className="grid gap-2 rounded-control border border-line bg-cream/30 p-3">
              <input className={INPUT} value={c.title} onChange={(e) => {
                const next = [...s.threeExperiences.cards];
                next[i] = { ...c, title: e.target.value };
                onChange({ ...config, sections: { ...s, threeExperiences: { ...s.threeExperiences, cards: next } } });
              }} />
              <input className={INPUT} value={c.description} onChange={(e) => {
                const next = [...s.threeExperiences.cards];
                next[i] = { ...c, description: e.target.value };
                onChange({ ...config, sections: { ...s, threeExperiences: { ...s.threeExperiences, cards: next } } });
              }} />
            </div>
          ))}
        </div>
      );
    case 'whyBuildmart':
      return (
        <div className="grid gap-3">
          <h3 className="font-display text-xl text-burgundy">Why Choose BuildMart</h3>
          <input className={INPUT} value={s.whyBuildmart.heading} onChange={(e) => onChange({ ...config, sections: { ...s, whyBuildmart: { ...s.whyBuildmart, heading: e.target.value } } })} />
          <input className={INPUT} value={s.whyBuildmart.subheading} onChange={(e) => onChange({ ...config, sections: { ...s, whyBuildmart: { ...s.whyBuildmart, subheading: e.target.value } } })} />
          {s.whyBuildmart.points.map((pt, i) => (
            <div key={pt.id} className="grid gap-2 rounded-control border border-line bg-cream/30 p-3">
              <input className={INPUT} value={pt.title} onChange={(e) => {
                const next = [...s.whyBuildmart.points];
                next[i] = { ...pt, title: e.target.value };
                onChange({ ...config, sections: { ...s, whyBuildmart: { ...s.whyBuildmart, points: next } } });
              }} />
              <input className={INPUT} value={pt.description} onChange={(e) => {
                const next = [...s.whyBuildmart.points];
                next[i] = { ...pt, description: e.target.value };
                onChange({ ...config, sections: { ...s, whyBuildmart: { ...s.whyBuildmart, points: next } } });
              }} />
            </div>
          ))}
        </div>
      );
  }
}
