import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  createSessionToken,
  deriveDisplayName,
  SESSION_COOKIE_NAME,
  type AuthUser,
} from '@/lib/auth';

const LoginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
  name: z.string().trim().max(80).optional(),
  role: z.enum(['client', 'freelancer']).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = LoginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid login details.' },
        { status: 400 }
      );
    }

    const { email, name, role } = parsed.data;
    if (role === 'freelancer') {
      return NextResponse.json(
        { error: 'Landing Soon. Freelancer sign-in and sign-up are not available yet.' },
        { status: 403 }
      );
    }

    const normalizedEmail = email.toLowerCase();
    const user: AuthUser = {
      email: normalizedEmail,
      name: deriveDisplayName(normalizedEmail, name),
      role: role ?? 'client',
    };

    const token = createSessionToken(user);
    const response = NextResponse.json({ user });
    const isHttps =
      request.headers.get('x-forwarded-proto') === 'https' ||
      request.url.startsWith('https://');

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: isHttps,
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch {
    return NextResponse.json({ error: 'Unable to process login request.' }, { status: 400 });
  }
}
