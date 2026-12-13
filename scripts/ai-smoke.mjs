#!/usr/bin/env node
/**
 * AI smoke script (Spec 5 B): runs 8 sample requests against /api/ai/questions
 * and prints stageReason, question count, and drop reasons.
 */

const baseUrl = (process.argv[2] || 'http://localhost:3000').replace(/\/$/, '');

const SAMPLES = [
  {
    name: 'Cafe',
    text: 'We run a cosy neighbourhood cafe with morning pastries, weekend brunch bookings, and gift cards.',
  },
  {
    name: 'Law firm',
    text: 'Family and employment law practice needing lawyer bios, consultation requests, and client FAQ.',
  },
  {
    name: 'Bakery',
    text: 'Artisan sourdough bakery taking custom celebration cake pre-orders for weekend pickup.',
  },
  {
    name: 'Yoga studio',
    text: 'Boutique yoga and pilates studio offering class passes, trial sessions, and instructor profiles.',
  },
  {
    name: 'Photography portfolio',
    text: 'Documentary wedding photographer showcasing full-day packages, galleries, and date availability.',
  },
  {
    name: 'Plumbing trades',
    text: 'Emergency residential plumber covering burst pipes, boiler servicing, and quote call-backs.',
  },
  {
    name: 'SaaS startup',
    text: 'B2B analytics SaaS platform with team seats, API docs, and annual billing plans.',
  },
  {
    name: 'Nonprofit charity',
    text: 'Local animal rescue charity needing volunteer sign-ups, adoption listings, and sponsor logos.',
  },
];

async function run() {
  const guestRes = await fetch(`${baseUrl}/api/auth/guest`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: baseUrl,
      Referer: `${baseUrl}/choose`,
    },
    body: JSON.stringify({ role: 'client' }),
  });

  if (!guestRes.ok) {
    console.error(`Guest sign-in failed: HTTP ${guestRes.status}`);
    process.exit(1);
  }

  const cookie = (guestRes.headers.get('set-cookie') || '').split(';')[0];

  for (const sample of SAMPLES) {
    const res = await fetch(`${baseUrl}/api/ai/questions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: baseUrl,
        Cookie: cookie,
      },
      body: JSON.stringify({
        text: sample.text,
        projectType: 'website',
        requestHash: `smoke-${sample.name.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
        existingTopics: [],
      }),
    });

    const data = await res.json();
    const drops = Array.isArray(data.dropped)
      ? data.dropped.map((d) => `${d.stage}:${d.reason}`).join(', ')
      : '';
    console.log(
      `${sample.name}: http=${res.status} stageReason=${data.stageReason || data.status} questions=${data.questions?.length ?? 0} drops=[${drops}]`,
    );
  }
}

run().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
