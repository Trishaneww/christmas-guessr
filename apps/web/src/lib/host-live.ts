import type { HostSnapshot, Presence, TeamId } from "@which-christmas/shared";
import { PRESENCE_LABELS, resolvePresence } from "./host-presence";

export const PHASE_LABELS: Record<HostSnapshot["phase"], string> = {
  lobby: "Lobby",
  round: "Round running",
  reveal: "Reveal",
  standings: "Standings",
  waiting: "Waiting for you to tap Next",
  final: "Final",
};

/** Finds the deadline the host's big countdown shows: the round's end, or the next automatic step. */
export function findLiveDeadline(snapshot: HostSnapshot) {
  if (snapshot.phase === "round" && snapshot.round) return snapshot.round.endsAt;
  if (snapshot.phase === "reveal" || snapshot.phase === "standings") return snapshot.phaseEndsAt;
  return null;
}

export type TeamRoundStatus = { label: string; isLockedIn: boolean; presence: Presence | null };

/** Describes where a team stands this round, for its card on the host's live view. */
export function describeTeamRoundStatus(snapshot: HostSnapshot, teamId: TeamId, serverNow: number): TeamRoundStatus {
  const round = snapshot.round;
  const isRound = snapshot.phase === "round";
  const guesserId = findTeamGuesserId(snapshot, teamId);
  const guesser = guesserId ? snapshot.players.find((player) => player.playerId === guesserId) : undefined;

  if (round?.lockIns[teamId]) return { label: "Locked in", isLockedIn: true, presence: null };
  if (!guesser) return { label: isRound ? "Sitting out" : "No guesser yet", isLockedIn: false, presence: null };
  const presence = resolvePresence(guesser, serverNow);
  if (isRound && presence === "connected") return { label: "Guessing", isLockedIn: false, presence };
  return { label: PRESENCE_LABELS[presence], isLockedIn: false, presence };
}

export function findTeamGuesserId(snapshot: HostSnapshot, teamId: TeamId) {
  const round = snapshot.round;
  if (snapshot.phase === "round" && round) return round.guesserByTeam[teamId] ?? null;
  return snapshot.nextGuesserByTeam[teamId] ?? null;
}
