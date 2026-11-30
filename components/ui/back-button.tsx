'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

const HISTORY_KEY = 'zb_nav_history_v1';

function portalScope(pathname: string): string {
  if (pathname.startsWith('/admin')) return '/admin';
  if (pathname.startsWith('/owner')) return '/owner';
  const storeMatch = pathname.match(/^(\/store\/[^/]+)/);
  if (storeMatch) return storeMatch[1]!;
  return '/';
}

export function BackButton({ fallbackHref }: { fallbackHref?: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [previousPath, setPreviousPath] = useState<string | null>(null);

  const scope = portalScope(pathname);
  const fullUrl = searchParams?.toString() ? `${pathname}?${searchParams.toString()}` : pathname;

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(HISTORY_KEY);
      const stack: string[] = raw ? (JSON.parse(raw) as string[]) : [];
      const scoped = stack.filter((p) => portalScope(p) === scope);
      if (scoped[scoped.length - 1] !== fullUrl) {
        scoped.push(fullUrl);
        if (scoped.length > 30) scoped.shift();
        window.sessionStorage.setItem(HISTORY_KEY, JSON.stringify(scoped));
      }
      setPreviousPath(scoped.length >= 2 ? scoped[scoped.length - 2]! : null);
    } catch {
      setPreviousPath(null);
    }
  }, [fullUrl, scope]);

  if (pathname === scope || pathname === '/') return null;

  const targetFallback = fallbackHref ?? scope;

  const handleBack = () => {
    try {
      const raw = window.sessionStorage.getItem(HISTORY_KEY);
      const stack: string[] = raw ? (JSON.parse(raw) as string[]) : [];
      const scoped = stack.filter((p) => portalScope(p) === scope);
      if (scoped.length >= 2) {
        scoped.pop();
        const prev = scoped[scoped.length - 1]!;
        window.sessionStorage.setItem(HISTORY_KEY, JSON.stringify(scoped));
        router.push(prev);
        return;
      }
    } catch {
      // Fallback
    }
    router.push(targetFallback);
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      aria-label="Go back to previous page"
      className="mb-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-control border border-line bg-card px-3 py-1.5 text-xs font-semibold text-burgundy shadow-2xs transition hover:border-burgundy hover:bg-cream"
    >
      <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden />
      <span>{previousPath ? 'Back' : `Back to ${scope === '/admin' ? 'Admin' : scope === '/owner' ? 'Dashboard' : 'Storefront'}`}</span>
    </button>
  );
}
