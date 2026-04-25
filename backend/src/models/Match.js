import mongoose from "mongoose";

const { Schema } = mongoose;

const matchSchema = new Schema(
  {
    participants: [{ type: Schema.Types.ObjectId, ref: "User", required: true }],
    likedBy: [{ type: Schema.Types.ObjectId, ref: "User" }],
    passedBy: [{ type: Schema.Types.ObjectId, ref: "User" }],
    status: { type: String, enum: ["pending", "matched", "closed"], default: "pending" },
    matchedAt: Date,
    lastMessageAt: Date
  },
  { timestamps: true }
);

matchSchema.index({ participants: 1, status: 1 });
matchSchema.index({ matchedAt: -1 });

export const Match = mongoose.model("Match", matchSchema);
