import { NextResponse, type NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { cookieNames, secureCookies } from './lib/auth-cookies';
import { authSecret } from './lib/env';

/**
 * Sends signed-out visitors to the sign-in page early. This is a convenience, not the security check:
 * pages and API routes each look the member up in the database (see lib/session.ts).
 */
export async function proxy(req: NextRequest) {
  const name = cookieNames().session;
  const token = await getToken({
    req,
    secret: authSecret(),
    cookieName: name,
    salt: name,
    secureCookie: secureCookies(),
  });
  if (token) return NextResponse.next();
  const url = new URL('/login', req.url);
  url.searchParams.set('next', req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/onboarding/:path*',
    '/pod/:path*',
    '/progress/:path*',
    '/toolkit/:path*',
    '/leaderboard/:path*',
    '/settings/:path*',
    '/admin/:path*',
  ],
};
