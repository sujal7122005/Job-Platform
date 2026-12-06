const mongoose = require('mongoose');

/**
 * Connects to MongoDB using the configured connection string.
 * @param {string} uri
 * @returns {Promise<typeof mongoose>}
 */
async function connectDB(uri) {
  mongoose.set('strictQuery', true);
  return mongoose.connect(uri);
}

/**
 * Closes the active Mongoose connection cleanly.
 * @returns {Promise<void>}
 */
async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

module.exports = { connectDB, disconnectDB };
