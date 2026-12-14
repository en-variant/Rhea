import { describe, expect, it, vi } from 'vitest';
import type { CreateIndexesOptions, IndexDescription, IndexDirection } from 'mongodb';
import {
  ensureMongoIndex,
  MongoIndexCompatibilityError,
} from './mongo-indexes';

function fakeCollection(indexes: IndexDescription[] = []) {
  const state = [...indexes];
  const createIndex = vi.fn(async (
    keys: Record<string, IndexDirection>,
    options: CreateIndexesOptions = {},
  ) => {
    const name = Object.entries(keys).map(([key, direction]) => `${key}_${direction}`).join('_');
    state.push({ name, key: keys, ...options });
    return name;
  });
  return {
    collection: {
      listIndexes: () => ({ toArray: async () => state }),
      createIndex,
    },
    state,
    createIndex,
  };
}

describe('ensureMongoIndex', () => {
  it('reuses an equivalent unique index with a legacy name', async () => {
    const existing = fakeCollection([
      { name: 'id_1', key: { id: 1 }, unique: true },
    ]);

    await expect(
      ensureMongoIndex(existing.collection, 'conversations', { id: 1 }, { unique: true }),
    ).resolves.toBe('id_1');
    expect(existing.createIndex).not.toHaveBeenCalled();
  });

  it('rejects a same-key index when uniqueness does not match', async () => {
    const existing = fakeCollection([
      { name: 'email_1', key: { email: 1 } },
    ]);

    await expect(
      ensureMongoIndex(existing.collection, 'users', { email: 1 }, { unique: true }),
    ).rejects.toBeInstanceOf(MongoIndexCompatibilityError);
    expect(existing.createIndex).not.toHaveBeenCalled();
  });

  it('reuses a matching TTL index and rejects a different TTL policy', async () => {
    const existing = fakeCollection([
      { name: 'expiry_legacy', key: { expiresAt: 1 }, expireAfterSeconds: 0 },
    ]);
    await expect(
      ensureMongoIndex(existing.collection, 'sessions', { expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ).resolves.toBe('expiry_legacy');
    await expect(
      ensureMongoIndex(existing.collection, 'sessions', { expiresAt: 1 }, { expireAfterSeconds: 30 }),
    ).rejects.toBeInstanceOf(MongoIndexCompatibilityError);
  });

  it('recovers when another initializer creates the equivalent index concurrently', async () => {
    const existing = fakeCollection();
    existing.createIndex.mockImplementationOnce(async () => {
      existing.state.push({ name: 'created_by_peer', key: { id: 1 }, unique: true });
      throw Object.assign(new Error('IndexOptionsConflict'), { code: 85 });
    });

    await expect(
      ensureMongoIndex(existing.collection, 'messages', { id: 1 }, { unique: true }),
    ).resolves.toBe('created_by_peer');
  });

  it('rethrows creation failures when no equivalent index appeared', async () => {
    const existing = fakeCollection();
    const failure = Object.assign(new Error('duplicate key'), { code: 11000 });
    existing.createIndex.mockRejectedValueOnce(failure);

    await expect(
      ensureMongoIndex(existing.collection, 'users', { email: 1 }, { unique: true }),
    ).rejects.toBe(failure);
  });

  it('allows initialization to succeed when a previous attempt failed', async () => {
    const existing = fakeCollection();
    existing.createIndex.mockRejectedValueOnce(new Error('temporary index build failure'));

    await expect(
      ensureMongoIndex(existing.collection, 'conversations', { id: 1 }, { unique: true }),
    ).rejects.toThrow('temporary index build failure');
    await expect(
      ensureMongoIndex(existing.collection, 'conversations', { id: 1 }, { unique: true }),
    ).resolves.toBe('id_1');
  });
});
