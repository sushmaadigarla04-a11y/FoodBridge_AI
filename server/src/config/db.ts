import mongoose from "mongoose";

const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 5000;

export async function connectDB(): Promise<void> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not defined in environment variables");
  }

  let attempts = 0;

  while (attempts < MAX_RETRIES) {
    try {
      await mongoose.connect(uri);
      console.log("[db] Connected to MongoDB");

      mongoose.connection.on("error", (err) => {
        console.error("[db] Connection error:", err.message);
      });

      mongoose.connection.on("disconnected", () => {
        console.warn("[db] Disconnected from MongoDB");
      });

      return;
    } catch (err) {
      attempts += 1;
      const message = err instanceof Error ? err.message : String(err);
      console.error(
        `[db] Connection attempt ${attempts}/${MAX_RETRIES} failed: ${message}`
      );

      if (attempts >= MAX_RETRIES) {
        throw new Error(
          `[db] Could not connect to MongoDB after ${MAX_RETRIES} attempts`
        );
      }

      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
}
