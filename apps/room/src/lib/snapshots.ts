import {
  PLAYER_BY_ID,
  PLAYERS,
  TEAMS,
  type HostSnapshot,
  type PlayerSnapshot,
  type Presence,
  type Suggestion,
  type TeamId,
} from "@which-christmas/shared";
import {
  findCurrentRound,
  findPhoto,
  findSessionByPlayer,
  isPhotoComplete,
  type GameState,
} from "./game-state";
import { buildAnswer, findInsiderIds, findPlayerRole } from "./game-engine";
import { predictNextGuesser } from "./guesser-rotation";
import { buildStandings } from "./standings";

export type SnapshotContext = {
  now: number;
  presenceByPlayer: Record<string, Presence>;
  lastSeenAtByPlayer: Map<string, number>;
  suggestionsByPlayer: Map<string, Suggestion>;
};

type PlayerViewer = { playerId: string | null; pendingClaimPlayerId: string | null };

/**
 * Builds what one player's phone may know. Answers and the photo's household only appear once the
 * round is revealed, a team's draft and suggestions only reach that team, other teams' guesses
 * only reach anyone at the reveal, and the photo URL only for the round being played.
 */
export function buildPlayerSnapshot(
  state: GameState,
  viewer: PlayerViewer,
  context: SnapshotContext,
): PlayerSnapshot {
  const player = viewer.playerId ? PLAYER_BY_ID.get(viewer.playerId) : undefined;
  const round = findCurrentRound(state);
  const photo = round ? findPhoto(state, round.photoId) : null;

  return {
    type: "playerSnapshot",
    ...buildTimingFields(state, context.now),
    you: player ? { playerId: player.id, teamId: player.team } : null,
    pendingClaimPlayerId: viewer.pendingClaimPlayerId,
    presenceByPlayer: context.presenceByPlayer,
    round:
      player && round && photo && state.phase === "round"
        ? {
            photoUrl: photo.blobUrl,
            startsAt: round.startsAt,
            endsAt: round.endsAt,
            role: findPlayerRole(state, round, player.id),
            teamGuesserId: round.guesserByTeam[player.team] ?? null,
            teamDraft: round.drafts[player.team] ?? null,
            teamLockIn: round.lockIns[player.team] ?? null,
            suggestions: [...context.suggestionsByPlayer.values()].filter(
              (suggestion) =>
                suggestion.playerId !== player.id &&
                PLAYER_BY_ID.get(suggestion.playerId)?.team === player.team,
            ),
            lockedTeamIds: TEAMS.map((team) => team.id).filter((teamId) => round.lockIns[teamId]),
            firstLockedTeamId: round.firstLockedTeamId,
            winnerPick: round.winnerPicks[player.id] ?? null,
          }
        : null,
    reveal:
      player && round?.results && !round.results.skipped && photo && state.phase !== "round"
        ? { photoUrl: photo.blobUrl, answer: buildAnswer(photo), results: round.results }
        : null,
    standings: buildStandings(state),
    nextGuesserId: player
      ? predictNextGuesser(state, player.team, (playerId) => !!findSessionByPlayer(state, playerId))
      : null,
  };
}

export function buildHostSnapshot(state: GameState, context: SnapshotContext): HostSnapshot {
  const round = findCurrentRound(state);
  const photo = round ? findPhoto(state, round.photoId) : null;

  return {
    type: "hostSnapshot",
    ...buildTimingFields(state, context.now),
    phaseEndsAt: state.phaseEndsAt,
    photos: state.photos
      .toSorted((first, second) => first.order - second.order)
      .map((storedPhoto) => ({ ...storedPhoto, isComplete: isPhotoComplete(storedPhoto) })),
    photoOrder: state.photoOrder,
    players: PLAYERS.map((player) => ({
      playerId: player.id,
      presence: context.presenceByPlayer[player.id] ?? "notJoined",
      lastSeenAt: context.lastSeenAtByPlayer.get(player.id) ?? null,
      joinedAt: findSessionByPlayer(state, player.id)?.connectedAt ?? null,
    })),
    takeoverRequests: state.takeoverRequests.map(({ id, playerId, requestedAt }) => ({
      id,
      playerId,
      requestedAt,
    })),
    round:
      round && photo
        ? {
            photoId: round.photoId,
            startsAt: round.startsAt,
            endsAt: round.endsAt,
            guesserByTeam: round.guesserByTeam,
            drafts: round.drafts,
            lockIns: round.lockIns,
            winnerPicks: round.winnerPicks,
            insiderIds: findInsiderIds(photo),
            results: round.results,
          }
        : null,
    standings: buildStandings(state),
    nextGuesserByTeam: Object.fromEntries(
      TEAMS.map((team) => [
        team.id,
        predictNextGuesser(state, team.id, (playerId) => !!findSessionByPlayer(state, playerId)),
      ]),
    ) as Partial<Record<TeamId, string | null>>,
  };
}

function buildTimingFields(state: GameState, now: number) {
  return {
    serverNow: now,
    phase: state.phase,
    pausedAt: state.pausedAt,
    roundNumber: state.roundIndex + 1,
    roundCount: state.phase === "lobby" ? state.photos.filter(isPhotoComplete).length : state.photoOrder.length,
  };
}
