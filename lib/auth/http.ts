import { NextResponse, type NextRequest } from 'next/server';
import type { AuthErrorCode } from './types';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function authJson<T extends Record<string, unknown>>(
  body: T,
  init?: ResponseInit,
): NextResponse {
  const response = NextResponse.json(body, init);
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

export function authError(
  status: number,
  code: AuthErrorCode,
  message: string,
  extraHeaders?: Record<string, string>,
): NextResponse {
  const response = authJson({ ok: false, code, message }, { status });
  if (extraHeaders) {
    for (const [key, value] of Object.entries(extraHeaders)) {
      response.headers.set(key, value);
    }
  }
  return response;
}

export function validateOriginAndContentType(
  request: NextRequest,
): NextResponse | null {
  if (!STATE_CHANGING_METHODS.has(request.method.toUpperCase())) {
    return null;
  }

  const originHeader = request.headers.get('origin');
  if (!originHeader) {
    return authError(403, 'unauthorized', 'Origin header is required.');
  }

  let originUrl: URL;
  try {
    originUrl = new URL(originHeader);
  } catch {
    return authError(403, 'unauthorized', 'Invalid Origin header.');
  }

  if (originUrl.protocol !== 'http:' && originUrl.protocol !== 'https:') {
    return authError(403, 'unauthorized', 'Invalid Origin protocol.');
  }

  const forwardedHost = request.headers
    .get('x-forwarded-host')
    ?.split(',')[0]
    ?.trim();
  const hostHeader = request.headers.get('host')?.trim();
  const expectedHost = forwardedHost || hostHeader || request.nextUrl.host;
  const configuredHosts = [
    expectedHost,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.APP_URL,
  ]
    .filter((v): v is string => Boolean(v))
    .map((v) => {
      try {
        return v.includes('://') ? new URL(v).host.toLowerCase() : v.toLowerCase();
      } catch {
        return '';
      }
    })
    .filter(Boolean);

  if (!configuredHosts.includes(originUrl.host.toLowerCase())) {
    return authError(403, 'unauthorized', 'Cross-origin requests are not allowed.');
  }

  const contentType = request.headers.get('content-type')?.toLowerCase() ?? '';
  const mediaType = contentType.split(';')[0]?.trim();
  if (mediaType !== 'application/json') {
    return authError(
      415,
      'invalid_input',
      'Content-Type must be application/json.',
    );
  }

  return null;
}

export async function parseJsonBody(
  request: NextRequest,
  maxBytes = 32_768,
): Promise<{ ok: true; data: unknown } | { ok: false; response: NextResponse }> {
  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    return {
      ok: false,
      response: authError(413, 'invalid_input', 'Request body is too large.'),
    };
  }

  try {
    const text = await request.text();
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      return {
        ok: false,
        response: authError(413, 'invalid_input', 'Request body is too large.'),
      };
    }
    if (!text.trim()) {
      return { ok: true, data: {} };
    }
    return { ok: true, data: JSON.parse(text) as unknown };
  } catch {
    return {
      ok: false,
      response: authError(400, 'invalid_input', 'Invalid JSON request body.'),
    };
  }
}

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return '127.0.0.1';
}

export function getUserAgent(request: NextRequest): string {
  return (request.headers.get('user-agent') ?? 'unknown').slice(0, 120);
}
