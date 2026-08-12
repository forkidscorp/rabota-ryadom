import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";

function configuredSecret() {
  const value = process.env.APP_ENCRYPTION_KEY;
  if (!value && process.env.NODE_ENV === "production") {
    throw new Error("APP_ENCRYPTION_KEY must be configured in production");
  }
  return value || "development-only-change-before-production";
}

function encryptionKey() {
  return createHash("sha256").update(configuredSecret()).digest();
}

export function phoneHash(phone: string) {
  return createHmac("sha256", configuredSecret()).update(phone).digest("hex");
}

export function encryptPhone(phone: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(phone, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:${iv.toString("base64url")}:${tag.toString("base64url")}:${encrypted.toString("base64url")}`;
}

export function decryptPhone(value: string) {
  if (!value.startsWith("enc:")) return value;
  const [, ivValue, tagValue, encryptedValue] = value.split(":");
  try {
    const decipher = createDecipheriv(
      "aes-256-gcm",
      encryptionKey(),
      Buffer.from(ivValue, "base64url"),
    );
    decipher.setAuthTag(Buffer.from(tagValue, "base64url"));
    return Buffer.concat([
      decipher.update(Buffer.from(encryptedValue, "base64url")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return "[не удалось расшифровать]";
  }
}
