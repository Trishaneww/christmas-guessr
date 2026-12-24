import type { PlayerSnapshot } from "@which-christmas/shared";

export type PlayerScreenType =
  | "connecting"
  | "removed"
  | "join"
  | "lobby"
  | "getReady"
  | "insider"
  | "lockedIn"
  | "guessing"
  | "reveal"
  | "standings"
  | "final";

export function selectPlayerScreen(
  snapshot: PlayerSnapshot | null,
  isKicked: boolean,
  serverNow: number,
): PlayerScreenType {
  if (isKicked) return "removed";
  if (!snapshot) return "connecting";
  if (!snapshot.you) return "join";

  switch (snapshot.phase) {
    case "lobby":
      return "lobby";
    case "round": {
      const round = snapshot.round;
      if (!round) return "standings";
      if ((snapshot.pausedAt ?? serverNow) < round.startsAt) return "getReady";
      if (round.role === "insider") return "insider";
      if (round.teamLockIn) return "lockedIn";
      return "guessing";
    }
    case "reveal":
      return snapshot.reveal ? "reveal" : "standings";
    case "standings":
    case "waiting":
      return "standings";
    case "final":
      return "final";
  }
}
