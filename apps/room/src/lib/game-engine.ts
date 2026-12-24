import {
  AFTER_FIRST_LOCK_IN_MS,
  GET_READY_MS,
  GUESSER_HANDOFF_AFTER_MS,
  LOCK_IN_GRACE_MS,
  PLAYER_BY_ID,
  REVEAL_DURATION_MS,
  ROUND_DURATION_MS,
  STANDINGS_DURATION_MS,
  TEAMS,
  type Answer,
  type ErrorCode,
  type Guess,
  type Pin,
  type PlayerRole,
  type TeamId,
} from "@which-christmas/shared";
import {
  buildInitialRotation,
  findCurrentRound,
  findPhoto,
  findSessionByPlayer,
  isPhotoComplete,
  type GameState,
  type Round,
  type StoredPhoto,
} from "./game-state";
import {
  movePlayerToBackOfRotation,
  movePlayerToFrontOfRotation,
  pickNextGuesser,
} from "./guesser-rotation";
import { buildSkippedRoundResults, calculateRoundResults } from "./round-results";

export class GameError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
  }
}

export type PresenceLookup = { isConnected: (playerId: string) => boolean };

export function startGame(state: GameState, now: number, presence: PresenceLookup) {
  if (state.phase !== "lobby") throw new GameError("wrong_phase", "The game has already started.");
  const photoOrder = state.photos
    .filter(isPhotoComplete)
    .toSorted((first, second) => first.order - second.order)
    .map((photo) => photo.id);
  if (!photoOrder.length) {
    throw new GameError("photos_incomplete", "Add at least one photo with a full answer first.");
  }

  state.photoOrder = photoOrder;
  state.rounds = [];
  startRound(state, 0, now, presence);
}

export function goToNextRound(state: GameState, now: number, presence: PresenceLookup) {
  if (!["reveal", "standings", "waiting"].includes(state.phase)) {
    throw new GameError("wrong_phase", "Next is only available after a round ends.");
  }
  const nextRoundIndex = state.roundIndex + 1;
  if (nextRoundIndex >= state.photoOrder.length) {
    state.phase = "final";
    state.phaseEndsAt = null;
    state.pausedAt = null;
    return;
  }
  startRound(state, nextRoundIndex, now, presence);
}

function startRound(state: GameState, roundIndex: number, now: number, presence: PresenceLookup) {
  const photoId = state.photoOrder[roundIndex];
  const photo = photoId ? findPhoto(state, photoId) : null;
  if (!photo) throw new GameError("not_found", "That photo no longer exists.");

  const startsAt = now + GET_READY_MS;
  const round: Round = {
    photoId: photo.id,
    createdAt: now,
    startsAt,
    endsAt: startsAt + ROUND_DURATION_MS,
    guesserByTeam: {},
    guesserOfflineSinceByTeam: {},
    drafts: {},
    lockIns: {},
    winnerPicks: {},
    firstLockedTeamId: null,
    results: null,
  };
  for (const team of TEAMS) {
    round.guesserByTeam[team.id] = pickNextGuesser(state, team.id, (playerId) =>
      canGuess(state, photo, playerId, presence),
    );
  }

  state.rounds[roundIndex] = round;
  state.roundIndex = roundIndex;
  state.phase = "round";
  state.phaseEndsAt = null;
  state.pausedAt = null;
}

function canGuess(state: GameState, photo: StoredPhoto, playerId: string, presence: PresenceLookup) {
  return (
    findSessionByPlayer(state, playerId) !== null &&
    presence.isConnected(playerId) &&
    !isInsider(photo, playerId)
  );
}

/** Checks whether a player sent in this photo. Only the submitter sits out and picks a winner; their family plays. */
export function isInsider(photo: StoredPhoto, playerId: string) {
  return photo.submitterPlayerId === playerId;
}

export function findInsiderIds(photo: StoredPhoto) {
  return photo.submitterPlayerId ? [photo.submitterPlayerId] : [];
}

export function findPlayerRole(state: GameState, round: Round, playerId: string): PlayerRole {
  const photo = findPhoto(state, round.photoId);
  if (photo && isInsider(photo, playerId)) return "insider";
  const teamId = PLAYER_BY_ID.get(playerId)?.team;
  return teamId && round.guesserByTeam[teamId] === playerId ? "guesser" : "teammate";
}

type GuessFields = { year?: number; pin?: Pin };

export function saveDraft(state: GameState, playerId: string, fields: GuessFields) {
  const { round, teamId } = requireActiveGuesser(state, playerId);
  if (round.lockIns[teamId]) throw new GameError("already_locked", "Your team already locked in.");

  const previousDraft = round.drafts[teamId] ?? { year: null, pin: null };
  round.drafts[teamId] = {
    year: fields.year ?? previousDraft.year,
    pin: fields.pin ?? previousDraft.pin,
  };
}

/**
 * Locks in a team's guess. The first lock-in of the round cuts everyone's deadline to 15 seconds
 * from now (never extends it); lock-ins up to one second after the deadline still count, to cover
 * slow networks. When every team that has a guesser has locked in, the round closes.
 * @returns Whether the deadline moved, so the room can broadcast it straight away.
 */
export function lockInGuess(
  state: GameState,
  playerId: string,
  guess: { year: number; pin: Pin },
  now: number,
) {
  const { round, teamId } = requireActiveGuesser(state, playerId);
  if (round.lockIns[teamId]) throw new GameError("already_locked", "Your team already locked in.");
  if (now < round.startsAt) throw new GameError("too_early", "The round hasn't started yet.");
  if (now > round.endsAt + LOCK_IN_GRACE_MS) throw new GameError("too_late", "Time's up.");

  round.lockIns[teamId] = { ...guess, lockedAt: now };
  round.drafts[teamId] = guess;

  let hasDeadlineChanged = false;
  if (!round.firstLockedTeamId) {
    round.firstLockedTeamId = teamId;
    const shortenedEndsAt = Math.min(round.endsAt, now + AFTER_FIRST_LOCK_IN_MS);
    hasDeadlineChanged = shortenedEndsAt !== round.endsAt;
    round.endsAt = shortenedEndsAt;
  }

  if (haveAllGuessingTeamsLockedIn(round)) closeRound(state, now);
  return { hasDeadlineChanged };
}

function haveAllGuessingTeamsLockedIn(round: Round) {
  const guessingTeamIds = TEAMS.map((team) => team.id).filter((teamId) => round.guesserByTeam[teamId]);
  return guessingTeamIds.length > 0 && guessingTeamIds.every((teamId) => round.lockIns[teamId]);
}

export function pickWinner(state: GameState, playerId: string, pickedTeamId: TeamId) {
  const round = requireRunningRound(state);
  const photo = findPhoto(state, round.photoId);
  const player = PLAYER_BY_ID.get(playerId);
  if (!photo || !player || !isInsider(photo, playerId)) {
    throw new GameError("not_allowed", "Only insiders pick the winner.");
  }
  if (pickedTeamId === player.team) throw new GameError("not_allowed", "Pick one of the other teams.");
  round.winnerPicks[playerId] = pickedTeamId;
}

function requireRunningRound(state: GameState) {
  const round = findCurrentRound(state);
  if (state.phase !== "round" || !round) throw new GameError("wrong_phase", "No round is running.");
  if (state.pausedAt !== null) throw new GameError("wrong_phase", "The game is paused.");
  return round;
}

function requireActiveGuesser(state: GameState, playerId: string) {
  const round = requireRunningRound(state);
  const teamId = PLAYER_BY_ID.get(playerId)?.team;
  if (!teamId || round.guesserByTeam[teamId] !== playerId) {
    throw new GameError("not_allowed", "Only your team's guesser can do that.");
  }
  return { round, teamId };
}

/**
 * Closes the running round: a team that never locked in has its guesser's draft submitted as it
 * stands (a missing year or pin scores 0), then the reveal starts.
 */
export function closeRound(state: GameState, now: number) {
  const round = findCurrentRound(state);
  const photo = round ? findPhoto(state, round.photoId) : null;
  if (state.phase !== "round" || !round || !photo) {
    throw new GameError("wrong_phase", "No round is running.");
  }

  const guessByTeam: Partial<Record<TeamId, Guess>> = {};
  for (const team of TEAMS) {
    const lockIn = round.lockIns[team.id];
    guessByTeam[team.id] = lockIn ? { year: lockIn.year, pin: lockIn.pin } : round.drafts[team.id];
  }

  round.results = calculateRoundResults({
    answer: buildAnswer(photo),
    guesserByTeam: round.guesserByTeam,
    guessByTeam,
    winnerPicks: Object.entries(round.winnerPicks).flatMap(([pickerId, pickedTeamId]) => {
      const pickerTeamId = PLAYER_BY_ID.get(pickerId)?.team;
      return pickerTeamId ? [{ pickerTeamId, pickedTeamId }] : [];
    }),
  });
  state.phase = "reveal";
  state.phaseEndsAt = now + REVEAL_DURATION_MS;
  state.pausedAt = null;
}

export function buildAnswer(photo: StoredPhoto): Answer {
  if (!isPhotoComplete(photo) || photo.year === null || !photo.pin) {
    throw new GameError("photos_incomplete", "This photo is missing its answer.");
  }
  return {
    year: photo.year,
    pin: photo.pin,
    placeLabel: photo.placeLabel,
    submitterPlayerId: photo.submitterPlayerId,
    isSentByHost: photo.isSentByHost,
  };
}

export function skipRound(state: GameState) {
  const round = findCurrentRound(state);
  if (state.phase !== "round" || !round) throw new GameError("wrong_phase", "No round is running.");
  round.results = buildSkippedRoundResults();
  state.phase = "waiting";
  state.phaseEndsAt = null;
  state.pausedAt = null;
}

export function endGame(state: GameState) {
  if (state.phase === "lobby") throw new GameError("wrong_phase", "The game hasn't started.");
  const round = findCurrentRound(state);
  if (state.phase === "round" && round) round.results = buildSkippedRoundResults();
  state.phase = "final";
  state.phaseEndsAt = null;
  state.pausedAt = null;
}

/** Resets the game to the lobby. Photos and joined players stay, so nobody has to rejoin. */
export function resetGame(state: GameState) {
  state.phase = "lobby";
  state.photoOrder = [];
  state.roundIndex = -1;
  state.rounds = [];
  state.pausedAt = null;
  state.phaseEndsAt = null;
  state.rotationByTeam = buildInitialRotation();
}

export function pauseGame(state: GameState, now: number) {
  if (!["round", "reveal", "standings"].includes(state.phase)) {
    throw new GameError("wrong_phase", "Nothing is running to pause.");
  }
  if (state.pausedAt !== null) return;
  state.pausedAt = now;
}

/** Resumes the game, pushing every running timer back by however long the pause lasted. */
export function resumeGame(state: GameState, now: number) {
  if (state.pausedAt === null) return;
  const pausedAt = state.pausedAt;
  const pausedForMs = now - pausedAt;
  const round = findCurrentRound(state);
  if (state.phase === "round" && round) {
    round.startsAt += pausedForMs;
    round.endsAt += pausedForMs;
    for (const team of TEAMS) {
      const offlineSince = round.guesserOfflineSinceByTeam[team.id];
      if (offlineSince === undefined) continue;
      const offlineBeforePauseMs = Math.max(0, pausedAt - offlineSince);
      round.guesserOfflineSinceByTeam[team.id] = now - offlineBeforePauseMs;
    }
  }
  if (state.phaseEndsAt !== null) state.phaseEndsAt += pausedForMs;
  state.pausedAt = null;
}

export function extendTime(state: GameState, seconds: number) {
  const round = findCurrentRound(state);
  if (state.phase !== "round" || !round) throw new GameError("wrong_phase", "No round is running.");
  round.endsAt += seconds * 1000;
}

export function setGuesser(
  state: GameState,
  teamId: TeamId,
  playerId: string,
  now: number,
  presence: PresenceLookup,
) {
  const player = PLAYER_BY_ID.get(playerId);
  if (player?.team !== teamId) throw new GameError("not_allowed", "That player isn't on this team.");

  const round = findCurrentRound(state);
  if (state.phase !== "round" || !round) {
    movePlayerToFrontOfRotation(state, teamId, playerId);
    return;
  }

  const photo = findPhoto(state, round.photoId);
  if (photo && isInsider(photo, playerId)) {
    throw new GameError("not_allowed", "The submitter can't guess on their own photo.");
  }
  round.guesserByTeam[teamId] = playerId;
  if (presence.isConnected(playerId)) delete round.guesserOfflineSinceByTeam[teamId];
  else round.guesserOfflineSinceByTeam[teamId] = now;
  movePlayerToBackOfRotation(state, teamId, playerId);
}

export function markGuesserOffline(state: GameState, playerId: string, now: number) {
  const round = findCurrentRound(state);
  const teamId = PLAYER_BY_ID.get(playerId)?.team;
  if (state.phase !== "round" || !round || !teamId) return false;
  if (round.guesserByTeam[teamId] !== playerId || round.lockIns[teamId]) return false;
  round.guesserOfflineSinceByTeam[teamId] ??= now;
  return true;
}

export function markGuesserOnline(state: GameState, playerId: string) {
  const round = findCurrentRound(state);
  const teamId = PLAYER_BY_ID.get(playerId)?.team;
  if (!round || !teamId || round.guesserByTeam[teamId] !== playerId) return false;
  if (round.guesserOfflineSinceByTeam[teamId] === undefined) return false;
  delete round.guesserOfflineSinceByTeam[teamId];
  return true;
}

/**
 * Runs every timer that is due: guesser handoffs after 10 seconds offline, the round closing one
 * second after its deadline (the lock-in grace), and the reveal and standings moving on by
 * themselves. Nothing moves while the game is paused.
 * @returns Whether anything changed.
 */
export function advanceTimers(state: GameState, now: number, presence: PresenceLookup) {
  if (state.pausedAt !== null) return false;
  let hasChanged = false;
  const round = findCurrentRound(state);

  if (state.phase === "round" && round) {
    hasChanged = handOffOfflineGuessers(state, round, now, presence) || hasChanged;
    if (now >= round.endsAt + LOCK_IN_GRACE_MS) {
      closeRound(state, now);
      hasChanged = true;
    }
  }
  if (state.phase === "reveal" && state.phaseEndsAt !== null && now >= state.phaseEndsAt) {
    state.phase = "standings";
    state.phaseEndsAt = state.phaseEndsAt + STANDINGS_DURATION_MS;
    hasChanged = true;
  }
  if (state.phase === "standings" && state.phaseEndsAt !== null && now >= state.phaseEndsAt) {
    state.phase = "waiting";
    state.phaseEndsAt = null;
    hasChanged = true;
  }
  return hasChanged;
}

function handOffOfflineGuessers(state: GameState, round: Round, now: number, presence: PresenceLookup) {
  const photo = findPhoto(state, round.photoId);
  if (!photo) return false;
  let hasChanged = false;

  for (const team of TEAMS) {
    const offlineSince = round.guesserOfflineSinceByTeam[team.id];
    if (offlineSince === undefined || now - offlineSince < GUESSER_HANDOFF_AFTER_MS) continue;
    const offlineGuesserId = round.guesserByTeam[team.id] ?? null;
    const replacementId = pickNextGuesser(
      state,
      team.id,
      (playerId) =>
        playerId !== offlineGuesserId &&
        canGuess(state, photo, playerId, presence) &&
        joinedBeforeRound(state, round, playerId),
    );
    const isOfflineGuesserStillJoined =
      offlineGuesserId !== null && findSessionByPlayer(state, offlineGuesserId) !== null;
    round.guesserByTeam[team.id] = replacementId ?? (isOfflineGuesserStillJoined ? offlineGuesserId : null);
    delete round.guesserOfflineSinceByTeam[team.id];
    hasChanged = true;
  }

  if (hasChanged && haveAllGuessingTeamsLockedIn(round)) closeRound(state, now);
  return hasChanged;
}

function joinedBeforeRound(state: GameState, round: Round, playerId: string) {
  const session = findSessionByPlayer(state, playerId);
  return session !== null && session.connectedAt <= round.createdAt;
}

/** Finds when the room's alarm must next fire, or null when nothing is waiting on a timer. */
export function findNextWakeAt(state: GameState) {
  if (state.pausedAt !== null) return null;
  const round = findCurrentRound(state);
  if (state.phase === "round" && round) {
    const handoffTimes = Object.values(round.guesserOfflineSinceByTeam).map(
      (offlineSince) => offlineSince + GUESSER_HANDOFF_AFTER_MS,
    );
    return Math.min(round.endsAt + LOCK_IN_GRACE_MS, ...handoffTimes);
  }
  if (state.phase === "reveal" || state.phase === "standings") return state.phaseEndsAt;
  return null;
}
