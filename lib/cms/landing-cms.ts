export type CmsSectionId =
  | 'hero'
  | 'valueStrip'
  | 'about'
  | 'problemsSolutions'
  | 'howItWorks'
  | 'threeExperiences'
  | 'features'
  | 'qrDemo'
  | 'industries'
  | 'ownerBenefits'
  | 'customerBenefits'
  | 'whyBuildmart'
  | 'brandSection'
  | 'onboarding'
  | 'pricing'
  | 'faq'
  | 'finalCta'
  | 'contact'
  | 'enquiry';

export interface CmsSectionOrderItem {
  id: CmsSectionId;
  label: string;
  visible: boolean;
  required?: boolean;
}

export interface CmsNavLink {
  id: string;
  label: string;
  href: string;
  visible: boolean;
}

export interface CmsProblemSolutionCard {
  id: string;
  problem: string;
  solution: string;
  icon: string;
}

export interface CmsHowItWorksStep {
  id: string;
  stepNumber: string;
  title: string;
  description: string;
  icon: string;
  imageUrl: string;
}

export interface CmsFeatureCard {
  id: string;
  title: string;
  description: string;
  icon: string;
  imageUrl: string;
  visible: boolean;
}

export interface CmsIndustryCard {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
}

export interface CmsBenefitCard {
  id: string;
  title: string;
  description: string;
  icon: string;
  imageUrl: string;
}

export interface CmsFaqItem {
  id: string;
  question: string;
  answer: string;
  enabled: boolean;
}

export interface PlatformCmsConfig {
  branding: {
    zentroBuildmartLogoUrl: string;
    zentroNetworksLogoUrl: string;
    platformName: string;
    platformTagline: string;
    faviconUrl: string;
    loginLogoUrl: string;
    loginWelcomeTitle: string;
    loginWelcomeSubtitle: string;
    footerLogoUrl: string;
    footerTagline: string;
    contactPhone: string;
    contactEmail: string;
    businessAddress: string;
    socialLinks: {
      website: string;
      linkedin: string;
      instagram: string;
      youtube: string;
    };
  };
  navbar: {
    links: CmsNavLink[];
    primaryCtaLabel: string;
    primaryCtaHref: string;
    secondaryCtaLabel: string;
    secondaryCtaHref: string;
  };
  sectionOrder: CmsSectionOrderItem[];
  sections: {
    hero: {
      badgeText: string;
      mainHeading: string;
      highlightedText: string;
      secondaryHeading: string;
      description1: string;
      description2: string;
      description3: string;
      bannerImageUrl: string;
      desktopBannerImageUrl: string;
      mobileBannerImageUrl: string;
      imagePosition: 'right' | 'left' | 'background';
      primaryButtonText: string;
      primaryButtonHref: string;
      secondaryButtonText: string;
      secondaryButtonHref: string;
    };
    valueStrip: {
      items: { id: string; label: string; icon: string }[];
    };
    about: {
      heading: string;
      description: string;
      supportingText: string;
      imageUrl: string;
      highlights: { id: string; title: string; description: string }[];
    };
    problemsSolutions: {
      heading: string;
      subheading: string;
      cards: CmsProblemSolutionCard[];
    };
    howItWorks: {
      heading: string;
      subheading: string;
      steps: CmsHowItWorksStep[];
    };
    threeExperiences: {
      heading: string;
      subheading: string;
      cards: { id: string; title: string; subtitle: string; description: string }[];
    };
    features: {
      heading: string;
      subheading: string;
      cards: CmsFeatureCard[];
    };
    qrDemo: {
      title: string;
      description: string;
      imageUrl: string;
      supportingContent: string;
      demoButtonText: string;
      demoHref: string;
    };
    industries: {
      heading: string;
      subheading: string;
      items: CmsIndustryCard[];
    };
    ownerBenefits: {
      heading: string;
      subheading: string;
      cards: CmsBenefitCard[];
    };
    customerBenefits: {
      heading: string;
      subheading: string;
      cards: CmsBenefitCard[];
    };
    whyBuildmart: {
      heading: string;
      subheading: string;
      points: { id: string; title: string; description: string }[];
    };
    brandSection: {
      companyName: string;
      companyTagline: string;
      companyDescription: string;
      companyLogoUrl: string;
      websiteUrl: string;
      supportingImageUrl: string;
    };
    onboarding: {
      heading: string;
      description: string;
      ctaLabel: string;
    };
    pricing: {
      heading: string;
      description: string;
      supportingText: string;
      ctaLabel: string;
    };
    faq: {
      heading: string;
      subheading: string;
      items: CmsFaqItem[];
    };
    finalCta: {
      heading: string;
      description: string;
      buttonLabel: string;
      buttonHref: string;
    };
    contact: {
      heading: string;
      description: string;
      phone: string;
      email: string;
      address: string;
    };
    enquiry: {
      heading: string;
      description: string;
      submitButtonLabel: string;
    };
    footer: {
      companyInfo: string;
      copyrightText: string;
      supportingText: string;
      quickLinks: { id: string; label: string; href: string }[];
    };
  };
}

export const DEFAULT_PLATFORM_CMS: PlatformCmsConfig = {
  branding: {
    zentroBuildmartLogoUrl: '',
    zentroNetworksLogoUrl: '',
    platformName: 'ZENTRO BuildMart',
    platformTagline: 'A Product by ZENTRO Networks',
    faviconUrl: '',
    loginLogoUrl: '',
    loginWelcomeTitle: 'Welcome to ZENTRO BuildMart',
    loginWelcomeSubtitle: 'Sign in to manage your showroom, orders, inventory and customer billing.',
    footerLogoUrl: '',
    footerTagline: 'Connect. Create. Conquer.',
    contactPhone: '+91 63813 37271',
    contactEmail: 'zentronetworks@gmail.com',
    businessAddress: 'Chennai, Tamil Nadu, India',
    socialLinks: {
      website: 'https://zentronetworks.example',
      linkedin: '',
      instagram: '',
      youtube: '',
    },
  },
  navbar: {
    links: [
      { id: 'home', label: 'Home', href: '#home', visible: true },
      { id: 'about', label: 'About Product', href: '#about', visible: true },
      { id: 'how-it-works', label: 'How It Works', href: '#how-it-works', visible: true },
      { id: 'features', label: 'Features', href: '#features', visible: true },
      { id: 'solutions', label: 'Business Solutions', href: '#solutions', visible: true },
      { id: 'why-buildmart', label: 'Why BuildMart', href: '#why-buildmart', visible: true },
      { id: 'faq', label: 'FAQ', href: '#faq', visible: true },
      { id: 'contact-us', label: 'Contact Us', href: '#contact-us', visible: true },
    ],
    primaryCtaLabel: 'Request Demo',
    primaryCtaHref: '#enquiry',
    secondaryCtaLabel: 'Live Showroom',
    secondaryCtaHref: '/store/zentro-buildmart-showroom',
  },
  sectionOrder: [
    { id: 'hero', label: 'Hero Banner', visible: true, required: true },
    { id: 'valueStrip', label: 'Product Value Strip', visible: true },
    { id: 'about', label: 'About BuildMart', visible: true },
    { id: 'problemsSolutions', label: 'Problems & Solutions', visible: true },
    { id: 'howItWorks', label: 'How It Works', visible: true },
    { id: 'threeExperiences', label: 'Three Connected Experiences', visible: true },
    { id: 'features', label: 'Platform Features', visible: true },
    { id: 'qrDemo', label: 'QR Shopping Experience', visible: true },
    { id: 'industries', label: 'Industries We Serve', visible: true },
    { id: 'ownerBenefits', label: 'Benefits for Business Owners', visible: true },
    { id: 'customerBenefits', label: 'Benefits for Customers', visible: true },
    { id: 'whyBuildmart', label: 'Why Choose BuildMart', visible: true },
    { id: 'brandSection', label: 'About ZENTRO Networks', visible: true },
    { id: 'onboarding', label: 'Business Onboarding', visible: true },
    { id: 'pricing', label: 'Subscription Pricing', visible: true },
    { id: 'faq', label: 'Frequently Asked Questions', visible: true },
    { id: 'finalCta', label: 'Final Call to Action', visible: true },
    { id: 'contact', label: 'Direct Contact Us', visible: true },
    { id: 'enquiry', label: 'Demo Request Form', visible: true, required: true },
  ],
  sections: {
    hero: {
      badgeText: 'A PRODUCT BY ZENTRO NETWORKS',
      mainHeading: 'Transform Your Showroom.',
      highlightedText: 'Redefine the Shopping Experience.',
      secondaryHeading: 'One Scan. Endless Possibilities.',
      description1:
        'ZENTRO BuildMart is an intelligent digital retail platform designed exclusively for construction material retailers, tile showrooms, sanitaryware stores, steel door dealers, plumbing suppliers and home improvement businesses.',
      description2:
        'From scanning a QR code to exploring products, comparing specifications, building a cart and completing a purchase, BuildMart brings your entire showroom into your customer’s hands.',
      description3:
        'Empower your customers with smarter shopping experiences and your business with centralized digital operations — all within one connected platform.',
      bannerImageUrl: '',
      desktopBannerImageUrl: '',
      mobileBannerImageUrl: '',
      imagePosition: 'right',
      primaryButtonText: 'Explore Live Showroom',
      primaryButtonHref: '/store/zentro-buildmart-showroom',
      secondaryButtonText: 'Request Business Demo',
      secondaryButtonHref: '#enquiry',
    },
    valueStrip: {
      items: [
        { id: 'v1', label: 'QR In-Store Discovery', icon: 'QrCode' },
        { id: 'v2', label: 'GST-Compliant Billing', icon: 'Receipt' },
        { id: 'v3', label: 'Real-Time Stock Sync', icon: 'PackageCheck' },
        { id: 'v4', label: 'Multi-Store Ready', icon: 'Store' },
      ],
    },
    about: {
      heading: 'Built for Modern Construction & Tile Showrooms',
      description:
        'ZENTRO BuildMart bridges the gap between physical showroom displays and instant mobile self-service.',
      supportingText:
        'Every display rack, tile sample, and sanitaryware fixture becomes an interactive digital catalogue entry.',
      imageUrl: '',
      highlights: [
        { id: 'a1', title: 'Zero App Download', description: 'Customers scan a QR code and browse immediately in any mobile browser.' },
        { id: 'a2', title: 'Complete Back-Office', description: 'Inventory, POS billing, quotations, suppliers, and credit ledgers unified.' },
      ],
    },
    problemsSolutions: {
      heading: 'Solving Everyday Showroom Bottlenecks',
      subheading: 'Replace manual price books and scattered spreadsheets with one connected system.',
      cards: [
        {
          id: 'ps1',
          problem: 'Customers wait for staff to check prices and stock',
          solution: 'Instant QR scan reveals live prices, variants, and stock availability.',
          icon: 'Clock',
        },
        {
          id: 'ps2',
          problem: 'Manual tile area calculations cause ordering errors',
          solution: 'Built-in Tile Calculator computes boxes, wastage, and estimated cost.',
          icon: 'Calculator',
        },
        {
          id: 'ps3',
          problem: 'Disconnected POS, quotations, and supplier records',
          solution: 'Unified owner dashboard syncs POS, online orders, and GST invoices.',
          icon: 'Layers',
        },
      ],
    },
    howItWorks: {
      heading: 'How ZENTRO BuildMart Works',
      subheading: 'Four simple steps from physical display to completed sale.',
      steps: [
        { id: 'h1', stepNumber: '01', title: 'Scan Showroom QR', description: 'Customer scans your store or product QR code.', icon: 'QrCode', imageUrl: '' },
        { id: 'h2', stepNumber: '02', title: 'Explore & Compare', description: 'Browse variants, compare specs, and calculate tile boxes.', icon: 'Smartphone', imageUrl: '' },
        { id: 'h3', stepNumber: '03', title: 'Build Cart or Quote', description: 'Checkout online, pay cash at counter, or request a formal quote.', icon: 'ShoppingCart', imageUrl: '' },
        { id: 'h4', stepNumber: '04', title: 'Fulfil & Track', description: 'Owner manages POS, GST invoice, stock, and delivery in real time.', icon: 'CheckCircle2', imageUrl: '' },
      ],
    },
    threeExperiences: {
      heading: 'Three Connected Experiences',
      subheading: 'Dedicated portals for customers, store owners, and platform administrators.',
      cards: [
        { id: 't1', title: 'Guest Storefront', subtitle: 'Mobile-First QR Shopping', description: 'Fast browsing, Tamil/English support, Room Visualizer, and checkout.' },
        { id: 't2', title: 'Store Owner Portal', subtitle: 'POS, Inventory & Billing', description: 'Manage products, stock batches, GST invoices, suppliers, and staff.' },
        { id: 't3', title: 'Super Admin Portal', subtitle: 'Multi-Tenant Governance', description: 'Onboard stores, manage plans, feature flags, add-ons, and analytics.' },
      ],
    },
    features: {
      heading: 'Everything Your Showroom Needs',
      subheading: 'Modular capabilities tailored to your store plan.',
      cards: [
        { id: 'f1', title: 'POS & GST Billing', description: 'Fast counter billing with thermal & A4 PDF invoices.', icon: 'Receipt', imageUrl: '', visible: true },
        { id: 'f2', title: 'AI Room Visualizer', description: 'Preview floor & wall tiles in realistic room scenes.', icon: 'Sparkles', imageUrl: '', visible: true },
        { id: 'f3', title: 'Tile & Area Calculator', description: 'Accurate box counts with configurable wastage.', icon: 'Calculator', imageUrl: '', visible: true },
        { id: 'f4', title: 'Quotations & Credit Ledger', description: 'Share branded PDF quotes and track customer credit.', icon: 'FileText', imageUrl: '', visible: true },
      ],
    },
    qrDemo: {
      title: 'Experience QR-First Showroom Shopping',
      description: 'Let walk-in customers scan any display and explore full specifications, pricing, and room previews on their own phone.',
      imageUrl: '',
      supportingContent: 'Works on every smartphone browser with no app installation required.',
      demoButtonText: 'Open Live Demo Store',
      demoHref: '/store/zentro-buildmart-showroom',
    },
    industries: {
      heading: 'Industries We Serve',
      subheading: 'Purpose-built workflows for construction and home improvement retail.',
      items: [
        { id: 'i1', name: 'Tiles & Marbles', description: 'Shade batches, box coverage, and room visualization.', imageUrl: '' },
        { id: 'i2', name: 'Sanitaryware & Bath', description: 'Variant comparisons, model SKUs, and quotations.', imageUrl: '' },
        { id: 'i3', name: 'Steel Doors & Hardware', description: 'Custom dimensions, finish options, and credit billing.', imageUrl: '' },
        { id: 'i4', name: 'Plumbing & Electrical', description: 'High-SKU catalogues with barcode & POS speed.', imageUrl: '' },
      ],
    },
    ownerBenefits: {
      heading: 'Built to Grow Store Profitability',
      subheading: 'Save staff hours and eliminate manual billing mistakes.',
      cards: [
        { id: 'ob1', title: 'Faster Counter Checkout', description: 'Reduce billing queues with barcode & image-assisted POS.', icon: 'Zap', imageUrl: '' },
        { id: 'ob2', title: 'Accurate Stock Control', description: 'Track reserved, damaged, and batch-level inventory.', icon: 'Boxes', imageUrl: '' },
      ],
    },
    customerBenefits: {
      heading: 'A Smarter Experience for Every Buyer',
      subheading: 'Give homeowners, contractors, and architects clarity at their fingertips.',
      cards: [
        { id: 'cb1', title: 'Transparent Pricing', description: 'Clear per-box and per-unit pricing with GST.', icon: 'BadgeCheck', imageUrl: '' },
        { id: 'cb2', title: 'Bilingual Interface', description: 'Switch effortlessly between English and Tamil (தமிழ்).', icon: 'Languages', imageUrl: '' },
      ],
    },
    whyBuildmart: {
      heading: 'Why Choose ZENTRO BuildMart?',
      subheading: 'Engineered specifically for Indian construction retail.',
      points: [
        { id: 'w1', title: 'Multi-Tenant Isolation', description: 'Every store gets its own logo, catalogue, domain path, and isolated data.' },
        { id: 'w2', title: 'GST & Indian Currency Native', description: 'Built-in HSN codes, GST slabs, and INR formatting.' },
      ],
    },
    brandSection: {
      companyName: 'ZENTRO Networks',
      companyTagline: 'Connect. Create. Conquer.',
      companyDescription:
        'ZENTRO Networks builds reliable, scalable vertical SaaS platforms for modern Indian retail and enterprise commerce.',
      companyLogoUrl: '',
      websiteUrl: 'https://zentronetworks.example',
      supportingImageUrl: '',
    },
    onboarding: {
      heading: 'Go Live in Days, Not Months',
      description: 'Guided 8-step store onboarding with catalogue import, GST setup, and instant QR generation.',
      ctaLabel: 'Book Guided Onboarding',
    },
    pricing: {
      heading: 'Transparent Plans for Every Showroom Size',
      description: 'Choose monthly or annual billing. Scale capacity and optional modules anytime.',
      supportingText: 'All plans include Essential Core Features, secure hosting, and GST-ready billing.',
      ctaLabel: 'Request Demo for This Plan',
    },
    faq: {
      heading: 'Frequently Asked Questions',
      subheading: 'Everything you need to know before launching your digital showroom.',
      items: [
        {
          id: 'faq1',
          question: 'What is ZENTRO BuildMart?',
          answer:
            'ZENTRO BuildMart is a digital retail management platform designed by ZENTRO Networks for construction material showrooms, tile retailers, sanitaryware stores and home improvement businesses.',
          enabled: true,
        },
        {
          id: 'faq2',
          question: 'How does QR-based shopping work?',
          answer:
            'Customers scan the shop’s unique QR code using their smartphone and access its digital storefront. They can explore available products and complete supported shopping activities directly through their browser.',
          enabled: true,
        },
        {
          id: 'faq3',
          question: 'Do customers need to install an application?',
          answer:
            'No. Customers can access the digital storefront through a supported mobile web browser without downloading any mobile app.',
          enabled: true,
        },
        {
          id: 'faq4',
          question: 'Can every shop have its own catalogue and branding?',
          answer:
            'Yes. Each configured shop has its own logo, storefront, product catalogue, pricing, inventory and branded PDF invoices.',
          enabled: true,
        },
        {
          id: 'faq5',
          question: 'Does BuildMart support both cash and online payments?',
          answer:
            'Yes. Store owners can accept cash at the counter, store credit for approved buyers, or online payments where enabled.',
          enabled: true,
        },
      ],
    },
    finalCta: {
      heading: 'Ready to Digitize Your Showroom?',
      description: 'Schedule a personalized walkthrough with the ZENTRO Networks team.',
      buttonLabel: 'Schedule Your Demo',
      buttonHref: '#enquiry',
    },
    contact: {
      heading: 'Talk Directly With Our Team',
      description: 'Questions about multi-store setups, custom integrations, or pricing? Reach out anytime.',
      phone: '+91 63813 37271',
      email: 'zentronetworks@gmail.com',
      address: 'Chennai, Tamil Nadu, India',
    },
    enquiry: {
      heading: 'Request a Business Demo',
      description: 'Share your showroom details and our onboarding specialist will contact you.',
      submitButtonLabel: 'Submit Demo Request',
    },
    footer: {
      companyInfo:
        'Connecting physical showrooms with intelligent digital retail experiences. Purpose-built for tiles, sanitaryware, steel doors, plumbing and construction materials.',
      copyrightText: 'ZENTRO BuildMart — A Product by ZENTRO Networks. All rights reserved.',
      supportingText: 'Powered by ZENTRO Networks',
      quickLinks: [
        { id: 'ql1', label: 'About Product', href: '#about' },
        { id: 'ql2', label: 'Features', href: '#features' },
        { id: 'ql3', label: 'Pricing', href: '#solutions' },
        { id: 'ql4', label: 'FAQ', href: '#faq' },
        { id: 'ql5', label: 'Request Demo', href: '#enquiry' },
      ],
    },
  },
};

export function mergeWithDefaultCms(raw: unknown): PlatformCmsConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_PLATFORM_CMS;
  const r = raw as Partial<PlatformCmsConfig>;
  return {
    branding: {
      ...DEFAULT_PLATFORM_CMS.branding,
      ...(r.branding ?? {}),
      socialLinks: {
        ...DEFAULT_PLATFORM_CMS.branding.socialLinks,
        ...(r.branding?.socialLinks ?? {}),
      },
    },
    navbar: {
      ...DEFAULT_PLATFORM_CMS.navbar,
      ...(r.navbar ?? {}),
      links: Array.isArray(r.navbar?.links) && r.navbar.links.length > 0 ? r.navbar.links : DEFAULT_PLATFORM_CMS.navbar.links,
    },
    sectionOrder:
      Array.isArray(r.sectionOrder) && r.sectionOrder.length > 0
        ? r.sectionOrder
        : DEFAULT_PLATFORM_CMS.sectionOrder,
    sections: {
      hero: { ...DEFAULT_PLATFORM_CMS.sections.hero, ...(r.sections?.hero ?? {}) },
      valueStrip: { ...DEFAULT_PLATFORM_CMS.sections.valueStrip, ...(r.sections?.valueStrip ?? {}) },
      about: { ...DEFAULT_PLATFORM_CMS.sections.about, ...(r.sections?.about ?? {}) },
      problemsSolutions: { ...DEFAULT_PLATFORM_CMS.sections.problemsSolutions, ...(r.sections?.problemsSolutions ?? {}) },
      howItWorks: { ...DEFAULT_PLATFORM_CMS.sections.howItWorks, ...(r.sections?.howItWorks ?? {}) },
      threeExperiences: { ...DEFAULT_PLATFORM_CMS.sections.threeExperiences, ...(r.sections?.threeExperiences ?? {}) },
      features: { ...DEFAULT_PLATFORM_CMS.sections.features, ...(r.sections?.features ?? {}) },
      qrDemo: { ...DEFAULT_PLATFORM_CMS.sections.qrDemo, ...(r.sections?.qrDemo ?? {}) },
      industries: { ...DEFAULT_PLATFORM_CMS.sections.industries, ...(r.sections?.industries ?? {}) },
      ownerBenefits: { ...DEFAULT_PLATFORM_CMS.sections.ownerBenefits, ...(r.sections?.ownerBenefits ?? {}) },
      customerBenefits: { ...DEFAULT_PLATFORM_CMS.sections.customerBenefits, ...(r.sections?.customerBenefits ?? {}) },
      whyBuildmart: { ...DEFAULT_PLATFORM_CMS.sections.whyBuildmart, ...(r.sections?.whyBuildmart ?? {}) },
      brandSection: { ...DEFAULT_PLATFORM_CMS.sections.brandSection, ...(r.sections?.brandSection ?? {}) },
      onboarding: { ...DEFAULT_PLATFORM_CMS.sections.onboarding, ...(r.sections?.onboarding ?? {}) },
      pricing: { ...DEFAULT_PLATFORM_CMS.sections.pricing, ...(r.sections?.pricing ?? {}) },
      faq: { ...DEFAULT_PLATFORM_CMS.sections.faq, ...(r.sections?.faq ?? {}) },
      finalCta: { ...DEFAULT_PLATFORM_CMS.sections.finalCta, ...(r.sections?.finalCta ?? {}) },
      contact: { ...DEFAULT_PLATFORM_CMS.sections.contact, ...(r.sections?.contact ?? {}) },
      enquiry: { ...DEFAULT_PLATFORM_CMS.sections.enquiry, ...(r.sections?.enquiry ?? {}) },
      footer: { ...DEFAULT_PLATFORM_CMS.sections.footer, ...(r.sections?.footer ?? {}) },
    },
  };
}
