const mongoose = require('mongoose');

let memoryServer = null;
let connectionMode = 'unconnected';

/**
 * Connect to MongoDB using MONGO_URI, falling back to an in-process MongoDB
 * instance in development/test environments if no local daemon is running.
 */
async function connectDB() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/unicare';
  const allowFallback = process.env.USE_MEMORY_DB_FALLBACK !== 'false' && process.env.NODE_ENV !== 'production';

  if (mongoose.connection.readyState === 1) {
    return { mode: connectionMode, uri: mongoUri };
  }

  if (process.env.NODE_ENV !== 'test') {
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 2500 });
      connectionMode = 'mongodb';
      console.log(`[DB] Connected to MongoDB at ${mongoUri}`);
      return { mode: connectionMode, uri: mongoUri };
    } catch (err) {
      if (!allowFallback) {
        console.error('[DB] Failed to connect to MongoDB:', err.message);
        throw err;
      }
      console.warn(`[DB] Local MongoDB unavailable (${err.message}). Starting mongodb-memory-server fallback...`);
    }
  }

  const { MongoMemoryServer } = require('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create({
    instance: { dbName: 'unicare', launchTimeout: 60000 },
  });
  const memUri = memoryServer.getUri();
  await mongoose.connect(memUri);
  connectionMode = 'memory-server';
  console.log(`[DB] Connected to in-memory MongoDB (${memUri})`);
  return { mode: connectionMode, uri: memUri };
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  connectionMode = 'unconnected';
}

function getConnectionMode() {
  return connectionMode;
}

module.exports = {
  connectDB,
  disconnectDB,
  getConnectionMode,
};
