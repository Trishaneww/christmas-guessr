import { PLAYERS, type ErrorCode, type TeamId } from "@which-christmas/shared";
import { expect } from "vitest";
import { GameError, lockInGuess, startGame, type PresenceLookup } from "./game-engine";
import {
  createInitialGameState,
  findCurrentRound,
  findSessionByPlayer,
  type GameState,
  type StoredPhoto,
} from "./game-state";
import { claimPlayer } from "./sessions";

export const NOW = 5_000_000;

export const ORLANDO = { lat: 28.5384, lng: -81.3789 };
export const TORONTO = { lat: 43.6532, lng: -79.3832 };

export function buildPhoto(overrides: Partial<StoredPhoto> = {}): StoredPhoto {
  return {
    id: "photo-1",
    blobUrl: "https://blob.example/p/first.webp",
    year: 1987,
    pin: ORLANDO,
    placeLabel: "Orlando, Florida",
    submitterPlayerId: "lucky-kp",
    isSentByHost: false,
    order: 0,
    ...overrides,
  };
}

export function buildSecondPhoto(overrides: Partial<StoredPhoto> = {}) {
  return buildPhoto({
    id: "photo-2",
    blobUrl: "https://blob.example/p/second.webp",
    year: 2004,
    pin: TORONTO,
    placeLabel: "Toronto, Ontario",
    submitterPlayerId: "ino-goon",
    order: 1,
    ...overrides,
  });
}

export function buildLobbyState({
  photos = [buildPhoto()],
  joinedPlayerIds = PLAYERS.map((player) => player.id),
}: { photos?: StoredPhoto[]; joinedPlayerIds?: string[] } = {}) {
  const state = createInitialGameState();
  state.photos = photos;
  for (const playerId of joinedPlayerIds) claimPlayer(state, playerId, NOW);
  return state;
}

export function buildPresence(state: GameState, offlinePlayerIds = new Set<string>()): PresenceLookup {
  return {
    isConnected: (playerId) =>
      findSessionByPlayer(state, playerId) !== null && !offlinePlayerIds.has(playerId),
  };
}

export function buildRunningState(options: Parameters<typeof buildLobbyState>[0] = {}) {
  const state = buildLobbyState(options);
  startGame(state, NOW, buildPresence(state));
  return state;
}

export function requireRound(state: GameState) {
  const round = findCurrentRound(state);
  if (!round) throw new Error("Expected a current round");
  return round;
}

export function requireGuesserId(state: GameState, teamId: TeamId) {
  const guesserId = requireRound(state).guesserByTeam[teamId];
  if (!guesserId) throw new Error(`Expected ${teamId} to have a guesser`);
  return guesserId;
}

export function lockInTeam(
  state: GameState,
  teamId: TeamId,
  now: number,
  guess = { year: 1990, pin: TORONTO },
) {
  return lockInGuess(state, requireGuesserId(state, teamId), guess, now);
}

export function expectGameError(action: () => unknown, code: ErrorCode) {
  expect(action).toThrowError(GameError);
  expect(action).toThrowError(expect.objectContaining({ code }));
}
