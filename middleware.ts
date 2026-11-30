import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Refreshes Supabase auth cookies and guards the owner and admin portals.
 * Route-level checks in the layouts remain the authority; this is an early redirect.
 * Wrapped completely in try/catch to guarantee zero 500 Internal Server Errors from middleware.
 */
export async function middleware(request: NextRequest) {
  try {
    const path = request.nextUrl.pathname;
    const isAdminScope = path === '/admin' || path.startsWith('/admin/') || path.startsWith('/api/admin/');
    const portal = isAdminScope ? 'admin' : 'owner';
    const cookieName = portal === 'admin' ? 'zb-admin-auth' : 'zb-owner-auth';

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-zentro-portal', portal);

    let response = NextResponse.next({ request: { headers: requestHeaders } });
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anon) return response;

    const supabase = createServerClient(url, anon, {
      cookieOptions: { name: cookieName },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          response = NextResponse.next({ request: { headers: requestHeaders } });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    });

    const { data } = await supabase.auth.getUser();
    const isOwner = (path === '/owner' || path.startsWith('/owner/')) && !path.startsWith('/owner/login');
    const isAdmin = (path === '/admin' || path.startsWith('/admin/')) && !path.startsWith('/admin/login');

    if ((isOwner || isAdmin) && !data?.user) {
      const loginPath = isAdmin ? '/admin/login' : '/owner/login';
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = loginPath;
      redirectUrl.search = '';
      const redirect = NextResponse.redirect(redirectUrl);
      response.cookies.getAll().forEach((c) => {
        redirect.cookies.set(c.name, c.value, c);
      });
      return redirect;
    }

    return response;
  } catch (err) {
    console.error('Middleware execution error caught gracefully:', err);
    return NextResponse.next({ request });
  }
}

export const config = {
  matcher: ['/owner/:path*', '/admin/:path*', '/api/owner/:path*', '/api/admin/:path*'],
};
