"use client";

import { useEffect, useState } from "react";

const ENERGY_COST = 20;

// ---------------- utils ----------------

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

// ---------------- main page ----------------

export default function HomePage() {
  const [walletAddress, setWalletAddress] = useState("");
  const [totalCoin, setTotalCoin] = useState(0);
  const [claimableReward, setClaimableReward] = useState(0);
  const [playerCards, setPlayerCards] = useState([]);
  const [team, setTeam] = useState(new Array(11).fill(undefined));

  const [saving, setSaving] = useState(false);
  const [loadingPlayer, setLoadingPlayer] = useState(false);

  const [sellModal, setSellModal] = useState({ open: false, cardId: null });
  const [packAnim, setPackAnim] = useState(null);

  // ---------- SERVER ----------

  async function loadPlayerFromServer(addr) {
    try {
      setLoadingPlayer(true);
      const res = await fetch(`/api/player?wallet=${addr}`);
      const data = await res.json();

      setTotalCoin(data.totalCoin ?? 0);
      setClaimableReward(data.claimableReward ?? 0);
      setPlayerCards(data.playerCards ?? []);
      setTeam(data.team ?? new Array(11).fill(undefined));
    } catch (err) {
      console.error(err);
      alert("โหลดข้อมูลไม่สำเร็จ");
    } finally {
      setLoadingPlayer(false);
    }
  }

  async function saveToServer(showAlert = true) {
    if (!walletAddress) return;

    try {
      setSaving(true);
      await fetch("/api/player", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wallet: walletAddress,
          totalCoin,
          claimableReward,
          playerCards,
          team,
        }),
      });

      if (showAlert) alert("บันทึกเรียบร้อย ✅");
    } catch (err) {
      console.error(err);
      alert("บันทึกไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  }

  // ---------- WALLET ----------

  async function connectWallet() {
    if (!window.ethereum) return alert("ต้องติดตั้ง MetaMask");

    const accounts = await window.ethereum.request({
      method: "eth_requestAccounts",
    });

    const addr = accounts[0];
    setWalletAddress(addr);
    loadPlayerFromServer(addr);
  }

  async function logout() {
    await saveToServer(false);
    setWalletAddress("");
    setPlayerCards([]);
    setTeam(new Array(11).fill(undefined));
    setTotalCoin(0);
    setClaimableReward(0);
  }

  useEffect(() => {
    if (!window.ethereum) return;

    window.ethereum.request({ method: "eth_accounts" }).then((acc) => {
      if (acc.length > 0) {
        setWalletAddress(acc[0]);
        loadPlayerFromServer(acc[0]);
      }
    });
  }, []);

  // ---------- PACK SYSTEM ----------

  const openPack = async (grade) => {
    if (!walletAddress) return alert("กรุณา Connect Wallet");
    if (packAnim) return;

    setPackAnim({ status: "opening", grade });

    setTimeout(async () => {
      const res = await fetch(`/api/random-player?grade=${grade}`);
      const card = await res.json();

      const newCard = {
        id: card.id,
        name: card.name,
        grade,
        stamina: card.minStamina,
        max: card.maxStamina,
        image: card.image,
        rating: card.rating,
      };

      setPackAnim({ status: "reveal", grade, card: newCard });

      const updatedCards = [...playerCards, newCard];
      setPlayerCards(updatedCards);

      await fetch("/api/player", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wallet: walletAddress,
          totalCoin,
          claimableReward,
          playerCards: updatedCards,
          team,
        }),
      });

      setTimeout(() => setPackAnim(null), 1500);
    }, 1200);
  };

  // ---------- TEAM ----------

  const addToTeam = (id) => {
    setTeam((prev) => {
      if (prev.includes(id)) return prev;
      const index = prev.findIndex((x) => !x);
      if (index === -1) return prev;

      const next = [...prev];
      next[index] = id;
      return next;
    });
  };

  const removeFromTeam = (id) => {
    setTeam((prev) => prev.map((x) => (x === id ? undefined : x)));
  };

  // ---------- FARM ----------

  useEffect(() => {
    const interval = setInterval(() => {
      const activeIds = new Set(team.filter(Boolean));

      setPlayerCards((prev) => {
        let earned = 0;

        const updated = prev.map((c) => {
          if (!activeIds.has(c.id) || c.stamina <= 0) return c;

          earned += getEarningForCard(c);

          return { ...c, stamina: Math.max(0, c.stamina - getStaminaDrain(c)) };
        });

        if (earned > 0) setClaimableReward((x) => x + earned);
        return updated;
      });
    }, 5000);

    return () => clearInterval(interval);
  }, [team]);

  const claimReward = () => {
    if (claimableReward <= 0) return alert("ยังไม่มีเหรียญให้เคลม");
    setTotalCoin((c) => c + claimableReward);
    setClaimableReward(0);
  };

  const buyEnergy = (id) => {
    if (totalCoin < ENERGY_COST) return alert("เหรียญไม่พอ");
    setTotalCoin((c) => c - ENERGY_COST);
    setPlayerCards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, stamina: c.max } : c))
    );
  };

  // ---------- SELL ----------

  const confirmSell = async () => {
    const card = playerCards.find((c) => c.id === sellModal.cardId);
    if (!card) return;

    const sellPrice =
      card.grade === 1 ? 50 : card.grade === 2 ? 100 : 200;

    const updatedCards = playerCards.filter((c) => c.id !== card.id);
    const updatedTeam = team.map((x) => (x === card.id ? undefined : x));
    const updatedCoin = totalCoin + sellPrice;

    setPlayerCards(updatedCards);
    setTeam(updatedTeam);
    setTotalCoin(updatedCoin);
    setSellModal({ open: false, cardId: null });

    await fetch("/api/player", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        wallet: walletAddress,
        totalCoin: updatedCoin,
        claimableReward,
        playerCards: updatedCards,
        team: updatedTeam,
      }),
    });

    alert(`ขาย ${card.name} ได้ ${sellPrice} เหรียญ ✅`);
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

        <div style={{ display: "flex", gap: 8 }}>
          {walletAddress && (
            <button className="btn small" onClick={saveToServer} disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </button>
          )}

          {walletAddress ? (
            <>
              <div className="wallet-pill">
                {loadingPlayer ? "Loading..." : shortenAddress(walletAddress)}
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

      {/* MAIN */}
      <div className="container">
        <section>
          <h2>Open Card Packs</h2>
          <div className="pack-row">
            <div className="pack bronze" onClick={() => openPack(1)}>
              <h3>Bronze Pack</h3>
              <p>Grade 1</p>
            </div>

            <div className="pack silver" onClick={() => openPack(2)}>
              <h3>Silver Pack</h3>
              <p>Grade 2</p>
            </div>

            <div className="pack gold" onClick={() => openPack(3)}>
              <h3>Gold Pack</h3>
              <p>Grade 3</p>
            </div>
          </div>
        </section>

        <section>
          <h2>Your Player Cards</h2>
          <div className="card-grid">
            {playerCards.map((c, i) => (
   <div
    key={`${c.id}-${i}`}
    className="card-item"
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

                <div className="card-actions">
                  {!team.includes(c.id) ? (
                    <button className="btn small" onClick={() => addToTeam(c.id)}>
                      Add
                    </button>
                  ) : (
                    <button
                      className="btn small"
                      onClick={() => removeFromTeam(c.id)}
                    >
                      Remove
                    </button>
                  )}

                  <button
                    className="btn small"
                    onClick={() => setSellModal({ open: true, cardId: c.id })}
                  >
                    Sell
                  </button>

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
        </section>
      </div>

      {/* PACK ANIMATION */}
      {packAnim && (
        <div className="pack-overlay">
          <div
            className={`pack-card grade-${packAnim.grade} ${
              packAnim.status === "opening" ? "spin" : "reveal"
            }`}
          >
            {packAnim.status === "opening" && (
              <p className="pack-text">Opening pack...</p>
            )}

            {packAnim.status === "reveal" && packAnim.card && (
              <>
                <p className="pack-text">New Player!</p>
                <p className="pack-card-id">{packAnim.card.name}</p>
                <p>Grade {packAnim.card.grade}</p>
                <p>
                  Stamina {packAnim.card.stamina}/{packAnim.card.max}
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {/* SELL POPUP */}
      {sellModal.open && (
        <div className="popup-bg">
          <div className="popup">
            <h3>Sell Card</h3>

            <div className="popup-btn-row">
              <button className="btn glow" onClick={confirmSell}>
                Confirm
              </button>
              <button
                className="btn"
                onClick={() => setSellModal({ open: false, cardId: null })}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
