import crypto from "crypto";
import { env } from "../config/env.js";

function key() {
  return crypto.createHash("sha256").update(env.CHAT_ENCRYPTION_KEY).digest();
}

export function encryptForStorage(plainText) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const encrypted = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    encryptedPayload: encrypted.toString("base64"),
    encryption: {
      algorithm: "aes-256-gcm-mock",
      iv: iv.toString("base64"),
      authTag: authTag.toString("base64")
    }
  };
}

export function decryptForClient(message) {
  const iv = Buffer.from(message.encryption.iv, "base64");
  const authTag = Buffer.from(message.encryption.authTag, "base64");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key(), iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(message.encryptedPayload, "base64")),
    decipher.final()
  ]);
  return decrypted.toString("utf8");
}

export function createMockE2eEnvelope(plainText) {
  return {
    version: "mock-e2ee-v1",
    ciphertext: Buffer.from(plainText).toString("base64"),
    note: "Replace with client-side public-key encryption before production launch."
  };
}
