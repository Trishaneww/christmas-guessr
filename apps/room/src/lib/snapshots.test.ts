import { PLAYERS, hostSnapshotSchema, playerSnapshotSchema, type Suggestion } from "@which-christmas/shared";
import { describe, expect, it } from "vitest";
import { closeRound, pickWinner, saveDraft, skipRound } from "./game-engine";
import type { GameState } from "./game-state";
import { buildHostSnapshot, buildPlayerSnapshot, type SnapshotContext } from "./snapshots";
import {
  NOW,
  buildLobbyState,
  buildPhoto,
  buildRunningState,
  buildSecondPhoto,
  lockInTeam,
  requireGuesserId,
} from "./test-fixtures";

const DURING_ROUND = NOW + 8_000;

const INSIDER = "shuresh-kandy";
const SNOWMEN_GUESSER = "lucky-kp";
const SNOWMEN_TEAMMATE = "josh-weerisinghe";
const REINDEER_TEAMMATE = "ethan-goon";

const snowmenDraft = { year: 1955, pin: { lat: 11.111, lng: 12.121 } };
const reindeerDraft = { year: 1961, pin: { lat: 22.222, lng: 23.232 } };
const elvesLockIn = { year: 1972, pin: { lat: 33.333, lng: 34.343 } };

function buildContext(suggestions: Suggestion[] = []): SnapshotContext {
  return {
    now: DURING_ROUND,
    presenceByPlayer: Object.fromEntries(PLAYERS.map((player) => [player.id, "connected" as const])),
    lastSeenAtByPlayer: new Map(),
    suggestionsByPlayer: new Map(suggestions.map((suggestion) => [suggestion.playerId, suggestion])),
  };
}

function buildSnapshotFor(state: GameState, playerId: string | null, context = buildContext()) {
  return buildPlayerSnapshot(state, { playerId, pendingClaimPlayerId: null }, context);
}

function buildStateWithGuesses() {
  const state = buildRunningState({
    photos: [buildPhoto({ submitterPlayerId: "shuresh-kandy" }), buildSecondPhoto()],
  });
  saveDraft(state, requireGuesserId(state, "snowmen"), snowmenDraft);
  saveDraft(state, requireGuesserId(state, "reindeer"), reindeerDraft);
  lockInTeam(state, "elves", DURING_ROUND, elvesLockIn);
  return state;
}

describe("buildPlayerSnapshot during a round", () => {
  it.each([
    ["guesser", SNOWMEN_GUESSER],
    ["teammate", SNOWMEN_TEAMMATE],
    ["teammate", REINDEER_TEAMMATE],
  ])("gives a %s (%s) no answer, submitter or other photo", (role, playerId) => {
    const snapshot = buildSnapshotFor(buildStateWithGuesses(), playerId);
    const payload = JSON.stringify(snapshot);

    expect(snapshot.round?.role).toBe(role);
    expect(snapshot.reveal).toBeNull();
    expect(snapshot.round?.photoUrl).toBe("https://blob.example/p/first.webp");
    for (const secret of [
      "1987",
      "Orlando",
      "28.5384",
      "-81.3789",
      "placeLabel",
      "submitterPlayerId",
      '"asirwatham"',
      "second.webp",
      "Toronto, Ontario",
      "2004",
    ]) {
      expect(payload).not.toContain(secret);
    }
  });

  it("shows a team's draft only to that team", () => {
    const state = buildStateWithGuesses();

    expect(buildSnapshotFor(state, SNOWMEN_TEAMMATE).round?.teamDraft).toEqual(snowmenDraft);
    expect(buildSnapshotFor(state, REINDEER_TEAMMATE).round?.teamDraft).toEqual(reindeerDraft);
    for (const player of PLAYERS) {
      const payload = JSON.stringify(buildSnapshotFor(state, player.id));
      expect(payload.includes("11.111")).toBe(player.team === "snowmen");
      expect(payload.includes("22.222")).toBe(player.team === "reindeer");
      expect(payload.includes("33.333")).toBe(player.team === "elves");
    }
  });

  it("tells other teams who locked in but not what they guessed", () => {
    const snapshot = buildSnapshotFor(buildStateWithGuesses(), SNOWMEN_TEAMMATE);

    expect(snapshot.round?.lockedTeamIds).toEqual(["elves"]);
    expect(snapshot.round?.firstLockedTeamId).toBe("elves");
    expect(snapshot.round?.teamLockIn).toBeNull();
    expect(JSON.stringify(snapshot)).not.toContain("1972");
  });

  it("marks insiders and shows them only their own winner pick", () => {
    const state = buildStateWithGuesses();
    pickWinner(state, INSIDER, "reindeer");

    const insiderSnapshot = buildSnapshotFor(state, INSIDER);

    expect(insiderSnapshot.round).toMatchObject({ role: "insider", winnerPick: "reindeer" });
    expect(buildSnapshotFor(state, "dinesh-asirwatham").round?.winnerPick).toBeNull();
  });

  it("passes on teammates' suggestions, leaving out your own and other teams'", () => {
    const context = buildContext([
      { playerId: SNOWMEN_TEAMMATE, year: 1980, pin: null },
      { playerId: "ino-goon", year: 1981, pin: null },
      { playerId: REINDEER_TEAMMATE, year: 1982, pin: null },
    ]);

    const snapshot = buildSnapshotFor(buildStateWithGuesses(), SNOWMEN_TEAMMATE, context);

    expect(snapshot.round?.suggestions).toEqual([{ playerId: "ino-goon", year: 1981, pin: null }]);
  });

  it("gives an unclaimed or unknown viewer no round, photo or next guesser", () => {
    for (const playerId of [null, "nobody"]) {
      const snapshot = buildSnapshotFor(buildStateWithGuesses(), playerId);

      expect(snapshot).toMatchObject({ you: null, round: null, reveal: null, nextGuesserId: null });
      expect(JSON.stringify(snapshot)).not.toContain("blob.example");
    }
  });

  it("matches the wire schema", () => {
    const snapshot = buildSnapshotFor(buildStateWithGuesses(), SNOWMEN_TEAMMATE);

    expect(() => playerSnapshotSchema.parse(snapshot)).not.toThrow();
    expect(snapshot).toMatchObject({ phase: "round", roundNumber: 1, roundCount: 2, serverNow: DURING_ROUND });
  });
});

describe("buildPlayerSnapshot after a round", () => {
  it("reveals the answer and every team's guess once the round closes", () => {
    const state = buildStateWithGuesses();
    closeRound(state, DURING_ROUND);

    const snapshot = buildSnapshotFor(state, SNOWMEN_TEAMMATE);

    expect(snapshot.round).toBeNull();
    expect(snapshot.reveal?.answer).toEqual({
      year: 1987,
      pin: { lat: 28.5384, lng: -81.3789 },
      placeLabel: "Orlando, Florida",
      submitterPlayerId: "shuresh-kandy",
      isSentByHost: false,
    });
    expect(snapshot.reveal?.results.teams.find((team) => team.teamId === "reindeer")?.guess).toEqual(
      reindeerDraft,
    );
    expect(JSON.stringify(snapshot)).not.toContain("second.webp");
  });

  it("reveals nothing for a skipped round", () => {
    const state = buildStateWithGuesses();
    skipRound(state);

    const payload = JSON.stringify(buildSnapshotFor(state, SNOWMEN_TEAMMATE));

    expect(payload).not.toContain("Orlando");
    expect(payload).not.toContain("submitterPlayerId");
  });
});

describe("buildHostSnapshot", () => {
  it("counts only complete photos in the lobby and flags the incomplete ones", () => {
    const state = buildLobbyState({
      photos: [buildSecondPhoto({ year: null }), buildPhoto()],
      joinedPlayerIds: [],
    });

    const snapshot = buildHostSnapshot(state, { ...buildContext(), presenceByPlayer: {} });

    expect(snapshot.roundCount).toBe(1);
    expect(snapshot.roundNumber).toBe(0);
    expect(snapshot.round).toBeNull();
    expect(snapshot.photos.map((photo) => [photo.id, photo.isComplete])).toEqual([
      ["photo-1", true],
      ["photo-2", false],
    ]);
    expect(snapshot.players).toHaveLength(PLAYERS.length);
    expect(snapshot.players.every((player) => player.presence === "notJoined")).toBe(true);
  });

  it("shows the host every draft, lock-in and insider", () => {
    const snapshot = buildHostSnapshot(buildStateWithGuesses(), buildContext());

    expect(snapshot.round?.drafts.snowmen).toEqual(snowmenDraft);
    expect(snapshot.round?.lockIns.elves).toMatchObject(elvesLockIn);
    expect(snapshot.round?.insiderIds).toEqual(["shuresh-kandy"]);
    expect(snapshot.nextGuesserByTeam.snowmen).toBe(SNOWMEN_TEAMMATE);
    expect(() => hostSnapshotSchema.parse(snapshot)).not.toThrow();
  });
});
