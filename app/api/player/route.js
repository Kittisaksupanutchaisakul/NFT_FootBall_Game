import { NextResponse } from "next/server";
import { connectDB } from "../../../lib/db";
import Player from "../../../models/Player";

// ✅ GET /api/player?wallet=0x123
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const wallet = searchParams.get("wallet");

    if (!wallet) {
      return NextResponse.json(
        { error: "wallet required" },
        { status: 400 }
      );
    }

    await connectDB();

    let player = await Player.findOne({
      wallet: wallet.toLowerCase(),
    });

    // ✅ ถ้าไม่มี user → สร้างใหม่
    if (!player) {
      player = await Player.create({
        wallet: wallet.toLowerCase(),
        totalCoin: 0,
        claimableReward: 0,
        playerCards: [],
        team: [],
      });
    }

    return NextResponse.json(player);
  } catch (err) {
    console.error("GET /api/player ERROR:", err);
    return NextResponse.json(
      { error: "Server error" },
      { status: 500 }
    );
  }
}

// ✅ POST /api/player
export async function POST(req) {
  try {
    const body = await req.json();

    const {
      wallet,
      totalCoin = 0,
      claimableReward = 0,
      playerCards = [],
      team = [],
    } = body;

    if (!wallet) {
      return NextResponse.json(
        { error: "wallet required" },
        { status: 400 }
      );
    }

    await connectDB();

    const player = await Player.findOneAndUpdate(
      { wallet: wallet.toLowerCase() },
      { totalCoin, claimableReward, playerCards, team },
      { new: true, upsert: true }
    );

    return NextResponse.json(player);
  } catch (err) {
    console.error("POST /api/player ERROR:", err);
    return NextResponse.json(
      { error: "Server error" },
      { status: 500 }
    );
  }
}
