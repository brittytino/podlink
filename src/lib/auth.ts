import NextAuth, { CredentialsSignin, type NextAuthConfig } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import { randomDisplayName, randomUsername } from './names';
import { authSecret, emailEnabled, googleEnabled } from './env';
import { passwordMatches } from './password';
import { clientIp, withinLimit } from './rate-limit';
import { cookieNames, secureCookies } from './auth-cookies';
import { isUniqueViolation, prisma } from './prisma';

class SignInError extends CredentialsSignin {
  constructor(code: 'credentials' | 'unverified' | 'suspended' | 'rate_limited') {
    super();
    this.code = code;
  }
}

async function signInWithPassword(credentials: Partial<Record<string, unknown>>, request: Request) {
  const identifier = String(credentials.email ?? '').trim().toLowerCase();
  const password = String(credentials.password ?? '');
  if (!identifier || !password) throw new SignInError('credentials');

  const ip = clientIp(request.headers);
  const allowed = await Promise.all([
    withinLimit('login:account-ip', `${identifier}|${ip}`),
    withinLimit('login:account', identifier),
    withinLimit('login:ip', ip),
  ]);
  if (allowed.includes(false)) throw new SignInError('rate_limited');

  // Accounts from before version 2 could also sign in with a username
  const user = await prisma.user.findFirst({
    where: { isAI: false, OR: [{ email: identifier }, { username: identifier }] },
    omit: { password: false },
  });
  if (!(await passwordMatches(password, user?.password)) || !user) throw new SignInError('credentials');
  if (user.suspendedAt) throw new SignInError('suspended');
  if (!user.emailVerified && emailEnabled()) throw new SignInError('unverified');
  return { id: user.id, sessionVersion: user.sessionVersion };
}

/**
 * Finds or creates the account for a Google sign-in. Nothing from the Google profile except the email
 * address is kept: no name, no photo.
 */
async function accountForGoogle(email: string) {
  const existing = await prisma.user.findUnique({ where: { email }, omit: { password: false } });
  if (existing) {
    if (existing.isAI || existing.suspendedAt) return null;
    if (!existing.emailVerified) {
      // Whoever set this password never proved they own the address, and Google just proved who does
      await prisma.user.update({
        where: { id: existing.id },
        data: { emailVerified: true, password: null, sessionVersion: { increment: 1 } },
      });
    }
    return existing;
  }
  const displayName = randomDisplayName();
  try {
    return await prisma.user.create({
      data: {
        email,
        emailVerified: true,
        username: randomUsername(),
        displayName,
        fullName: displayName,
        availabilityHours: { start: '08:00', end: '22:00' },
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) return prisma.user.findUnique({ where: { email } });
    throw error;
  }
}

const names = cookieNames();
const cookie = { httpOnly: true, sameSite: 'lax' as const, path: '/', secure: secureCookies() };

export const authConfig = {
  secret: authSecret(),
  trustHost: true,
  basePath: '/api/auth',
  session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: '/login', error: '/login', signOut: '/login' },
  useSecureCookies: secureCookies(),
  cookies: {
    sessionToken: { name: names.session, options: cookie },
    callbackUrl: { name: names.callback, options: cookie },
    csrfToken: { name: names.csrf, options: cookie },
  },
  providers: [
    Credentials({
      credentials: { email: {}, password: { type: 'password' } },
      authorize: signInWithPassword,
    }),
    ...(googleEnabled()
      ? [
          Google({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            authorization: { params: { prompt: 'select_account', scope: 'openid email' } },
          }),
        ]
      : []),
  ],
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== 'google') return true;
      if (!profile?.email || profile.email_verified !== true) return false;
      const existing = await prisma.user.findUnique({ where: { email: profile.email.toLowerCase() } });
      if (!existing && process.env.DISABLE_SIGNUPS === 'true') return '/login?error=signups_closed';
      return (await accountForGoogle(profile.email.toLowerCase())) ? true : '/login?error=suspended';
    },
    async jwt({ token, user, account, profile }) {
      // Only ever filled in from the database, at sign-in. Session updates sent by a browser are ignored.
      if (account?.provider === 'google' && profile?.email) {
        const member = await prisma.user.findUnique({ where: { email: profile.email.toLowerCase() } });
        return member ? { sub: member.id, id: member.id, sessionVersion: member.sessionVersion } : null;
      }
      if (user) {
        return { sub: user.id, id: user.id, sessionVersion: (user as { sessionVersion?: number }).sessionVersion ?? 0 };
      }
      return token;
    },
    session({ session, token }) {
      return {
        expires: session.expires,
        user: { id: String(token.id ?? ''), sessionVersion: Number(token.sessionVersion ?? 0) },
      } as unknown as typeof session;
    },
  },
  logger: {
    // Wrong passwords are normal, not errors
    error(error) {
      if (!(error instanceof CredentialsSignin)) console.error('[auth]', error);
    },
    warn() {},
  },
} satisfies NextAuthConfig;

export const { handlers, auth, signOut } = NextAuth(authConfig);
