import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';
import { resetTransactionSupportCache } from '../utils/transaction.js';

export async function connectDatabase(uri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000
  });
  resetTransactionSupportCache();
  logger.info('Connected to MongoDB', {
    dbName: mongoose.connection.name,
    host: mongoose.connection.host
  });
  return mongoose.connection;
}

export async function disconnectDatabase() {
  resetTransactionSupportCache();
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
