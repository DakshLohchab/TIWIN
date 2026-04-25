import mongoose from "mongoose";

const { Schema } = mongoose;

const randomSessionSchema = new Schema(
  {
    participants: [{ type: Schema.Types.ObjectId, ref: "User", required: true }],
    anonymousHandles: {
      type: Map,
      of: String,
      default: {}
    },
    revealRequestedBy: [{ type: Schema.Types.ObjectId, ref: "User" }],
    revealConsentedBy: [{ type: Schema.Types.ObjectId, ref: "User" }],
    identityRevealed: { type: Boolean, default: false },
    status: { type: String, enum: ["active", "skipped", "expired", "ended"], default: "active" },
    expiresAt: { type: Date, required: true }
  },
  { timestamps: true }
);

randomSessionSchema.index({ participants: 1, status: 1 });
randomSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 3600 });

export const RandomSession = mongoose.model("RandomSession", randomSessionSchema);
