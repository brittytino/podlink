import { NextResponse, type NextRequest } from 'next/server';
import { ZodError, type ZodType } from 'zod';
import { appUrl } from './env';

/** Throw this from a route to send a clean error. The message is shown to people, so write it for them. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code?: string,
  ) {
    super(message);
  }
}

const MAX_JSON_BYTES = 64 * 1024;

export async function readBody<T>(req: NextRequest, schema: ZodType<T>): Promise<T> {
  const text = await req.text();
  if (text.length > MAX_JSON_BYTES) throw new ApiError(413, 'That is too long to send.');
  let json: unknown;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    throw new ApiError(400, 'That request was not valid JSON.');
  }
  return schema.parse(json);
}

/**
 * Cookies are SameSite=Lax, which already stops cross-site POSTs. This is a second check for browsers
 * that get it wrong and for sibling subdomains.
 */
function isCrossOrigin(req: NextRequest): boolean {
  if (req.method === 'GET' || req.method === 'HEAD') return false;
  const origin = req.headers.get('origin');
  if (!origin) return false;
  try {
    const { host } = new URL(origin);
    const allowed = [req.headers.get('x-forwarded-host'), req.headers.get('host'), new URL(appUrl()).host];
    return !allowed.includes(host);
  } catch {
    return true;
  }
}

type Handler<P> = (req: NextRequest, params: P) => Promise<unknown>;

/**
 * Wraps a route handler: return plain data to send JSON, throw an ApiError to refuse, or return a
 * Response for anything unusual. Unexpected errors are logged and never described to the client.
 */
export function route<P = Record<string, never>>(handler: Handler<P>) {
  return async (req: NextRequest, context: { params: Promise<P> }): Promise<Response> => {
    try {
      if (isCrossOrigin(req)) throw new ApiError(403, 'That request came from another site.');
      const result = await handler(req, await context.params);
      if (result instanceof Response) return result;
      return NextResponse.json(result ?? { ok: true }, { headers: { 'Cache-Control': 'no-store' } });
    } catch (error) {
      if (error instanceof ApiError) {
        return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
      }
      if (error instanceof ZodError) {
        const issue = error.issues[0];
        return NextResponse.json(
          { error: issue?.message ?? 'Check the form and try again.', field: issue?.path.join('.') || undefined },
          { status: 400 },
        );
      }
      console.error(`[api] ${req.method} ${req.nextUrl.pathname}`, error);
      return NextResponse.json({ error: 'Something went wrong on our side. Try again in a moment.' }, { status: 500 });
    }
  };
}
