const mongoose = require('mongoose');

/**
 * Connect to MongoDB using MONGO_URI.
 * @param {string} [uri] - Optional connection string override (useful for tests).
 */
async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/eventsphere';
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(mongoUri);
  return conn;
}

module.exports = connectDB;
