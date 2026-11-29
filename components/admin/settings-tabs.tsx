'use client';

import { useState } from 'react';
import { Palette, LayoutTemplate, Sliders } from 'lucide-react';
import type { CmsAdminState } from '@/lib/services/cms';
import { CmsStudio } from '@/components/admin/cms-studio';

export function AdminSettingsTabs({
  cmsState,
  systemSettingsSlot,
}: {
  cmsState: CmsAdminState;
  systemSettingsSlot: React.ReactNode;
}) {
  const [tab, setTab] = useState<'branding' | 'landing' | 'system'>('branding');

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
        <button type="button" onClick={() => setTab('system')} className={tabClass(tab === 'system')}>
          <Sliders className="h-4 w-4" />
          <span>System &amp; Policies</span>
        </button>
      </nav>

      {tab === 'branding' ? <CmsStudio initialState={cmsState} mode="branding" /> : null}
      {tab === 'landing' ? <CmsStudio initialState={cmsState} mode="landing" /> : null}
      {tab === 'system' ? systemSettingsSlot : null}
    </div>
  );
}
