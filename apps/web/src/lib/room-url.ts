import { ROOM_ID, ROOM_PARTY } from "@which-christmas/shared";

export const ROOM_HOST = process.env.NEXT_PUBLIC_ROOM_HOST ?? "localhost:8787";

export const GAME_URL = process.env.NEXT_PUBLIC_GAME_URL ?? "http://localhost:3000";

export function buildRoomHttpUrl(path: string) {
  const protocol = isLocalHost(ROOM_HOST) ? "http" : "https";
  return `${protocol}://${ROOM_HOST}/parties/${ROOM_PARTY}/${ROOM_ID}${path}`;
}

export function buildJoinUrl() {
  return `${GAME_URL.replace(/\/$/, "")}/play`;
}

function isLocalHost(host: string) {
  return host.startsWith("localhost") || host.startsWith("127.0.0.1");
}
