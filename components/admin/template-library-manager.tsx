'use client';

import { useState, useTransition } from 'react';
import { CheckCircle2, Edit3, Eye, EyeOff, Lock, Monitor, Save, X } from 'lucide-react';
import { updateGlobalTemplateAction } from '@/app/admin/(portal)/settings/template-actions';
import { StorefrontPreviewModal } from '@/components/studio/storefront-preview-modal';
import type { TemplateDefinition, TemplateId } from '@/lib/themes/templates';

export function TemplateLibraryManager({
  templates,
  storeCounts,
}: {
  templates: TemplateDefinition[];
  storeCounts: Record<TemplateId, number>;
}) {
  const [editing, setEditing] = useState<TemplateDefinition | null>(null);
  const [previewTpl, setPreviewTpl] = useState<TemplateDefinition | null>(null);
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [previewImage, setPreviewImage] = useState('');
  const [allowCustomColors, setAllowCustomColors] = useState(true);
  const [displayOrder, setDisplayOrder] = useState(1);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const openEdit = (tpl: TemplateDefinition) => {
    setEditing(tpl);
    setName(tpl.name);
    setTagline(tpl.tagline);
    setDescription(tpl.description);
    setPreviewImage(tpl.previewImage);
    setAllowCustomColors(tpl.allowCustomColors);
    setDisplayOrder(tpl.displayOrder);
    setFeedback(null);
  };

  const toggleActive = (tpl: TemplateDefinition) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateGlobalTemplateAction(tpl.id, { isActive: !tpl.isActive });
      setFeedback(res);
    });
  };

  const saveEdit = () => {
    if (!editing) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await updateGlobalTemplateAction(editing.id, {
        name,
        tagline,
        description,
        previewImage,
        allowCustomColors,
        displayOrder,
      });
      setFeedback(res);
      if (res.ok) setEditing(null);
    });
  };

  return (
    <div className="grid min-w-0 gap-6">
      <div className="min-w-0 rounded-card border border-line bg-card p-4 shadow-xs sm:p-5">
        <h2 className="font-display text-xl text-burgundy">Global Storefront Template Library</h2>
        <p className="mt-1 text-xs text-ink-muted">
          Manage the eight approved storefront templates, display order, preview images, custom color permissions, and availability across all ZENTRO BuildMart stores. Royal Heritage is protected as the platform default.
        </p>
      </div>

      {feedback ? (
        <div
          className={`rounded-control border px-4 py-3 text-sm font-medium ${
            feedback.ok ? 'border-success/40 bg-success/10 text-success' : 'border-danger/40 bg-danger/10 text-danger'
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {templates.map((tpl) => (
          <div key={tpl.id} className="flex flex-col gap-3 rounded-card border border-line bg-card p-4 shadow-xs sm:flex-row">
            <div className="aspect-[16/10] w-full shrink-0 overflow-hidden rounded-control border border-line bg-cream sm:w-44">
              <img src={tpl.previewImage} alt={tpl.name} className="h-full w-full object-cover object-top" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] text-ink-muted">#{tpl.displayOrder} · {tpl.id}</span>
                {tpl.isDefault ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-burgundy px-2 py-0.5 text-[10px] font-bold text-cream">
                    <Lock className="h-2.5 w-2.5" /> Default
                  </span>
                ) : null}
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${tpl.isActive ? 'bg-success/15 text-success' : 'bg-ink-muted/15 text-ink-muted'}`}>
                  {tpl.isActive ? 'Active' : 'Disabled'}
                </span>
              </div>
              <h3 className="font-display text-base font-semibold text-ink">{tpl.name}</h3>
              <p className="text-ink-muted">{tpl.description}</p>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-ink-muted">
                <span>Fonts: {tpl.headingFont} / {tpl.bodyFont}</span>
                <span>Stores: <strong className="text-ink">{storeCounts[tpl.id] ?? 0}</strong></span>
                <span>Custom Colors: {tpl.allowCustomColors ? 'Allowed' : 'Locked'}</span>
              </div>
              <div className="mt-auto flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPreviewTpl(tpl)}
                  className="inline-flex items-center gap-1 rounded-control border border-burgundy/40 bg-card px-3 py-1.5 font-semibold text-burgundy hover:bg-burgundy hover:text-cream"
                >
                  <Monitor className="h-3.5 w-3.5" />
                  <span>Live Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(tpl)}
                  className="inline-flex items-center gap-1 rounded-control border border-line bg-cream px-3 py-1.5 font-semibold text-ink hover:border-burgundy"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>
                {!tpl.isDefault ? (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => toggleActive(tpl)}
                    className="inline-flex items-center gap-1 rounded-control border border-line bg-card px-3 py-1.5 font-semibold text-ink hover:border-burgundy disabled:opacity-50"
                  >
                    {tpl.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    <span>{tpl.isActive ? 'Disable' : 'Enable'}</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-1 text-[11px] text-success">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Protected Default
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div className="grid w-full max-w-lg gap-4 rounded-card border border-line bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl text-burgundy">Edit Template: {editing.id}</h3>
              <button type="button" onClick={() => setEditing(null)} className="rounded p-1 hover:bg-cream">
                <X className="h-5 w-5" />
              </button>
            </div>
            <label className="grid gap-1 text-xs">
              <span className="font-semibold text-ink">Display Name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} className="rounded-control border border-line bg-white px-3 py-2 text-sm text-ink" />
            </label>
            <label className="grid gap-1 text-xs">
              <span className="font-semibold text-ink">Tagline</span>
              <input value={tagline} onChange={(e) => setTagline(e.target.value)} className="rounded-control border border-line bg-white px-3 py-2 text-sm text-ink" />
            </label>
            <label className="grid gap-1 text-xs">
              <span className="font-semibold text-ink">Description</span>
              <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="rounded-control border border-line bg-white px-3 py-2 text-sm text-ink" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1 text-xs">
                <span className="font-semibold text-ink">Preview Image URL</span>
                <input value={previewImage} onChange={(e) => setPreviewImage(e.target.value)} className="rounded-control border border-line bg-white px-3 py-2 text-sm text-ink" />
              </label>
              <label className="grid gap-1 text-xs">
                <span className="font-semibold text-ink">Display Order</span>
                <input type="number" min={1} max={20} value={displayOrder} onChange={(e) => setDisplayOrder(Number(e.target.value) || 1)} className="rounded-control border border-line bg-white px-3 py-2 text-sm text-ink" />
              </label>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-ink">
              <input type="checkbox" checked={allowCustomColors} onChange={(e) => setAllowCustomColors(e.target.checked)} />
              <span>Allow Store Owners / Admins to customize palette colors</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-control border border-line px-4 py-2 text-xs font-semibold text-ink">
                Cancel
              </button>
              <button type="button" disabled={isPending} onClick={saveEdit} className="inline-flex items-center gap-1.5 rounded-control bg-burgundy px-4 py-2 text-xs font-semibold text-cream">
                <Save className="h-3.5 w-3.5" />
                <span>{isPending ? 'Saving...' : 'Save Template'}</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {previewTpl ? (
        <StorefrontPreviewModal
          open={Boolean(previewTpl)}
          onClose={() => setPreviewTpl(null)}
          templateId={previewTpl.id}
          paletteId={previewTpl.defaultPalette.id}
          scope="guest_and_dashboards"
          templates={templates}
          storeName="ZENTRO Sample Showroom"
        />
      ) : null}
    </div>
  );
}
