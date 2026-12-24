import { generateRandomId } from "@which-christmas/shared";
import { findSessionByPlayer, type GameState } from "./game-state";
import { GameError } from "./game-engine";

const SESSION_TOKEN_BYTES = 32;

export function claimPlayer(state: GameState, playerId: string, now: number) {
  if (findSessionByPlayer(state, playerId)) {
    throw new GameError("name_taken", "Someone already joined with that name.");
  }
  const token = generateRandomId(SESSION_TOKEN_BYTES);
  state.sessionsByToken[token] = { token, playerId, connectedAt: now };
  return token;
}

export function findActiveSession(state: GameState, token: string) {
  return state.sessionsByToken[token] ?? null;
}

export function isTokenRevoked(state: GameState, token: string) {
  return state.revokedTokens.includes(token);
}

/**
 * Removes a player's session for good: the token is remembered as revoked, so the removed phone
 * only ever sees the removed screen, and the name becomes free to claim.
 * @returns The revoked token, or null when the player hadn't joined.
 */
export function revokePlayer(state: GameState, playerId: string) {
  const session = findSessionByPlayer(state, playerId);
  if (!session) return null;
  delete state.sessionsByToken[session.token];
  state.revokedTokens.push(session.token);
  state.takeoverRequests = state.takeoverRequests.filter((request) => request.playerId !== playerId);
  return session.token;
}

export function requestTakeover(state: GameState, playerId: string, connectionId: string, now: number) {
  if (!findSessionByPlayer(state, playerId)) {
    throw new GameError("name_free", "That name is free now. Tap it again to join.");
  }
  state.takeoverRequests = state.takeoverRequests.filter(
    (request) => request.connectionId !== connectionId,
  );
  state.takeoverRequests.push({ id: generateRandomId(9), playerId, connectionId, requestedAt: now });
}

export function removeTakeoverRequest(state: GameState, requestId: string) {
  const request = state.takeoverRequests.find((takeoverRequest) => takeoverRequest.id === requestId);
  if (!request) throw new GameError("not_found", "That request is gone.");
  state.takeoverRequests = state.takeoverRequests.filter(
    (takeoverRequest) => takeoverRequest.id !== requestId,
  );
  return request;
}

export function removeTakeoverRequestsFromConnection(state: GameState, connectionId: string) {
  const remaining = state.takeoverRequests.filter((request) => request.connectionId !== connectionId);
  const hasRemoved = remaining.length !== state.takeoverRequests.length;
  state.takeoverRequests = remaining;
  return hasRemoved;
}
