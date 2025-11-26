// app/api/random-player/route.js
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import mongoose from "mongoose";

export async function GET(request) {
  try {
    await connectDB();

    const grade = parseInt(request.nextUrl.searchParams.get("grade") || "1");

    let query = {};
    if (grade === 1) query.rarity = "common";
    if (grade === 2) query.rarity = "rare";
    if (grade === 3) query.rarity = "legendary";

    const PlayerDB = mongoose.connection.db.collection("players");

    const count = await PlayerDB.countDocuments(query);
    if (count === 0) {
      return NextResponse.json({ error: "not found" }, { status: 404 });
    }

    const randomIndex = Math.floor(Math.random() * count);

    const docs = await PlayerDB
      .find(query)
      .limit(1)
      .skip(randomIndex)
      .toArray();

    return NextResponse.json(docs[0]);
  } catch (err) {
    console.error("Gacha API error:", err);
    return NextResponse.json({ error: "server error" }, { status: 500 });
  }
}
