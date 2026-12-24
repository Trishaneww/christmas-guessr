import { describe, expect, it } from "vitest";
import { createInitialGameState } from "./game-state";
import {
  claimPlayer,
  findActiveSession,
  isTokenRevoked,
  removeTakeoverRequest,
  removeTakeoverRequestsFromConnection,
  requestTakeover,
  revokePlayer,
} from "./sessions";
import { NOW, expectGameError } from "./test-fixtures";

const REHAN = "lucky-kp";
const YOHAN = "josh-weerisinghe";

describe("claimPlayer", () => {
  it("creates a session found by its unguessable token", () => {
    const state = createInitialGameState();

    const token = claimPlayer(state, REHAN, NOW);
    const otherToken = claimPlayer(state, YOHAN, NOW);

    expect(findActiveSession(state, token)).toEqual({ token, playerId: REHAN, connectedAt: NOW });
    expect(token.length).toBeGreaterThanOrEqual(43);
    expect(otherToken).not.toBe(token);
  });

  it("refuses a name that's taken", () => {
    const state = createInitialGameState();
    claimPlayer(state, REHAN, NOW);

    expectGameError(() => claimPlayer(state, REHAN, NOW), "name_taken");
    expect(Object.keys(state.sessionsByToken)).toHaveLength(1);
  });

  it("finds nothing for an unknown token", () => {
    const state = createInitialGameState();

    expect(findActiveSession(state, "made-up")).toBeNull();
    expect(isTokenRevoked(state, "made-up")).toBe(false);
  });
});

describe("revokePlayer", () => {
  it("frees the name and remembers the old token as revoked", () => {
    const state = createInitialGameState();
    const oldToken = claimPlayer(state, REHAN, NOW);

    expect(revokePlayer(state, REHAN)).toBe(oldToken);

    expect(isTokenRevoked(state, oldToken)).toBe(true);
    expect(findActiveSession(state, oldToken)).toBeNull();
    const newToken = claimPlayer(state, REHAN, NOW);
    expect(isTokenRevoked(state, newToken)).toBe(false);
    expect(isTokenRevoked(state, oldToken)).toBe(true);
  });

  it("drops pending takeover requests for that name only", () => {
    const state = createInitialGameState();
    claimPlayer(state, REHAN, NOW);
    claimPlayer(state, YOHAN, NOW);
    requestTakeover(state, REHAN, "connection-1", NOW);
    requestTakeover(state, YOHAN, "connection-2", NOW);

    revokePlayer(state, REHAN);

    expect(state.takeoverRequests.map((request) => request.playerId)).toEqual([YOHAN]);
  });

  it("returns null for a player who hasn't joined", () => {
    const state = createInitialGameState();

    expect(revokePlayer(state, REHAN)).toBeNull();
    expect(state.revokedTokens).toEqual([]);
  });
});

describe("takeover requests", () => {
  it("is refused when the name is free", () => {
    const state = createInitialGameState();

    expectGameError(() => requestTakeover(state, REHAN, "connection-1", NOW), "name_free");
    expect(state.takeoverRequests).toEqual([]);
  });

  it("keeps one request per connection, the latest", () => {
    const state = createInitialGameState();
    claimPlayer(state, REHAN, NOW);
    claimPlayer(state, YOHAN, NOW);

    requestTakeover(state, REHAN, "connection-1", NOW);
    requestTakeover(state, YOHAN, "connection-1", NOW + 1);

    expect(state.takeoverRequests).toEqual([
      expect.objectContaining({ playerId: YOHAN, connectionId: "connection-1", requestedAt: NOW + 1 }),
    ]);
  });

  it("removes a request by id and refuses to remove it twice", () => {
    const state = createInitialGameState();
    claimPlayer(state, REHAN, NOW);
    requestTakeover(state, REHAN, "connection-1", NOW);
    const requestId = state.takeoverRequests[0]!.id;

    expect(removeTakeoverRequest(state, requestId)).toMatchObject({ playerId: REHAN });
    expectGameError(() => removeTakeoverRequest(state, requestId), "not_found");
  });

  it("removes a disconnected phone's requests and says whether there were any", () => {
    const state = createInitialGameState();
    claimPlayer(state, REHAN, NOW);
    requestTakeover(state, REHAN, "connection-1", NOW);

    expect(removeTakeoverRequestsFromConnection(state, "connection-2")).toBe(false);
    expect(removeTakeoverRequestsFromConnection(state, "connection-1")).toBe(true);
    expect(state.takeoverRequests).toEqual([]);
  });
});
