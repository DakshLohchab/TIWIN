import mongoose from "mongoose";

const { Schema } = mongoose;

const reportSchema = new Schema(
  {
    reporter: { type: Schema.Types.ObjectId, ref: "User", required: true },
    targetUser: { type: Schema.Types.ObjectId, ref: "User", required: true },
    targetMessage: { type: Schema.Types.ObjectId, ref: "Message" },
    reason: {
      type: String,
      enum: ["harassment", "underage", "spam", "impersonation", "explicit_content", "other"],
      required: true
    },
    details: { type: String, maxlength: 1000 },
    status: { type: String, enum: ["open", "reviewing", "resolved", "dismissed"], default: "open" },
    action: { type: String, enum: ["none", "warning", "suspension", "ban"], default: "none" },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    resolvedAt: Date
  },
  { timestamps: true }
);

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ targetUser: 1 });

export const Report = mongoose.model("Report", reportSchema);
