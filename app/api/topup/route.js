import { NextResponse } from "next/server";
import { ethers } from "ethers";
import { connectDB } from "@/lib/db";
import Player from "@/models/Player";

export async function POST(req) {
  try {
    const body = await req.json();
    console.log("TOPUP BODY:", body);

    const { wallet, txHash, ethAmount } = body;

    if (!wallet || !txHash || !ethAmount) {
      return NextResponse.json(
        { error: "Missing wallet / txHash / ethAmount" },
        { status: 400 }
      );
    }

    if (!process.env.SEPOLIA_RPC) {
      return NextResponse.json(
        { error: "SEPOLIA_RPC not set" },
        { status: 500 }
      );
    }

    if (!process.env.TOPUP_CONTRACT) {
      return NextResponse.json(
        { error: "TOPUP_CONTRACT not set" },
        { status: 500 }
      );
    }

    const provider = new ethers.JsonRpcProvider(
      process.env.SEPOLIA_RPC
    );

    const tx = await provider.getTransaction(txHash);
    console.log("BLOCKCHAIN TX:", tx);

    if (!tx) {
      return NextResponse.json(
        { error: "Transaction not found on chain" },
        { status: 400 }
      );
    }

    if (!tx.to) {
      return NextResponse.json(
        { error: "Transaction has no destination address" },
        { status: 400 }
      );
    }

    if (
      tx.to.toLowerCase() !==
      process.env.TOPUP_CONTRACT.toLowerCase()
    ) {
      return NextResponse.json(
        {
          error: "Transaction not sent to Topup Contract",
          txTo: tx.to,
          expected: process.env.TOPUP_CONTRACT,
        },
        { status: 400 }
      );
    }

    // ✅ อัตราแลกเปลี่ยน: 0.0001 ETH = 1000 Coins
    const coinsToAdd = Math.floor(Number(ethAmount) * 10_000_000_000);

    if (coinsToAdd <= 0) {
      return NextResponse.json(
        { error: "Coins to add is zero" },
        { status: 400 }
      );
    }

    await connectDB();

    // ✅ แก้ตรงนี้: ใช้ findOneAndUpdate เพื่อเอา totalCoin ใหม่กลับมา
    const player = await Player.findOneAndUpdate(
      { wallet },
      {
        $inc: { totalCoin: coinsToAdd },
        $setOnInsert: { wallet },
      },
      { upsert: true, new: true } // new: true สำคัญมาก
    );

    console.log("DB UPDATE RESULT:", player);

    // ✅ ส่ง totalCoin ใหม่กลับไปให้ FE
    return NextResponse.json({
      success: true,
      addedCoins: coinsToAdd,
      totalCoin: player.totalCoin,
    });
  } catch (err) {
    console.error("🔥 TOPUP API CRASH:", err);

    return NextResponse.json(
      {
        error: "Topup API crashed",
        message: err.message,
      },
      { status: 500 }
    );
  }
}
