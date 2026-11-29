'use client';

import { useState } from 'react';
import { Palette, LayoutTemplate, Sliders, Paintbrush } from 'lucide-react';
import type { CmsAdminState } from '@/lib/services/cms';
import { CmsStudio } from '@/components/admin/cms-studio';
import { TemplateLibraryManager } from '@/components/admin/template-library-manager';
import type { TemplateDefinition, TemplateId } from '@/lib/themes/templates';

export function AdminSettingsTabs({
  cmsState,
  templates,
  storeCounts,
  systemSettingsSlot,
}: {
  cmsState: CmsAdminState;
  templates: TemplateDefinition[];
  storeCounts: Record<TemplateId, number>;
  systemSettingsSlot: React.ReactNode;
}) {
  const [tab, setTab] = useState<'branding' | 'landing' | 'templates' | 'system'>('branding');

  const tabClass = (active: boolean) =>
    `inline-flex items-center gap-2 rounded-control px-4 py-2.5 text-sm font-semibold transition-colors ${
      active
        ? 'bg-burgundy text-cream shadow-xs'
        : 'border border-line bg-card text-ink hover:bg-cream'
    }`;

  return (
    <div className="grid min-w-0 gap-6">
      <nav aria-label="Admin Settings Sections" className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setTab('branding')} className={tabClass(tab === 'branding')}>
          <Palette className="h-4 w-4" />
          <span>Platform Branding</span>
        </button>
        <button type="button" onClick={() => setTab('landing')} className={tabClass(tab === 'landing')}>
          <LayoutTemplate className="h-4 w-4" />
          <span>Landing Page Management</span>
        </button>
        <button type="button" onClick={() => setTab('templates')} className={tabClass(tab === 'templates')}>
          <Paintbrush className="h-4 w-4" />
          <span>Storefront Templates</span>
        </button>
        <button type="button" onClick={() => setTab('system')} className={tabClass(tab === 'system')}>
          <Sliders className="h-4 w-4" />
          <span>System &amp; Policies</span>
        </button>
      </nav>

      {tab === 'branding' ? <CmsStudio initialState={cmsState} mode="branding" /> : null}
      {tab === 'landing' ? <CmsStudio initialState={cmsState} mode="landing" /> : null}
      {tab === 'templates' ? <TemplateLibraryManager templates={templates} storeCounts={storeCounts} /> : null}
      {tab === 'system' ? systemSettingsSlot : null}
    </div>
  );
}
