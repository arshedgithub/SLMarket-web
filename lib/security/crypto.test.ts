import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  DataKeyError,
  decryptField,
  encryptField,
  isEncrypted,
  loadKeyring,
  needsReencryption,
} from "./crypto";

const k1 = randomBytes(32).toString("base64");
const k2 = randomBytes(32).toString("base64");
const ring = loadKeyring({ JOBS_DATA_KEY: k1, JOBS_DATA_KEY_ID: "k1" });

describe("encryptField / decryptField", () => {
  it("round-trips, including Sinhala and Tamil text", () => {
    for (const plain of ["+94 77 123 4567", "සුනිල්", "கமலா", ""]) {
      const enc = encryptField(plain, "profile.phone", ring);
      expect(isEncrypted(enc)).toBe(true);
      expect(enc).not.toContain(plain || "\u0000");
      expect(decryptField(enc, "profile.phone", ring)).toBe(plain);
    }
  });

  it("uses a fresh IV every time", () => {
    const a = encryptField("same", "profile.phone", ring);
    const b = encryptField("same", "profile.phone", ring);
    expect(a).not.toBe(b);
  });

  it("refuses a value moved to another field", () => {
    const enc = encryptField("+94771234567", "profile.phone", ring);
    expect(() => decryptField(enc, "application.email", ring)).toThrow(
      DataKeyError,
    );
  });

  it("detects tampering", () => {
    const enc = encryptField("+94771234567", "profile.phone", ring);
    const parts = enc.split(":");
    const ct = Buffer.from(parts[5], "base64url");
    ct[0] ^= 1;
    parts[5] = ct.toString("base64url");
    expect(() => decryptField(parts.join(":"), "profile.phone", ring)).toThrow(
      "failed authentication",
    );
  });

  it("never puts the value in an error message", () => {
    const enc = encryptField("secret-phone", "profile.phone", ring);
    try {
      decryptField(enc, "wrong", ring);
    } catch (e) {
      expect(String(e)).not.toContain("secret-phone");
    }
  });
});

describe("key rotation", () => {
  it("decrypts with a previous key and flags the value for re-encryption", () => {
    const old = encryptField("+94770000000", "profile.phone", ring);
    const rotated = loadKeyring({
      JOBS_DATA_KEY: k2,
      JOBS_DATA_KEY_ID: "k2",
      JOBS_DATA_KEYS_PREVIOUS: `k1:${k1}`,
    });
    expect(decryptField(old, "profile.phone", rotated)).toBe("+94770000000");
    expect(needsReencryption(old, rotated)).toBe(true);
    expect(
      needsReencryption(encryptField("x", "profile.phone", rotated), rotated),
    ).toBe(false);
  });

  it("rejects an unknown key id", () => {
    const other = loadKeyring({ JOBS_DATA_KEY: k2, JOBS_DATA_KEY_ID: "k2" });
    const enc = encryptField("x", "profile.phone", ring);
    expect(() => decryptField(enc, "profile.phone", other)).toThrow(
      'Unknown data key "k1"',
    );
  });
});

describe("loadKeyring", () => {
  it("requires a 32-byte key", () => {
    expect(() => loadKeyring({})).toThrow("JOBS_DATA_KEY is not set");
    expect(() =>
      loadKeyring({ JOBS_DATA_KEY: randomBytes(16).toString("base64") }),
    ).toThrow("32 bytes");
  });

  it("validates the key id", () => {
    expect(() =>
      loadKeyring({ JOBS_DATA_KEY: k1, JOBS_DATA_KEY_ID: "bad:id" }),
    ).toThrow(DataKeyError);
  });
});
