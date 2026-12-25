import { redirect } from 'next/navigation';
import { getCurrentUser, type CurrentUser } from './session';

/** For pages. Layouts don't run again on every navigation, so each page checks for itself. */
export async function pageUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (!user.onboardingComplete) redirect('/onboarding');
  return user;
}
