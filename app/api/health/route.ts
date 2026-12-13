import { NextResponse } from 'next/server';
import { aiConfigured } from '@/lib/ai/client';

export async function GET() {
  return NextResponse.json(
    {
      ok: true,
      ai: aiConfigured(),
      photos: Boolean(process.env.UNSPLASH_ACCESS_KEY?.trim()),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
