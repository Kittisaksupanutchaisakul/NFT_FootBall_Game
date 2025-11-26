"use client";
import { useEffect, useState } from "react";

const marketPlayers = [
  { id: 101, name: "Lionel Messi" },
  { id: 102, name: "Cristiano Ronaldo" },
  { id: 103, name: "Diego Maradona" },
  { id: 104, name: "Pelé" },
  { id: 105, name: "Ronaldinho" },
  { id: 106, name: "Zinedine Zidane" },
  { id: 107, name: "Andrés Iniesta" },
  { id: 108, name: "Xavi Hernández" },
  { id: 109, name: "Thierry Henry" },
  { id: 110, name: "Kaká" },
  { id: 111, name: "Ronaldo Nazário" },
  { id: 112, name: "Paolo Maldini" },
  { id: 113, name: "Franz Beckenbauer" },
  { id: 114, name: "Johan Cruyff" },
  { id: 115, name: "Roberto Carlos" },
  { id: 116, name: "Cafu" },
  { id: 117, name: "Steven Gerrard" },
  { id: 118, name: "Frank Lampard" },
  { id: 119, name: "David Beckham" },
  { id: 120, name: "Andrea Pirlo" },
  { id: 121, name: "Iker Casillas" },
  { id: 122, name: "Gianluigi Buffon" },
  { id: 123, name: "Samuel Eto'o" },
  { id: 124, name: "Didier Drogba" },
  { id: 125, name: "Wayne Rooney" },
  { id: 126, name: "Luis Figo" },
  { id: 127, name: "Arjen Robben" },
  { id: 128, name: "Robin van Persie" },
  { id: 129, name: "Carlos Puyol" },
  { id: 130, name: "Sergio Ramos" },
];

const PRICE = 10000;

function shortenAddress(addr) {
  if (!addr) return "";
  return addr.slice(0, 6) + "..." + addr.slice(-4);
}

export default function MarketplacePage() {
  const [walletAddress, setWalletAddress] = useState("");
  const [playerCards, setPlayerCards] = useState([]);
  const [totalCoin, setTotalCoin] = useState(0);

  // ✅ โหลดข้อมูลผู้เล่น
  async function loadPlayer(addr) {
    const res = await fetch(`/api/player?wallet=${addr}`);
    const data = await res.json();

    setPlayerCards(data.playerCards || []);
    setTotalCoin(data.totalCoin || 0);
  }

  // ✅ Connect Wallet
  async function connectWallet() {
    if (!window.ethereum) {
      alert("กรุณาติดตั้ง MetaMask");
      return;
    }

    const accounts = await window.ethereum.request({
      method: "eth_requestAccounts",
    });

    const addr = accounts[0];
    setWalletAddress(addr);
    loadPlayer(addr);
  }

  // ✅ Auto connect
  useEffect(() => {
    if (!window.ethereum) return;

    window.ethereum
      .request({ method: "eth_accounts" })
      .then((accounts) => {
        if (accounts.length > 0) {
          setWalletAddress(accounts[0]);
          loadPlayer(accounts[0]);
        }
      });
  }, []);

  // ✅ ซื้อการ์ด
  async function buyPlayer(p) {
    if (!walletAddress) {
      alert("กรุณา Connect Wallet");
      return;
    }

    if (totalCoin < PRICE) {
      alert("เหรียญไม่พอ");
      return;
    }

    const alreadyHave = playerCards.some((c) => c.id === p.id);
    if (alreadyHave) {
      alert("คุณมีนักเตะคนนี้อยู่แล้ว");
      return;
    }

    const newCard = {
      id: p.id,
      grade: 3,
      stamina: 100,
      max: 100,
    };

    const updatedCards = [...playerCards, newCard];
    const updatedCoin = totalCoin - PRICE;

    setPlayerCards(updatedCards);
    setTotalCoin(updatedCoin);

    await fetch("/api/player", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        wallet: walletAddress,
        totalCoin: updatedCoin,
        playerCards: updatedCards,
      }),
    });

    alert(`ซื้อ ${p.name} สำเร็จ ✅`);
  }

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

        <div className="coin-box">Coins: {totalCoin} 💰</div>

        {walletAddress ? (
          <div className="wallet-pill">
            {shortenAddress(walletAddress)}
          </div>
        ) : (
          <button className="btn" onClick={connectWallet}>
            Connect Wallet
          </button>
        )}
      </div>

      {/* CONTENT */}
      <div className="container">
        <h2>Global Marketplace (30 Players)</h2>
        <p>ราคาทุกตัว: 10,000 เหรียญ</p>

        <div className="market-grid">
          {marketPlayers.map((c) => {
            const owned = playerCards.some((x) => x.id === c.id);

            return (
              <div className="card-item" key={c.id}>
                <img
  src={`/players/${c.id}.png`}
  alt={c.name}
  style={{
    width: "100%",
    height: 220,
    objectFit: "cover",
    borderRadius: 10,
    marginBottom: 10,
  }}
  onError={(e) => {
    e.target.src = "/players/1.png"; // กันกรณีรูปหาย
  }}
/>

                <p>Grade: 3 (Legendary)</p>
                <p>Price: {PRICE}</p>

                <button
                  className="btn small glow"
                  disabled={owned}
                  onClick={() => buyPlayer(c)}
                >
                  {owned ? "Owned" : "Buy"}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
