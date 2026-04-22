const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/notevault';

let cached = global.__mongoose_conn;

if (!cached) {
  cached = global.__mongoose_conn = { conn: null, promise: null };
}

async function connectDB() {
  if (cached.conn) return cached.conn;
  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false
    }).then((conn) => conn);
  }
  cached.conn = await cached.promise;
  return cached.conn;
}

module.exports = connectDB;
