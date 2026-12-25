import { Prisma, PrismaClient } from '@prisma/client';

const UNREACHABLE = new Set(['P1001', 'P1002']);

/**
 * Secrets are left out of every query unless asked for by name, so spreading a user into a response
 * can't leak a password hash. Serverless databases sleep, so a failed *connection* is retried; the
 * query never reached the database, which makes that safe for writes too.
 */
function createClient() {
  return new PrismaClient({
    log: ['error'],
    errorFormat: 'minimal',
    omit: {
      user: {
        password: true,
        verificationToken: true,
        verificationTokenExpiry: true,
        passwordResetHash: true,
        passwordResetExpiry: true,
      },
    },
  }).$extends({
    query: {
      async $allOperations({ args, query }) {
        for (let attempt = 0; ; attempt += 1) {
          try {
            return await query(args);
          } catch (error) {
            const code =
              error instanceof Prisma.PrismaClientInitializationError
                ? error.errorCode
                : error instanceof Prisma.PrismaClientKnownRequestError
                  ? error.code
                  : undefined;
            if (!code || !UNREACHABLE.has(code) || attempt >= 3) throw error;
            await new Promise((resolve) => setTimeout(resolve, 400 * 2 ** attempt));
          }
        }
      },
    },
  });
}

type Client = ReturnType<typeof createClient>;
const globalForPrisma = globalThis as unknown as { prisma?: Client };

export const prisma = globalForPrisma.prisma ?? createClient();
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

/** The client passed to `prisma.$transaction(async (tx) => ...)`. */
export type Tx = Parameters<Parameters<Client['$transaction']>[0]>[0];
export type Db = Client | Tx;

export const isUniqueViolation = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
