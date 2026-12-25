import 'next-auth';

declare module 'next-auth' {
  /** Just enough to find the member. Everything else is read from the database on each request. */
  interface Session {
    user: { id: string; sessionVersion: number };
  }
}
