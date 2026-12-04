import mongoose from "mongoose";

const extensionTokenSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    label: {
      type: String,
      trim: true,
      default: "Chrome Extension",
      maxlength: 80
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    tokenPrefix: {
      type: String,
      required: true,
      trim: true
    },
    lastUsedAt: { type: Date, default: null },
    revokedAt: { type: Date, default: null },
    expiresAt: { type: Date, required: true },
    scopes: {
      type: [String],
      default: ["extension:read", "extension:job-write", "extension:match"]
    }
  },
  { timestamps: true }
);

export const ExtensionToken = mongoose.model("ExtensionToken", extensionTokenSchema);
