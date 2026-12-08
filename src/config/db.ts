
import mongoose from "mongoose";

let connectionPromise: Promise<typeof mongoose> | null = null;

const connectDB = async (): Promise<typeof mongoose> => {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is missing");
  }

  // Reuse an existing connection.
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  // Reuse an ongoing connection attempt.
  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(databaseUrl, {
        serverSelectionTimeoutMS: 15000,
      })
      .then(() => {
        console.log("MongoDB connected successfully");
        return mongoose;
      })
      .catch((error) => {
        connectionPromise = null;
        console.error("MongoDB connection failed:", error);
        throw error;
      });
  }

  return connectionPromise;
};

export default connectDB;
