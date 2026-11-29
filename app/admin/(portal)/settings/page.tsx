import { PageHeader } from '@/components/owner/page-header';
import { PlatformSettingsDashboard } from '@/components/admin/platform-settings-dashboard';
import { AdminSettingsTabs } from '@/components/admin/settings-tabs';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getCmsAdminState } from '@/lib/services/cms';
import { countStoresPerTemplate, listGlobalTemplates } from '@/lib/services/storefront-appearance';
import { SettingForm } from './setting-form';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const supabase = await createSupabaseServerClient();
  const [{ data: rows }, cmsState, templates, storeCounts] = await Promise.all([
    supabase.from('platform_settings').select('key, value, updated_at').order('key'),
    getCmsAdminState(),
    listGlobalTemplates(),
    countStoresPerTemplate(),
  ]);

  const initial: Record<string, Record<string, unknown>> = {};
  const rawRows = (rows ?? []).map((r) => {
    const key = r.key as string;
    const val = (r.value as Record<string, unknown> | null) ?? {};
    initial[key] = val;
    return { key, value: val, updated_at: r.updated_at as string };
  });

  return (
    <div className="grid min-w-0 gap-6">
      <PageHeader
        eyebrow="Platform"
        title="Platform Settings"
        description="Manage Platform Branding, full Landing Page CMS, Storefront Templates library, and system policies."
      />
      <AdminSettingsTabs
        cmsState={cmsState}
        templates={templates}
        storeCounts={storeCounts}
        systemSettingsSlot={
          <PlatformSettingsDashboard initial={initial} rawRows={rawRows} advancedSlot={<SettingForm />} />
        }
      />
    </div>
  );
}
