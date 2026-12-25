import bcrypt from 'bcryptjs';

// The tests lower this. In production leave it alone, or raise it on faster hardware.
const COST = Number(process.env.BCRYPT_COST) || 12;

export const hashPassword = (password: string) => bcrypt.hash(password, COST);

// Compared against when there is no such account, so both cases take the same time
let dummy: Promise<string> | undefined;

export async function passwordMatches(given: string, hash: string | null | undefined): Promise<boolean> {
  if (!hash) {
    await bcrypt.compare(given, await (dummy ??= hashPassword('no account has this password')));
    return false;
  }
  if (await bcrypt.compare(given, hash)) return true;
  // Version 1 ignored spaces around a password when signing in
  return given !== given.trim() && bcrypt.compare(given.trim(), hash);
}
