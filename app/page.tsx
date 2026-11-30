import type { Metadata } from 'next';
import { MarketingNavbar } from '@/components/marketing/navbar';
import { MarketingHero } from '@/components/marketing/hero';
import { MarketingValueStrip } from '@/components/marketing/value-strip';
import { MarketingAbout } from '@/components/marketing/about';
import { MarketingProblemsSolutions } from '@/components/marketing/problems-solutions';
import { MarketingHowItWorks } from '@/components/marketing/how-it-works';
import { MarketingThreeExperiences } from '@/components/marketing/three-experiences';
import { MarketingFeaturesShowcase } from '@/components/marketing/features-showcase';
import { MarketingQrDemo } from '@/components/marketing/qr-demo';
import { MarketingIndustries } from '@/components/marketing/industries';
import { MarketingOwnerBenefits } from '@/components/marketing/owner-benefits';
import { MarketingCustomerBenefits } from '@/components/marketing/customer-benefits';
import { MarketingWhyBuildMart } from '@/components/marketing/why-buildmart';
import { MarketingBrandSection } from '@/components/marketing/brand-section';
import { MarketingOnboarding } from '@/components/marketing/onboarding';
import { MarketingPricingSolutions } from '@/components/marketing/pricing-solutions';
import { MarketingFaq } from '@/components/marketing/faq';
import { MarketingFinalCta } from '@/components/marketing/final-cta';
import { MarketingContactSection } from '@/components/marketing/contact-section';
import { MarketingEnquiryForm } from '@/components/marketing/enquiry-form';
import { MarketingFooter } from '@/components/marketing/footer';
import { Phone } from 'lucide-react';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getPlanExtendedConfig } from '@/lib/services/addons-and-limits';
import { getCmsAdminState, getPublishedCmsConfig } from '@/lib/services/cms';
import { getAdminContext } from '@/lib/services/admin';
import { mergeWithDefaultCms, type CmsSectionId, type PlatformCmsConfig } from '@/lib/cms/landing-cms';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import type { PublicSubscriptionPlan } from '@/components/marketing/pricing-solutions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'ZENTRO BuildMart | Smart QR Retail & Digital Showroom Platform by ZENTRO Networks',
  description:
    'Transform your construction material showroom with ZENTRO BuildMart, a QR-powered digital retail platform by ZENTRO Networks. Explore smart catalogues, inventory management, order management and connected shopping experiences.',
  openGraph: {
    title: 'ZENTRO BuildMart | Smart QR Retail & Digital Showroom Platform',
    description:
      'Transform your construction material showroom with ZENTRO BuildMart, a QR-powered digital retail platform by ZENTRO Networks.',
    type: 'website',
    images: ['/images/showroom-hero.webp'],
  },
};

export default async function PlatformHome({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string; live?: string }>;
}) {
  const sp = await searchParams;
  const admin = sp.preview === 'cms' ? await getAdminContext() : null;
  const isDraftPreview = sp.preview === 'cms' && Boolean(admin);

  let cms: PlatformCmsConfig;
  if (isDraftPreview && sp.live === '1' && admin) {
    const sb = createSupabaseAdminClient();
    const { data: eph } = await sb
      .from('platform_settings')
      .select('value')
      .eq('key', `cms_ephemeral_preview_${admin.userId}`)
      .maybeSingle();
    cms = eph?.value ? mergeWithDefaultCms(eph.value as Partial<PlatformCmsConfig>) : (await getCmsAdminState()).draft;
  } else {
    cms = isDraftPreview ? (await getCmsAdminState()).draft : await getPublishedCmsConfig();
  }

  let activePlans: PublicSubscriptionPlan[] = [];
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('subscription_plans')
      .select('id, code, name, description, billing_interval, price_paise, max_products, products_unlimited, max_users, users_unlimited, features')
      .eq('is_active', true)
      .order('price_paise', { ascending: true });
    const rawPlans = (data ?? []) as PublicSubscriptionPlan[];
    activePlans = await Promise.all(
      rawPlans.map(async (plan) => {
        const ext = await getPlanExtendedConfig(plan);
        return {
          ...plan,
          monthly_price_paise: ext.monthlyPricePaise,
          yearly_price_paise: ext.yearlyPricePaise,
          storage_mb: ext.resourceLimits.storage_mb ?? null,
          ai_visualizations_monthly: ext.serviceLimits.ai_visualizations_monthly ?? null,
        };
      }),
    );
  } catch {
    activePlans = [];
  }

  const sectionMap: Record<CmsSectionId, React.ReactNode> = {
    hero: <MarketingHero cms={cms} />,
    valueStrip: <MarketingValueStrip />,
    about: <MarketingAbout cms={cms} />,
    problemsSolutions: <MarketingProblemsSolutions />,
    howItWorks: <MarketingHowItWorks />,
    threeExperiences: <MarketingThreeExperiences />,
    features: <MarketingFeaturesShowcase />,
    qrDemo: <MarketingQrDemo />,
    industries: <MarketingIndustries />,
    ownerBenefits: <MarketingOwnerBenefits />,
    customerBenefits: <MarketingCustomerBenefits />,
    whyBuildmart: <MarketingWhyBuildMart />,
    brandSection: <MarketingBrandSection />,
    onboarding: <MarketingOnboarding />,
    pricing: <MarketingPricingSolutions plans={activePlans} />,
    faq: <MarketingFaq cms={cms} />,
    finalCta: <MarketingFinalCta cms={cms} />,
    contact: <MarketingContactSection cms={cms} />,
    enquiry: <MarketingEnquiryForm plans={activePlans} previewMode={isDraftPreview} />,
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-[#FFF4E6] text-[#3B2529] selection:bg-[#C9A45C] selection:text-[#45081C]">
      {isDraftPreview ? (
        <div className="bg-gold px-4 py-1.5 text-center text-xs font-bold text-burgundy-deep">
          CMS Draft Preview Mode — Only visible to signed-in Super Admins
        </div>
      ) : null}

      {/* SECTION 1: Premium Navigation Bar */}
      <MarketingNavbar cms={cms} />

      {/* Main Content Area (ordered & visibility-controlled by CMS) */}
      <main>
        {cms.sectionOrder
          .filter((s) => s.visible || s.required)
          .map((s) => (
            <div key={s.id}>{sectionMap[s.id]}</div>
          ))}
      </main>

      {/* Floating Direct Call CTA */}
      <a
        href={`tel:${cms.branding.contactPhone.replace(/[^+\d]/g, '')}`}
        aria-label={`Call ${cms.branding.platformName} at ${cms.branding.contactPhone}`}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full border border-[#C9A45C] bg-[#6A0D2A] px-4 py-3 text-xs font-bold text-[#FFF4E6] shadow-xl transition hover:scale-105 hover:bg-[#45081C]"
      >
        <Phone className="h-4 w-4 text-[#C9A45C]" />
        <span className="hidden sm:inline">{cms.branding.contactPhone}</span>
      </a>

      {/* SECTION 21: Premium Footer */}
      <MarketingFooter cms={cms} />
    </div>
  );
}
