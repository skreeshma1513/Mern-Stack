const crypto = require("crypto");

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

const encodeBase32 = (buffer) => {
  let result = "";
  let value = 0;
  let bits = 0;

  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;

    while (bits >= 5) {
      result += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }

    value &= (1 << bits) - 1;
  }

  if (bits > 0) {
    result += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return result;
};

const decodeBase32 = (value) => {
  const normalized = value.replace(/=+$/g, "").toUpperCase();
  if (!normalized || !/^[A-Z2-7]+$/.test(normalized)) {
    throw new Error("Invalid authenticator secret");
  }

  const bytes = [];
  let buffer = 0;
  let bits = 0;

  for (const character of normalized) {
    buffer = (buffer << 5) | BASE32_ALPHABET.indexOf(character);
    bits += 5;

    if (bits >= 8) {
      bytes.push((buffer >>> (bits - 8)) & 255);
      bits -= 8;
    }

    buffer &= (1 << bits) - 1;
  }

  return Buffer.from(bytes);
};

const generateSecret = () => encodeBase32(crypto.randomBytes(20));

const getTotp = (secret, timestamp = Date.now()) => {
  const counter = BigInt(Math.floor(timestamp / 30000));
  const counterBuffer = Buffer.alloc(8);
  counterBuffer.writeBigUInt64BE(counter);

  const digest = crypto
    .createHmac("sha1", decodeBase32(secret))
    .update(counterBuffer)
    .digest();
  const offset = digest[digest.length - 1] & 15;
  const binary =
    ((digest[offset] & 127) << 24) |
    ((digest[offset + 1] & 255) << 16) |
    ((digest[offset + 2] & 255) << 8) |
    (digest[offset + 3] & 255);

  return String(binary % 1000000).padStart(6, "0");
};

const getVerifiedTotpCounter = (secret, code, timestamp = Date.now()) => {
  if (!/^\d{6}$/.test(code || "")) return null;

  const received = Buffer.from(code);
  for (const offset of [-30000, 0, 30000]) {
    const adjustedTime = timestamp + offset;
    const expected = Buffer.from(getTotp(secret, adjustedTime));
    if (crypto.timingSafeEqual(received, expected)) {
      return Math.floor(adjustedTime / 30000);
    }
  }

  return null;
};

const verifyTotp = (secret, code, timestamp = Date.now()) =>
  getVerifiedTotpCounter(secret, code, timestamp) !== null;

const getEncryptionKey = () => {
  const value = process.env.TOTP_ENCRYPTION_KEY;
  if (!/^[a-f0-9]{64}$/i.test(value || "")) {
    throw new Error("TOTP_ENCRYPTION_KEY must be set to a 64-character hex key");
  }

  return Buffer.from(value, "hex");
};

const encryptSecret = (secret) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(secret, "utf8"),
    cipher.final()
  ]);

  return [
    iv.toString("hex"),
    cipher.getAuthTag().toString("hex"),
    encrypted.toString("hex")
  ].join(":");
};

const decryptSecret = (value) => {
  const [ivHex, tagHex, encryptedHex] = value.split(":");
  if (!ivHex || !tagHex || !encryptedHex) {
    throw new Error("Stored authenticator secret is invalid");
  }

  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    Buffer.from(ivHex, "hex")
  );
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));

  return Buffer.concat([
    decipher.update(Buffer.from(encryptedHex, "hex")),
    decipher.final()
  ]).toString("utf8");
};

module.exports = {
  generateSecret,
  getTotp,
  getVerifiedTotpCounter,
  verifyTotp,
  encryptSecret,
  decryptSecret
};
