import { NextResponse } from "next/server";
import { connectDB } from "../../../lib/db";
import Player from "../../../models/Player";

export async function POST(req) {
  try {
    const { listingId } = await req.json();
    if (!listingId) {
      return NextResponse.json({ error: "listingId required" }, { status: 400 });
    }

    await connectDB();

    // ✅ ลบ listing นี้ออกจาก marketplace ของทุก user
    const result = await Player.updateMany(
      { "marketplace.listingId": listingId },
      { $pull: { marketplace: { listingId } } }
    );

    return NextResponse.json({ success: true, result });
  } catch (err) {
    console.error("remove-marketplace error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
