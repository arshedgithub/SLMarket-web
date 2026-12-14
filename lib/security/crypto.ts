import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/*
 * Field-level encryption for sensitive candidate contact data (phone, the
 * email copy in application snapshots). AES-256-GCM, server only.
 *
 * Stored form:  enc:v1:{keyId}:{iv}:{tag}:{ciphertext}   (base64url parts)
 *
 * - JOBS_DATA_KEY     current key, 32 random bytes in base64
 * - JOBS_DATA_KEY_ID  its id (default "k1"), stored with every value
 * - JOBS_DATA_KEYS_PREVIOUS  optional "id:base64,id:base64" of retired keys,
 *   still accepted for decryption during a rotation
 *
 * Every value is bound to a context string ("profile.phone",
 * "application.email") as additional authenticated data, so a ciphertext
 * copied into another field fails to decrypt. Never encrypt fields that
 * search or filters use.
 */

const PREFIX = "enc:v1:";
const IV_BYTES = 12;
const KEY_BYTES = 32;

export class DataKeyError extends Error {}

type Keyring = { currentId: string; keys: Map<string, Buffer> };

function decodeKey(id: string, b64: string): Buffer {
  const key = Buffer.from(b64.trim(), "base64");
  if (key.length !== KEY_BYTES)
    throw new DataKeyError(`Data key "${id}" must be ${KEY_BYTES} bytes`);
  return key;
}

export function loadKeyring(
  env: Record<string, string | undefined> = process.env,
): Keyring {
  const current = env.JOBS_DATA_KEY?.trim();
  if (!current) throw new DataKeyError("JOBS_DATA_KEY is not set");
  const currentId = env.JOBS_DATA_KEY_ID?.trim() || "k1";
  if (!/^[A-Za-z0-9_-]{1,32}$/.test(currentId))
    throw new DataKeyError("JOBS_DATA_KEY_ID must be 1-32 of A-Z a-z 0-9 _ -");
  const keys = new Map<string, Buffer>([[currentId, decodeKey(currentId, current)]]);
  for (const entry of (env.JOBS_DATA_KEYS_PREVIOUS ?? "").split(",")) {
    const [id, b64] = entry.split(":");
    if (id?.trim() && b64?.trim() && !keys.has(id.trim()))
      keys.set(id.trim(), decodeKey(id.trim(), b64));
  }
  return { currentId, keys };
}

const b64url = (b: Buffer) => b.toString("base64url");
const fromB64url = (s: string) => Buffer.from(s, "base64url");

export function isEncrypted(value: string | null | undefined): boolean {
  return typeof value === "string" && value.startsWith(PREFIX);
}

export function encryptField(
  plaintext: string,
  context: string,
  keyring: Keyring = loadKeyring(),
): string {
  const key = keyring.keys.get(keyring.currentId)!;
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(context, "utf8"));
  const ct = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${keyring.currentId}:${b64url(iv)}:${b64url(tag)}:${b64url(ct)}`;
}

// Throws on a wrong context, an unknown key id or any tampering. The error
// message never includes the value.
export function decryptField(
  stored: string,
  context: string,
  keyring: Keyring = loadKeyring(),
): string {
  if (!isEncrypted(stored)) throw new DataKeyError("Value is not encrypted");
  const parts = stored.slice(PREFIX.length).split(":");
  if (parts.length !== 4) throw new DataKeyError("Malformed encrypted value");
  const [keyId, iv, tag, ct] = parts;
  const key = keyring.keys.get(keyId);
  if (!key) throw new DataKeyError(`Unknown data key "${keyId}"`);
  try {
    const decipher = createDecipheriv("aes-256-gcm", key, fromB64url(iv));
    decipher.setAAD(Buffer.from(context, "utf8"));
    decipher.setAuthTag(fromB64url(tag));
    return Buffer.concat([
      decipher.update(fromB64url(ct)),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    throw new DataKeyError("Encrypted value failed authentication");
  }
}

// For a rotation job: true when the value was written with a retired key.
export function needsReencryption(
  stored: string,
  keyring: Keyring = loadKeyring(),
): boolean {
  if (!isEncrypted(stored)) return true;
  return stored.slice(PREFIX.length).split(":")[0] !== keyring.currentId;
}
