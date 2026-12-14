import { isDeepStrictEqual } from 'node:util';
import type {
  CreateIndexesOptions,
  IndexDescription,
  IndexDirection,
} from 'mongodb';

interface IndexCollection {
  listIndexes(): { toArray(): Promise<IndexDescription[]> };
  createIndex(
    keys: Record<string, IndexDirection>,
    options?: CreateIndexesOptions,
  ): Promise<string>;
}

export class MongoIndexCompatibilityError extends Error {
  constructor(
    collectionName: string,
    keys: Record<string, IndexDirection>,
    index: IndexDescription,
    requiredOptions: CreateIndexesOptions,
  ) {
    super(
      `Cannot initialize ${collectionName} index ${JSON.stringify(keys)}: existing index "${index.name ?? 'unnamed'}" has incompatible options. Required ${JSON.stringify(relevantOptions(requiredOptions))}, found ${JSON.stringify(relevantOptions(index))}.`,
    );
    this.name = 'MongoIndexCompatibilityError';
  }
}

function keyEntries(
  key: IndexDescription['key'] | Record<string, IndexDirection>,
): [string, IndexDirection][] {
  return key instanceof Map
    ? [...key.entries()]
    : Object.entries(key) as [string, IndexDirection][];
}

function sameKeyPattern(
  actual: IndexDescription['key'],
  expected: Record<string, IndexDirection>,
): boolean {
  const actualEntries = keyEntries(actual);
  const expectedEntries = keyEntries(expected);
  return actualEntries.length === expectedEntries.length &&
    actualEntries.every(([key, direction], index) =>
      key === expectedEntries[index]?.[0] &&
      direction === expectedEntries[index]?.[1],
    );
}

function relevantOptions(options: CreateIndexesOptions | IndexDescription) {
  return {
    unique: options.unique ?? false,
    sparse: options.sparse ?? false,
    expireAfterSeconds: options.expireAfterSeconds,
    partialFilterExpression: options.partialFilterExpression,
    collation: options.collation,
  };
}

function optionsMatch(
  actual: IndexDescription,
  expected: CreateIndexesOptions,
): boolean {
  const actualOptions = relevantOptions(actual);
  const expectedOptions = relevantOptions(expected);
  return isDeepStrictEqual(actualOptions, expectedOptions);
}

async function readIndexes(collection: IndexCollection): Promise<IndexDescription[]> {
  try {
    return await collection.listIndexes().toArray();
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 26
    ) {
      return [];
    }
    throw error;
  }
}

function findEquivalentOrConflict(
  collectionName: string,
  indexes: IndexDescription[],
  keys: Record<string, IndexDirection>,
  options: CreateIndexesOptions,
): string | null {
  const sameKey = indexes.find((index) => sameKeyPattern(index.key, keys));
  if (!sameKey) return null;
  if (!optionsMatch(sameKey, options)) {
    throw new MongoIndexCompatibilityError(collectionName, keys, sameKey, options);
  }
  return sameKey.name ?? keyEntries(keys).map(([key, direction]) => `${key}_${direction}`).join('_');
}

export async function ensureMongoIndex(
  collection: IndexCollection,
  collectionName: string,
  keys: Record<string, IndexDirection>,
  options: CreateIndexesOptions = {},
): Promise<string> {
  const existing = findEquivalentOrConflict(
    collectionName,
    await readIndexes(collection),
    keys,
    options,
  );
  if (existing) return existing;

  try {
    return await collection.createIndex(keys, options);
  } catch (error) {
    const afterFailure = findEquivalentOrConflict(
      collectionName,
      await readIndexes(collection),
      keys,
      options,
    );
    if (afterFailure) return afterFailure;
    throw error;
  }
}
