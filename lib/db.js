import mongoose from "mongoose";

let isConnected = false;

export async function connectDB() {
  if (isConnected) return;

  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI not found");
  }

  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: "nft_football",
  });

  isConnected = true;
}
