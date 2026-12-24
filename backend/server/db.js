import mongoose from "mongoose";

let connectionPromise;

export async function connectToDatabase() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured. Add it to your environment variables.");
  }

  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (mongoose.connection.readyState !== 2) connectionPromise = undefined;

  if (!connectionPromise) {
    const options = { serverSelectionTimeoutMS: 8000 };
    if (process.env.MONGODB_DB) options.dbName = process.env.MONGODB_DB;

    connectionPromise = mongoose
      .connect(process.env.MONGODB_URI, options)
      .catch((error) => {
        connectionPromise = undefined;
        throw error;
      });
  }

  await connectionPromise;
  return mongoose.connection;
}
