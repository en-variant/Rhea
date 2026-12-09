import { ensureAuthIndexes, getMongoClient } from '../lib/auth/repo.mongo';

async function main() {
  if (!process.env.MONGODB_URI?.trim()) {
    console.error('MONGODB_URI is required to initialize MongoDB indexes.');
    process.exit(1);
  }

  try {
    await ensureAuthIndexes();
    console.log('MongoDB auth indexes initialized.');
  } finally {
    await getMongoClient().close();
  }
}

void main();
