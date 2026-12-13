import { MongoClient } from 'mongodb';

if (process.env.NODE_ENV === 'production' && process.env.SEED_DEMO !== 'true') {
  console.error('Refusing to run demo seed in production without SEED_DEMO=true.');
  process.exit(1);
}

const uri = process.env.MONGODB_URI?.trim();
if (!uri) {
  console.error('MONGODB_URI is not set.');
  process.exit(1);
}

const dbName = process.env.MONGODB_DB?.trim() || 'rhea';

const DEMO_FREELANCERS = [
  { userId: 'demo_freelancer_a', displayName: 'Demo freelancer A', headline: 'Hospitality & local cafe websites', industries: ['Hospitality & Food', 'Local Services'], services: ['Design', 'Full Website'], hourlyRate: 65, currency: 'USD', availability: 'available' },
  { userId: 'demo_freelancer_b', displayName: 'Demo freelancer B', headline: 'Clean studio & portfolio builds', industries: ['Creative & Portfolio', 'Education'], services: ['Design', 'Frontend Build'], hourlyRate: 75, currency: 'EUR', availability: 'available' },
  { userId: 'demo_freelancer_c', displayName: 'Demo freelancer C', headline: 'Booking & clinic web experiences', industries: ['Health & Wellness', 'Local Services'], services: ['Full Website', 'Booking Setup'], hourlyRate: 55, currency: 'GBP', availability: 'limited' },
  { userId: 'demo_freelancer_d', displayName: 'Demo freelancer D', headline: 'SaaS & startup landing pages', industries: ['Tech & SaaS'], services: ['Design', 'Frontend Build'], hourlyRate: 900, currency: 'INR', availability: 'available' },
  { userId: 'demo_freelancer_e', displayName: 'Demo freelancer E', headline: 'Retail & boutique storefronts', industries: ['Retail & E-commerce'], services: ['E-commerce', 'Full Website'], hourlyRate: 85, currency: 'USD', availability: 'available' },
  { userId: 'demo_freelancer_f', displayName: 'Demo freelancer F', headline: 'Nonprofit & community hubs', industries: ['Nonprofit', 'Education'], services: ['Design', 'Full Website'], hourlyRate: null, currency: 'USD', availability: 'available' },
  { userId: 'demo_freelancer_g', displayName: 'Demo freelancer G', headline: 'Brand identity & logos', industries: ['Hospitality & Food', 'Creative & Portfolio'], services: ['Branding & Logo', 'Design'], hourlyRate: 70, currency: 'EUR', availability: 'limited' },
  { userId: 'demo_freelancer_h', displayName: 'Demo freelancer H', headline: 'Fast frontend & accessible builds', industries: ['Tech & SaaS', 'Local Services'], services: ['Frontend Build', 'Full Website'], hourlyRate: 60, currency: 'GBP', availability: 'booked' },
];

async function main() {
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db(dbName);
    const now = new Date().toISOString();
    for (const f of DEMO_FREELANCERS) {
      await db.collection('users').updateOne(
        { id: f.userId },
        {
          $setOnInsert: {
            id: f.userId,
            email: `${f.userId}@example.invalid`,
            name: f.displayName,
            role: 'freelancer',
            guest: false,
            isDemo: true,
            createdAt: now,
          },
        },
        { upsert: true },
      );
      await db.collection('freelancerProfiles').updateOne(
        { userId: f.userId },
        {
          $set: {
            userId: f.userId,
            displayName: f.displayName,
            headline: f.headline,
            bio: 'Automated demo profile for testing brief requests.',
            industries: f.industries,
            services: f.services,
            hourlyRate: f.hourlyRate,
            currency: f.currency,
            availability: f.availability,
            showInDirectory: true,
            hoursPerPageOverride: null,
            isDemo: true,
            updatedAt: now,
          },
        },
        { upsert: true },
      );
    }
    console.log(`Seeded ${DEMO_FREELANCERS.length} demo freelancers idempotently.`);
  } finally {
    await client.close();
  }
}

void main();
