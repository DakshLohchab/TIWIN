import mongoose from "mongoose";

const { Schema } = mongoose;

const messageSchema = new Schema(
  {
    conversationType: { type: String, enum: ["match", "random"], required: true },
    match: { type: Schema.Types.ObjectId, ref: "Match" },
    randomSession: { type: Schema.Types.ObjectId, ref: "RandomSession" },
    sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
    receiver: { type: Schema.Types.ObjectId, ref: "User" },
    type: { type: String, enum: ["text", "image"], default: "text" },
    encryptedPayload: { type: String, required: true },
    encryption: {
      algorithm: { type: String, default: "aes-256-gcm-mock" },
      iv: String,
      authTag: String
    },
    mediaUrl: String,
    moderationFlags: [{ type: String }],
    status: { type: String, enum: ["sent", "delivered", "seen"], default: "sent" },
    deliveredAt: Date,
    seenAt: Date
  },
  { timestamps: true }
);

messageSchema.index({ match: 1, createdAt: -1 });
messageSchema.index({ randomSession: 1, createdAt: -1 });

export const Message = mongoose.model("Message", messageSchema);
