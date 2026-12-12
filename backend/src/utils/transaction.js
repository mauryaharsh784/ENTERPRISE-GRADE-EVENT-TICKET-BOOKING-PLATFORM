import mongoose from 'mongoose';
import { env } from '../config/env.js';

let cachedSupportsTransactions = null;

export async function supportsMongoTransactions() {
  if (env.mongodbUseTransactions === 'false') {
    return false;
  }
  if (cachedSupportsTransactions !== null) {
    return cachedSupportsTransactions;
  }
  try {
    const admin = mongoose.connection.db?.admin();
    if (!admin) return false;
    const info = await admin.command({ hello: 1 });
    cachedSupportsTransactions = Boolean(info?.setName);
    return cachedSupportsTransactions;
  } catch {
    cachedSupportsTransactions = false;
    return false;
  }
}

export function resetTransactionSupportCache() {
  cachedSupportsTransactions = null;
}

/**
 * Runs an operation inside a MongoDB ACID transaction when connected to a replica set,
 * or executes without a session on standalone instances (where atomic conditional updates
 * still enforce single-document concurrency invariants).
 */
export async function runInTransaction(work) {
  const canUseTxn = await supportsMongoTransactions();
  if (!canUseTxn) {
    return work(null);
  }

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}
