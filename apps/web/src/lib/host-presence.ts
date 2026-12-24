import { AWAY_AFTER_MS, type HostSnapshot, type Presence } from "@which-christmas/shared";

type HostPlayer = HostSnapshot["players"][number];

/** Works out a player's presence between snapshots, so a phone that stops pinging turns away on time. */
export function resolvePresence(player: HostPlayer, serverNow: number): Presence {
  if (player.presence !== "connected") return player.presence;
  if (player.lastSeenAt !== null && serverNow - player.lastSeenAt > AWAY_AFTER_MS) return "away";
  return "connected";
}

export const PRESENCE_LABELS: Record<Presence, string> = {
  connected: "Connected",
  away: "Away",
  notJoined: "Not joined",
};
