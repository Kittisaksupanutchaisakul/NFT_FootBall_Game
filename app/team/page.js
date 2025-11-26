"use client";
import { ethers } from "ethers";
import { getTopupContract } from "@/lib/topupContract";
import { useEffect, useState } from "react";

const ENERGY_COST = 20;

// ===== utils =====
function getEarningForCard(card) {
  if (!card || card.stamina <= 0) return 0;
  if (card.grade === 1) return 0.5;
  if (card.grade === 2) return 1;
  if (card.grade === 3) return 2;
  return 0;
}

function getStaminaDrain(card) {
  if (card.grade === 1) return 1;
  if (card.grade === 2) return 2;
  if (card.grade === 3) return 4;
  return 1;
}

function shortenAddress(addr) {
  if (!addr) return "";
  return addr.slice(0, 6) + "..." + addr.slice(-4);
}

// 4-3-3 formation mapping 11 ตำแหน่ง
// index ใน array team[0..10]
const FORMATION_433 = [
  { index: 0, label: "GK" }, // row 0
  { index: 1, label: "LB" }, // row 1
  { index: 2, label: "CB" },
  { index: 3, label: "CB" },
  { index: 4, label: "RB" },
  { index: 5, label: "DM" }, // row 2
  { index: 6, label: "CM" }, // row 3
  { index: 7, label: "CM" },
  { index: 8, label: "LF" }, // row 4
  { index: 9, label: "CF" },
  { index: 10, label: "RF" },
];

export default function TeamPage() {
  const [walletAddress, setWalletAddress] = useState("");
  const [totalCoin, setTotalCoin] = useState(0);
  const [claimableReward, setClaimableReward] = useState(0);
  const [playerCards, setPlayerCards] = useState([]);
  const [team, setTeam] = useState(new Array(11).fill(null));

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
const [draggingCardId, setDraggingCardId] = useState(null);


  // pagination ของการ์ด
  const [page, setPage] = useState(1);
  const CARDS_PER_PAGE = 10;

  // ---------- server helpers ----------
  async function loadPlayerFromServer(addr) {
    if (!addr) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/player?wallet=${addr}`);
      if (!res.ok) {
        console.error("GET /api/player failed", res.status);
        alert("โหลดข้อมูลผู้เล่นไม่สำเร็จ");
        return;
      }
      const data = await res.json();

      setTotalCoin(data.totalCoin ?? 0);
      setClaimableReward(data.claimableReward ?? 0);
      setPlayerCards(Array.isArray(data.playerCards) ? data.playerCards : []);
      setTeam(
        Array.isArray(data.team) && data.team.length === 11
          ? data.team
          : new Array(11).fill(null)
      );
    } catch (err) {
      console.error(err);
      alert("มีปัญหาในการเชื่อมต่อ server");
    } finally {
      setLoading(false);
    }
  }

  async function savePlayer(overrides = {}) {
    if (!walletAddress) return;
    try {
      setSaving(true);
      await fetch("/api/player", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wallet: walletAddress,
          totalCoin: overrides.totalCoin ?? totalCoin,
          claimableReward:
            overrides.claimableReward ?? claimableReward,
          playerCards: overrides.playerCards ?? playerCards,
          team: overrides.team ?? team,
        }),
      });
    } catch (err) {
      console.error("savePlayer error", err);
    } finally {
      setSaving(false);
    }
  }

  // ---------- wallet ----------
  async function connectWallet() {
    if (typeof window === "undefined" || !window.ethereum) {
      alert("กรุณาติดตั้ง MetaMask ก่อน");
      return;
    }
    try {
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });
      if (!accounts || accounts.length === 0) return;
      const addr = accounts[0];
      setWalletAddress(addr);
      loadPlayerFromServer(addr);
    } catch (err) {
      console.error("connectWallet error", err);
      alert("เชื่อมต่อ MetaMask ไม่สำเร็จ");
    }
  }

  function logout() {
    setWalletAddress("");
    setTotalCoin(0);
    setClaimableReward(0);
    setPlayerCards([]);
    setTeam(new Array(11).fill(null));
  }

  // auto connect ถ้าเคยเชื่อมไว้
  useEffect(() => {
    if (typeof window === "undefined" || !window.ethereum) return;
    window.ethereum
      .request({ method: "eth_accounts" })
      .then((accounts) => {
        if (accounts && accounts.length > 0) {
          const addr = accounts[0];
          setWalletAddress(addr);
          loadPlayerFromServer(addr);
        }
      })
      .catch((e) => console.error("eth_accounts error", e));
  }, []);

  // ---------- team logic ----------
  const addToTeam = async (cardId) => {
    if (team.includes(cardId)) {
      alert("การ์ดนี้อยู่ในทีมแล้ว");
      return;
    }

    const emptyIndex = team.findIndex((x) => x == null);
    if (emptyIndex === -1) {
      alert("ทีมเต็มแล้ว (11 คน)");
      return;
    }

    const nextTeam = [...team];
    nextTeam[emptyIndex] = cardId;
    setTeam(nextTeam);
    await savePlayer({ team: nextTeam });
  };

  const removeFromTeam = async (cardId) => {
    const nextTeam = team.map((x) => (x === cardId ? null : x));
    setTeam(nextTeam);
    await savePlayer({ team: nextTeam });
  };

  const handleSlotClick = async (slotIndex) => {
    const cardId = team[slotIndex];
    if (!cardId) return;
    await removeFromTeam(cardId);
  };
  // ✅ ADD: DRAG & DROP
const onDragStartCard = (cardId) => {
  setDraggingCardId(cardId);
};

const onDropToSlot = async (slotIndex) => {
  if (!draggingCardId) return;

  if (team.includes(draggingCardId)) {
    alert("การ์ดนี้อยู่ในทีมแล้ว");
    return;
  }

  if (team[slotIndex] !== null) {
    alert("ช่องนี้มีนักเตะอยู่แล้ว");
    return;
  }

  const nextTeam = [...team];
  nextTeam[slotIndex] = draggingCardId;
  setTeam(nextTeam);
  await savePlayer({ team: nextTeam });

  setDraggingCardId(null);
};

const onDragOverSlot = (e) => {
  e.preventDefault();
};


  // ---------- farm logic ----------
  useEffect(() => {
    const hasPlayer = team.some((id) => id != null);
    if (!hasPlayer) return;

    const interval = setInterval(() => {
      const activeIds = new Set(team.filter((id) => id != null));

      setPlayerCards((prevCards) => {
        let earned = 0;

        const updated = prevCards.map((card) => {
          if (!activeIds.has(card.id) || card.stamina <= 0) return card;

          const gain = getEarningForCard(card);
          const drain = getStaminaDrain(card);

          earned += gain;

          return {
            ...card,
            stamina: Math.max(0, card.stamina - drain),
          };
        });

        if (earned > 0) {
          setClaimableReward((prev) => prev + earned);
        }

        return updated;
      });
    }, 5000);

    return () => clearInterval(interval);
  }, [team]);

  // ✅ TOP UP WITH SEPOLIA
   const buyCoinsWithSepolia = async (ethAmount) => {
  try {
    if (!walletAddress) {
      alert("กรุณาเชื่อมต่อ Wallet ก่อน");
      return;
    }

    const contract = await getTopupContract();

    // 1. ส่งธุรกรรมไป Blockchain
    const tx = await contract.topup({
      value: ethers.parseEther(ethAmount.toString()),
    });

    // 2. รอยืนยัน
    const receipt = await tx.wait();

    // 3. ส่งไปบันทึก DB
    const res = await fetch("/api/topup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        wallet: walletAddress,
        txHash: receipt.hash,
        ethAmount,
      }),
    });

    const data = await res.json();
    console.log("✅ TOPUP RESPONSE:", data);

    if (!res.ok || !data.success) {
      alert(data?.error || "Topup ล้มเหลว");
      return;
    }

    // ✅ 4. อัปเดตเงินแบบ “ไม่พังแน่นอน”
    setTotalCoin(prev => {
      if (typeof data.totalCoin === "number") {
        return data.totalCoin;
      }
      if (typeof data.addedCoins === "number") {
        return prev + data.addedCoins;
      }
      return prev;
    });

    alert(`เติมสำเร็จ +${data.addedCoins} Coins`);
  } catch (err) {
    console.error("TOPUP ERROR:", err);
    alert("เติม Coins ไม่สำเร็จ");
  }
};


  const claimReward = async () => {
    if (claimableReward <= 0) {
      alert("ยังไม่มีเหรียญให้เคลม");
      return;
    }
    const updatedCoin = totalCoin + claimableReward;
    setTotalCoin(updatedCoin);
    setClaimableReward(0);
    await savePlayer({
      totalCoin: updatedCoin,
      claimableReward: 0,
    });
  };

  const buyEnergy = async (cardId) => {
    const target = playerCards.find((c) => c.id === cardId);
    if (!target) return;

    if (totalCoin < ENERGY_COST) {
      alert("เหรียญไม่พอซื้อ Energy");
      return;
    }

    const updatedCoin = totalCoin - ENERGY_COST;
    const updatedCards = playerCards.map((c) =>
      c.id === cardId ? { ...c, stamina: c.max } : c
    );

    setTotalCoin(updatedCoin);
    setPlayerCards(updatedCards);
    await savePlayer({
      totalCoin: updatedCoin,
      playerCards: updatedCards,
    });
  };

  // ---------- pagination ----------
  const totalPages = Math.max(
    1,
    Math.ceil(playerCards.length / CARDS_PER_PAGE)
  );
  const startIndex = (page - 1) * CARDS_PER_PAGE;
  const pagedCards = playerCards.slice(
    startIndex,
    startIndex + CARDS_PER_PAGE
  );

  // helper หา card จาก team slot
  const getCardInSlot = (slotIndex) => {
    const id = team[slotIndex];
    if (!id) return null;
    return playerCards.find((c) => c.id === id) || null;
  };

  // ---------- UI ----------
  return (
    <>
      {/* NAVBAR */}
      <div className="navbar">
        <h1 className="logo">⚽ NFT Football</h1>

        <div className="nav-links">
          <a href="/">Home</a>
          <a href="/team">Team</a>
          <a href="/marketplace">Marketplace</a>
        </div>

        <div className="coin-box">
          Coins: {Math.floor(totalCoin)} 💰
          <br />
          <span style={{ fontSize: 11 }}>
            Reward: {Math.floor(claimableReward)}
          </span>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {saving && (
            <span style={{ fontSize: 11, opacity: 0.7 }}>Saving...</span>
          )}

          {walletAddress ? (
            <>
              <div className="wallet-pill">
                {shortenAddress(walletAddress)}
              </div>
              <button className="btn small" onClick={logout}>
                Logout
              </button>
            </>
          ) : (
            <button className="btn" onClick={connectWallet}>
              Connect Wallet
            </button>
          )}
        </div>
      </div>

      <div className="container">
        {/* LEFT: PLAYER CARDS */}
        <section>
          <h2>Your Player Cards</h2>
          {loading && <p>Loading...</p>}
          {playerCards.length === 0 && !loading && (
            <p style={{ opacity: 0.7 }}>
              ยังไม่มีการ์ด ลองไปเปิด Pack ที่หน้า Home
            </p>
          )}

          <div
            style={{
              display: "flex",
              gap: 24,
            }}
          >
            {/* การ์ดฝั่งซ้าย */}
            <div style={{ flex: 1 }}>
              <div className="card-grid">
                {pagedCards.map((c, i) => (
  <div
  className="card-item"
  key={`${c.id}-${startIndex + i}`}
  draggable
  onDragStart={() => onDragStartCard(c.id)}
>


                    <img
  src={`/players/${c.id}.png`}
  alt={c.name}
  style={{
    width: "100%",
    height: 140,
    objectFit: "cover",
    borderRadius: 10,
    marginBottom: 10,
  }}
  onError={(e) => {
    e.target.src = "/players/1.png"; // กันกรณีรูปหาย
  }}
/>

                    <p>Grade: {c.grade}</p>
                    <p>
                      Stamina: {c.stamina}/{c.max}
                    </p>

                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 6,
                        marginTop: 8,
                      }}
                    >
                      {team.includes(c.id) ? (
                        <button
                          className="btn small"
                          onClick={() => removeFromTeam(c.id)}
                        >
                          Remove
                        </button>
                      ) : (
                        <button
                          className="btn small"
                          onClick={() => addToTeam(c.id)}
                        >
                          Add
                        </button>
                      )}

                      <button
                        className="btn small glow"
                        onClick={() => buyEnergy(c.id)}
                      >
                        Energy ({ENERGY_COST})
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* pagination */}
              <div
                style={{
                  marginTop: 12,
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  gap: 12,
                  fontSize: 12,
                }}
              >
                <button
                  className="btn small"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Prev
                </button>
                <span>
                  Page {page} / {totalPages}
                </span>
                <button
                  className="btn small"
                  disabled={page >= totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(totalPages, p + 1))
                  }
                >
                  Next
                </button>
              </div>
            </div>

            {/* RIGHT: PITCH 4-3-3 */}
            <div style={{ flex: 1.3 }}>
              <h2>Your Team (4-3-3)</h2>

              <div
                className="pitch"
                style={{
                  borderRadius: 16,
                  padding: 16,
                  background:
                    "linear-gradient(180deg, #0b5f1a 0%, #0a4414 50%, #0b5f1a 100%)",
                  border: "2px solid #3cff73",
                  marginTop: 12,
                }}
              >
                {/* GK row */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    marginBottom: 18,
                  }}
                >
                  {(() => {
                    const pos = FORMATION_433[0]; // GK
                    const card = getCardInSlot(pos.index);
                    return (
                      <TeamSlot
  pos={pos}
  card={card}
  onClick={() => handleSlotClick(pos.index)}
  onDrop={() => onDropToSlot(pos.index)}
  onDragOver={onDragOverSlot}
/>

                    );
                  })()}
                </div>

                {/* DEF row: LB CB CB RB */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: 18,
                  }}
                >
                  {FORMATION_433.slice(1, 5).map((pos) => {
  const card = getCardInSlot(pos.index);

  return (
    <TeamSlot
      key={pos.index}
      pos={pos}
      card={card}
      onClick={() => handleSlotClick(pos.index)}
      onDrop={() => onDropToSlot(pos.index)}
      onDragOver={onDragOverSlot}
    />
  );
})}


                </div>

                {/* DM row (ตัวรับกลางเดี่ยว) */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    marginBottom: 18,
                  }}
                >
                  {(() => {
                    const pos = FORMATION_433[5]; // DM
                    const card = getCardInSlot(pos.index);
                    return (
                      <TeamSlot
  pos={pos}
  card={card}
  onClick={() => handleSlotClick(pos.index)}
  onDrop={() => onDropToSlot(pos.index)}
  onDragOver={onDragOverSlot}
/>

                    );
                  })()}
                </div>

                {/* CM row: สองตัวข้างวงกลมกลาง */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-around",
                    marginBottom: 18,
                  }}
                >
                  {FORMATION_433.slice(1, 5).map((pos) => {
  const card = getCardInSlot(pos.index);

  return (
    <TeamSlot
      key={pos.index}
      pos={pos}
      card={card}
      onClick={() => handleSlotClick(pos.index)}
      onDrop={() => onDropToSlot(pos.index)}
      onDragOver={onDragOverSlot}
    />
  );
})}

                </div>

                {/* ATT row: LF CF RF */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-around",
                  }}
                >
                  {FORMATION_433.slice(1, 5).map((pos) => {
  const card = getCardInSlot(pos.index);

 return (
  <TeamSlot
    key={pos.index}
    pos={pos}
    card={card}
    onClick={() => handleSlotClick(pos.index)}
    onDrop={() => onDropToSlot(pos.index)}
    onDragOver={onDragOverSlot}
  />
);
})}

                </div>
              </div>

              {/* FARM REWARD ที่หน้านี้ */}
              <div style={{ marginTop: 24 }}>
                <h2>Farm Rewards</h2>

                <div className="reward-box">
                  {Math.floor(claimableReward)}
                </div>

                <button className="btn glow" onClick={claimReward}>
                  Claim Reward
                </button>

                {/* ✅ ปุ่ม Top Up Sepolia อยู่ตรงนี้ */}
                <button
                  className="btn glow"
                  style={{ marginTop: 10 }}
                  onClick={() => buyCoinsWithSepolia(0.0001)}
                >
                  ซื้อ 100000 Coins (0.0001 SepoliaETH)
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}


// ===== small sub-component ช่องในสนาม =====
function TeamSlot({ pos, card, onClick, onDrop, onDragOver }) {
  return (
    <div
  onClick={onClick}
  onDrop={onDrop}
  onDragOver={onDragOver}
  style={{

        width: 80,
        height: 100,
        borderRadius: 10,
        border: "2px dashed #eee",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        color: "#fff",
        cursor: card ? "pointer" : "default",
        background: card ? "rgba(0,0,0,0.35)" : "rgba(0,0,0,0.15)",
        fontSize: 12,
        textAlign: "center",
      }}
    >
      <span style={{ fontSize: 11, opacity: 0.7 }}>{pos.label}</span>
      {card ? (
        <>
          <span style={{ fontWeight: "bold", marginTop: 4 }}>
            {card.name}
          </span>
          <span style={{ fontSize: 11 }}>
            G{card.grade} | {card.stamina}/{card.max}
          </span>
        </>
      ) : (
        <span style={{ fontSize: 22, marginTop: 4 }}>+</span>
      )}
    </div>
  );
}
