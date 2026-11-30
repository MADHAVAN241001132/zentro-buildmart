/**
 * Cookie-bound Supabase client for Server Components, Server Actions and Route Handlers.
 * Calls run as the signed-in user, so RLS applies.
 */
import { createServerClient } from '@supabase/ssr';
import { cookies, headers } from 'next/headers';
import { requireEnv } from '@/lib/env';
import type { Database } from '@/types/database';

export type PortalAuthScope = 'admin' | 'owner';

export const PORTAL_AUTH_COOKIE: Record<PortalAuthScope, string> = {
  admin: 'zb-admin-auth',
  owner: 'zb-owner-auth',
};

async function detectPortalScope(explicit?: PortalAuthScope): Promise<PortalAuthScope | null> {
  if (explicit) return explicit;
  try {
    const h = await headers();
    const headerPortal = h.get('x-zentro-portal');
    if (headerPortal === 'admin' || headerPortal === 'owner') return headerPortal;
    const referer = h.get('referer') ?? '';
    if (referer) {
      const pathname = new URL(referer).pathname;
      if (pathname.startsWith('/admin')) return 'admin';
      if (pathname.startsWith('/owner')) return 'owner';
    }
  } catch {
    // Outside request context
  }
  return null;
}

export async function createSupabaseServerClient(portal?: PortalAuthScope) {
  const [cookieStore, scope] = await Promise.all([cookies(), detectPortalScope(portal)]);
  return createServerClient<Database>(
    requireEnv('NEXT_PUBLIC_SUPABASE_URL'),
    requireEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY'),
    {
      ...(scope ? { cookieOptions: { name: PORTAL_AUTH_COOKIE[scope] } } : {}),
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Called from a Server Component: the middleware refreshes the session instead.
          }
        },
      },
    },
  );
}
