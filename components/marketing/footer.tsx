import Link from 'next/link';
import { ZentroLogo } from '@/components/ui/zentro-logo';
import type { PlatformCmsConfig } from '@/lib/cms/landing-cms';

export function MarketingFooter({ cms }: { cms?: PlatformCmsConfig }) {
  const currentYear = new Date().getFullYear();
  const logoUrl = cms?.branding.footerLogoUrl || cms?.branding.zentroBuildmartLogoUrl;
  const platformName = cms?.branding.platformName || 'ZENTRO BuildMart';
  const platformTagline = cms?.branding.platformTagline || 'A Product by ZENTRO Networks';
  const companyInfo =
    cms?.sections.footer.companyInfo ||
    'Connecting physical showrooms with intelligent digital retail experiences. Purpose-built for tiles, sanitaryware, steel doors, plumbing and construction materials.';
  const phone = cms?.branding.contactPhone || '+91 63813 37271';
  const email = cms?.branding.contactEmail || 'zentronetworks@gmail.com';
  const tagline = cms?.branding.footerTagline || 'Connect. Create. Conquer.';

  return (
    <footer className="border-t border-[#C9A45C]/20 bg-[#45081C] text-[#FFF4E6] pt-16 pb-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Main 4-column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-[#C9A45C]/15">
          
          {/* Brand Bio */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            <Link href="#home" className="flex items-center gap-3 group">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUrl} alt={platformName} className="h-10 w-10 rounded-lg bg-white/10 object-contain p-0.5 shadow-md" />
              ) : (
                <ZentroLogo size={40} className="rounded-lg shadow-md" />
              )}
              <div className="flex flex-col">
                <span className="font-display text-lg font-bold tracking-tight text-[#FFF4E6]">
                  {platformName}
                </span>
                <span className="text-[10px] font-semibold tracking-wider uppercase text-[#C9A45C]">
                  {platformTagline}
                </span>
              </div>
            </Link>

            <p className="mt-2 text-xs text-[#FFF4E6]/75 leading-relaxed max-w-sm">
              {companyInfo}
            </p>

            <div className="mt-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#C9A45C]">
                Direct Contact
              </span>
              <div className="mt-1 flex flex-col gap-1 text-xs text-[#FFF4E6]/85">
                <a href={`tel:${phone.replace(/[^+\d]/g, '')}`} className="hover:text-[#C9A45C] transition-colors">
                  {phone}
                </a>
                <a href={`mailto:${email}`} className="hover:text-[#C9A45C] transition-colors">
                  {email}
                </a>
              </div>
            </div>

            <div className="mt-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#C9A45C]">
                Brand Tagline
              </span>
              <p className="font-display text-sm font-bold text-[#FFF4E6] mt-0.5">
                {tagline}
              </p>
            </div>
          </div>

          {/* Col 1: Product */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#C9A45C]">
              Product
            </h4>
            <ul className="mt-4 space-y-2.5 text-xs text-[#FFF4E6]/80">
              <li>
                <a href="#about" className="hover:text-[#C9A45C] transition-colors">
                  About BuildMart
                </a>
              </li>
              <li>
                <a href="#features" className="hover:text-[#C9A45C] transition-colors">
                  Features
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-[#C9A45C] transition-colors">
                  How It Works
                </a>
              </li>
              <li>
                <Link href="/store/zentro-buildmart-showroom" className="hover:text-[#C9A45C] transition-colors">
                  Live Showroom Demo
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 2: Business Solutions */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#C9A45C]">
              Business Solutions
            </h4>
            <ul className="mt-4 space-y-2.5 text-xs text-[#FFF4E6]/80">
              <li>
                <a href="#solutions" className="hover:text-[#C9A45C] transition-colors">
                  Tile Showrooms
                </a>
              </li>
              <li>
                <a href="#solutions" className="hover:text-[#C9A45C] transition-colors">
                  Sanitaryware Stores
                </a>
              </li>
              <li>
                <a href="#solutions" className="hover:text-[#C9A45C] transition-colors">
                  Steel Door Dealers
                </a>
              </li>
              <li>
                <a href="#solutions" className="hover:text-[#C9A45C] transition-colors">
                  Construction Retailers
                </a>
              </li>
              <li>
                <a href="#solutions" className="hover:text-[#C9A45C] transition-colors">
                  Home Improvement Businesses
                </a>
              </li>
            </ul>
          </div>

          {/* Col 3: Access & Company */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#C9A45C]">
              Portals & Access
            </h4>
            <ul className="mt-4 space-y-2.5 text-xs text-[#FFF4E6]/80">
              <li>
                <Link href="/owner/login" className="hover:text-[#C9A45C] transition-colors">
                  Store Owner Login
                </Link>
              </li>
              <li>
                <Link href="/admin/login" className="hover:text-[#C9A45C] transition-colors">
                  Admin Login
                </Link>
              </li>
              <li>
                <Link href="/store/zentro-buildmart-showroom" className="hover:text-[#C9A45C] transition-colors">
                  Guest Demo Store
                </Link>
              </li>
              <li>
                <a href="#contact" className="hover:text-[#C9A45C] transition-colors">
                  Request a Demo
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-[#C9A45C] transition-colors">
                  FAQ
                </a>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#FFF4E6]/60">
          <p>
            © {currentYear} ZENTRO Networks. All rights reserved. ZENTRO BuildMart is a product by ZENTRO Networks.
          </p>
          <div className="flex items-center gap-6">
            <span className="font-semibold text-[#C9A45C]">Connect. Create. Conquer.</span>
          </div>
        </div>

      </div>
    </footer>
  );
}
