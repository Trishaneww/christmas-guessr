import "server-only";
import { timingSafeEqual } from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { HOST_TOKEN_LIFETIME_MS, signHostToken, verifyHostToken } from "@which-christmas/shared";
import { readServerEnv } from "./server-env";

const HOST_COOKIE_NAME = "which-christmas-host";

export function isHostPasswordCorrect(password: string) {
  const expected = Buffer.from(readServerEnv("HOST_PASSWORD"));
  const given = Buffer.from(password);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/**
 * Signs the host in. The cookie holds a host token signed with the room's secret, so the same
 * token both protects /host and lets the host laptop act as host in the game room.
 */
export async function startHostSession() {
  const expiresAt = Date.now() + HOST_TOKEN_LIFETIME_MS;
  const hostToken = await signHostToken(readServerEnv("ROOM_ADMIN_SECRET"), expiresAt);
  (await cookies()).set(HOST_COOKIE_NAME, hostToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    expires: new Date(expiresAt),
  });
}

/** Reads the host token from the cookie, or null when the host isn't signed in or it expired. */
export async function readHostToken() {
  const hostToken = (await cookies()).get(HOST_COOKIE_NAME)?.value;
  if (!hostToken) return null;
  await io();
  const isValid = await verifyHostToken(readServerEnv("ROOM_ADMIN_SECRET"), hostToken, Date.now());
  return isValid ? hostToken : null;
}
