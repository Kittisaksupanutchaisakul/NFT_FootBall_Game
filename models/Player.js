// models/Player.js
import mongoose from "mongoose";

const CardSchema = new mongoose.Schema(
  {
    id: Number,
    name: String,      
    image: String,     
    rating: Number,    
    grade: Number,
    stamina: Number,
    max: Number,
  },
  { _id: false }
);


const PlayerSchema = new mongoose.Schema(
  {
    wallet: { type: String, unique: true, index: true },
    totalCoin: { type: Number, default: 0 },
    claimableReward: { type: Number, default: 0 },
    playerCards: { type: [CardSchema], default: [] },
    team: { type: [Number], default: [] },
    marketplace: { type: [CardSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.models.Player ||
  mongoose.model("Player", PlayerSchema);
