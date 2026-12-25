import { appUrl } from './env';

/** Secure cookies follow the address people use, so a home server on plain http still works. */
export const secureCookies = () => appUrl().startsWith('https://');

export function cookieNames() {
  const secure = secureCookies();
  return {
    session: `${secure ? '__Secure-' : ''}next-auth.session-token`,
    callback: `${secure ? '__Secure-' : ''}next-auth.callback-url`,
    csrf: `${secure ? '__Host-' : ''}next-auth.csrf-token`,
  };
}
