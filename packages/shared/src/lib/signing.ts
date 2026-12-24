import { ADMIN_REQUEST_MAX_AGE_MS } from "../config/game";

const encoder = new TextEncoder();

export async function signHostToken(secret: string, expiresAt: number) {
  const signature = await signText(secret, `host.${expiresAt}`);
  return `${expiresAt}.${signature}`;
}

export async function verifyHostToken(secret: string, hostToken: string, now: number) {
  const [expiresAtText, signature] = hostToken.split(".");
  const expiresAt = Number(expiresAtText);
  if (!signature || !Number.isFinite(expiresAt) || expiresAt < now) return false;
  return verifyText(secret, `host.${expiresAt}`, signature);
}

export async function signAdminRequest(secret: string, body: string, timestamp: number) {
  const signature = await signText(secret, `${timestamp}.${body}`);
  return `${timestamp}.${signature}`;
}

/**
 * Checks a signed request from the Next.js app to the room. Signatures older than five minutes
 * are refused, so a captured request can't be replayed later.
 */
export async function verifyAdminSignature(
  secret: string,
  signatureHeader: string,
  body: string,
  now: number,
) {
  const [timestampText, signature] = signatureHeader.split(".");
  const timestamp = Number(timestampText);
  if (!signature || !Number.isFinite(timestamp)) return false;
  if (Math.abs(now - timestamp) > ADMIN_REQUEST_MAX_AGE_MS) return false;
  return verifyText(secret, `${timestamp}.${body}`, signature);
}

/** Builds the text an admin request signs, so the method and path can't be swapped on a valid body. */
export function buildAdminSignaturePayload(method: string, adminPath: string, body: string) {
  return `${method.toUpperCase()} ${adminPath}\n${body}`;
}

async function signText(secret: string, text: string) {
  const key = await importHmacKey(secret);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(text));
  return encodeBase64Url(new Uint8Array(signature));
}

async function verifyText(secret: string, text: string, signature: string) {
  const signatureBytes = decodeBase64Url(signature);
  if (!signatureBytes) return false;
  const key = await importHmacKey(secret);
  return crypto.subtle.verify("HMAC", key, signatureBytes, encoder.encode(text));
}

function importHmacKey(secret: string) {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export function encodeBase64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeBase64Url(text: string) {
  try {
    const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(binary, (character) => character.charCodeAt(0));
  } catch {
    return null;
  }
}
