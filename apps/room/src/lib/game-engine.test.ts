import { PLAYERS, ROUND_DURATION_MS, TEAM_IDS } from "@which-christmas/shared";
import { describe, expect, it } from "vitest";
import {
  advanceTimers,
  closeRound,
  endGame,
  extendTime,
  findInsiderIds,
  findNextWakeAt,
  findPlayerRole,
  goToNextRound,
  lockInGuess,
  markGuesserOffline,
  markGuesserOnline,
  pauseGame,
  pickWinner,
  resetGame,
  resumeGame,
  saveDraft,
  setGuesser,
  skipRound,
  startGame,
} from "./game-engine";
import { claimPlayer, revokePlayer } from "./sessions";
import {
  NOW,
  ORLANDO,
  TORONTO,
  buildLobbyState,
  buildPhoto,
  buildPresence,
  buildRunningState,
  buildSecondPhoto,
  expectGameError,
  lockInTeam,
  requireGuesserId,
  requireRound,
} from "./test-fixtures";

// The default photo was sent in by Lucky, who holds Snowmen's first rotation spot.
const STARTS_AT = NOW + 3_000;
const ENDS_AT = STARTS_AT + ROUND_DURATION_MS;
const DURING_ROUND = STARTS_AT + 5_000;

const SNOWMEN_GUESSER = "josh-weerisinghe";
const SNOWMEN_NEXT_GUESSER = "ino-goon";
const SNOWMEN_INSIDER = "lucky-kp";

const guess = { year: 1990, pin: TORONTO };

function lockInEveryTeam(state: ReturnType<typeof buildRunningState>, now: number) {
  for (const teamId of TEAM_IDS) lockInTeam(state, teamId, now);
}

describe("startGame", () => {
  it("starts round 1 after a 3 second get-ready, lasting 45 seconds", () => {
    const state = buildRunningState();

    expect(state.phase).toBe("round");
    expect(state.roundIndex).toBe(0);
    expect(requireRound(state)).toMatchObject({ photoId: "photo-1", startsAt: STARTS_AT, endsAt: ENDS_AT });
  });

  it("never picks the submitter as guesser, whoever sent the photo", () => {
    for (const submitter of PLAYERS) {
      const photo = buildPhoto({ submitterPlayerId: submitter.id });
      const state = buildRunningState({ photos: [photo] });
      const insiderIds = findInsiderIds(photo);
      const guesserIds = TEAM_IDS.map((teamId) => requireGuesserId(state, teamId));

      expect(insiderIds.length).toBeGreaterThan(0);
      expect(guesserIds.filter((guesserId) => insiderIds.includes(guesserId))).toEqual([]);
    }
  });

  it("lets everyone play a photo the host sent in, so Lucky keeps his first spot", () => {
    const photo = buildPhoto({ submitterPlayerId: null, isSentByHost: true });
    const state = buildRunningState({ photos: [photo] });

    expect(findInsiderIds(photo)).toEqual([]);
    expect(requireRound(state).guesserByTeam.snowmen).toBe(SNOWMEN_INSIDER);
  });

  it("skips players who haven't joined or aren't connected", () => {
    const state = buildLobbyState({
      joinedPlayerIds: [SNOWMEN_GUESSER, SNOWMEN_NEXT_GUESSER],
    });

    startGame(state, NOW, buildPresence(state, new Set([SNOWMEN_GUESSER])));

    expect(requireRound(state).guesserByTeam).toEqual({
      snowmen: SNOWMEN_NEXT_GUESSER,
      reindeer: null,
      elves: null,
      gingerbread: null,
      candycanes: null,
    });
  });

  it("plays only complete photos, in their set order", () => {
    const state = buildLobbyState({
      photos: [
        buildSecondPhoto({ order: 2 }),
        buildPhoto({ id: "unfinished", placeLabel: "  ", order: 0 }),
        buildPhoto({ order: 1 }),
      ],
    });

    startGame(state, NOW, buildPresence(state));

    expect(state.photoOrder).toEqual(["photo-1", "photo-2"]);
  });

  it("refuses to start without a complete photo", () => {
    const state = buildLobbyState({ photos: [buildPhoto({ year: null })] });

    expectGameError(() => startGame(state, NOW, buildPresence(state)), "photos_incomplete");
    expect(state.phase).toBe("lobby");
  });

  it("refuses to start twice", () => {
    const state = buildRunningState();

    expectGameError(() => startGame(state, NOW, buildPresence(state)), "wrong_phase");
  });
});

describe("player roles", () => {
  it("tells the guesser, teammates and insiders apart", () => {
    const state = buildRunningState();
    const round = requireRound(state);

    expect(findPlayerRole(state, round, SNOWMEN_GUESSER)).toBe("guesser");
    expect(findPlayerRole(state, round, SNOWMEN_NEXT_GUESSER)).toBe("teammate");
    expect(findPlayerRole(state, round, SNOWMEN_INSIDER)).toBe("insider");
  });

  it("lists only the submitter as an insider", () => {
    expect(findInsiderIds(buildPhoto())).toEqual([SNOWMEN_INSIDER]);
  });

  it("lets the submitter's family play as usual", () => {
    const state = buildRunningState();
    const submitterHousehold = PLAYERS.find((player) => player.id === SNOWMEN_INSIDER)?.household;
    const familyMemberIds = PLAYERS.filter(
      (player) => player.household === submitterHousehold && player.id !== SNOWMEN_INSIDER,
    ).map((player) => player.id);

    expect(familyMemberIds.length).toBeGreaterThan(0);
    for (const familyMemberId of familyMemberIds) {
      expect(findPlayerRole(state, requireRound(state), familyMemberId)).not.toBe("insider");
    }
  });
});

describe("saveDraft", () => {
  it("merges year and pin sent separately", () => {
    const state = buildRunningState();

    saveDraft(state, SNOWMEN_GUESSER, { year: 1975 });
    saveDraft(state, SNOWMEN_GUESSER, { pin: TORONTO });

    expect(requireRound(state).drafts.snowmen).toEqual({ year: 1975, pin: TORONTO });
  });

  it.each([
    ["a teammate", SNOWMEN_NEXT_GUESSER],
    ["an insider", SNOWMEN_INSIDER],
    ["an unknown player", "nobody"],
  ])("is refused from %s", (_description, playerId) => {
    const state = buildRunningState();

    expectGameError(() => saveDraft(state, playerId, { year: 1975 }), "not_allowed");
    expect(requireRound(state).drafts).toEqual({});
  });

  it("is refused after the team locked in", () => {
    const state = buildRunningState();
    lockInTeam(state, "snowmen", DURING_ROUND);

    expectGameError(() => saveDraft(state, SNOWMEN_GUESSER, { year: 1975 }), "already_locked");
  });

  it("is refused outside a round", () => {
    const state = buildLobbyState();

    expectGameError(() => saveDraft(state, SNOWMEN_GUESSER, { year: 1975 }), "wrong_phase");
  });
});

describe("lockInGuess", () => {
  it("cuts the deadline to 15 seconds on the first lock-in and reports the change", () => {
    const state = buildRunningState();

    const lockInOutcome = lockInTeam(state, "snowmen", DURING_ROUND);

    expect(lockInOutcome).toEqual({ hasDeadlineChanged: true });
    expect(requireRound(state).endsAt).toBe(DURING_ROUND + 15_000);
    expect(requireRound(state).firstLockedTeamId).toBe("snowmen");
    expect(requireRound(state).lockIns.snowmen).toEqual({ ...guess, lockedAt: DURING_ROUND });
  });

  it("adds no time for a later lock-in", () => {
    const state = buildRunningState();
    lockInTeam(state, "snowmen", DURING_ROUND);

    const lockInOutcome = lockInTeam(state, "reindeer", DURING_ROUND + 10_000);

    expect(lockInOutcome).toEqual({ hasDeadlineChanged: false });
    expect(requireRound(state).endsAt).toBe(DURING_ROUND + 15_000);
    expect(requireRound(state).firstLockedTeamId).toBe("snowmen");
  });

  it("never extends the deadline when the first lock-in comes late", () => {
    const state = buildRunningState();

    const lockInOutcome = lockInTeam(state, "snowmen", ENDS_AT - 4_000);

    expect(lockInOutcome).toEqual({ hasDeadlineChanged: false });
    expect(requireRound(state).endsAt).toBe(ENDS_AT);
  });

  it("is too early before the round starts and accepted at the start", () => {
    const state = buildRunningState();

    expectGameError(() => lockInTeam(state, "snowmen", STARTS_AT - 1), "too_early");

    lockInTeam(state, "snowmen", STARTS_AT);
    expect(requireRound(state).lockIns.snowmen).toBeDefined();
  });

  it("accepts a lock-in within the 1 second grace", () => {
    const state = buildRunningState();

    lockInTeam(state, "snowmen", ENDS_AT + 1_000);

    expect(requireRound(state).lockIns.snowmen).toMatchObject({ lockedAt: ENDS_AT + 1_000 });
  });

  it("is too late after the grace", () => {
    const state = buildRunningState();

    expectGameError(() => lockInTeam(state, "snowmen", ENDS_AT + 1_001), "too_late");
    expect(requireRound(state).lockIns).toEqual({});
  });

  it.each([
    ["a teammate", SNOWMEN_NEXT_GUESSER],
    ["an insider", SNOWMEN_INSIDER],
  ])("is refused from %s", (_description, playerId) => {
    const state = buildRunningState();

    expectGameError(() => lockInGuess(state, playerId, guess, DURING_ROUND), "not_allowed");
  });

  it("is refused a second time", () => {
    const state = buildRunningState();
    lockInTeam(state, "snowmen", DURING_ROUND);

    expectGameError(() => lockInTeam(state, "snowmen", DURING_ROUND + 1), "already_locked");
  });

  it("closes the round once every team has locked in", () => {
    const state = buildRunningState();
    for (const teamId of TEAM_IDS.slice(0, -1)) lockInTeam(state, teamId, DURING_ROUND);
    expect(state.phase).toBe("round");

    lockInTeam(state, "candycanes", DURING_ROUND + 1_000);

    expect(state.phase).toBe("reveal");
    expect(state.phaseEndsAt).toBe(DURING_ROUND + 1_000 + 8_000);
    expect(requireRound(state).results?.teams).toHaveLength(5);
  });

  it("doesn't wait for a team that has no guesser", () => {
    const state = buildRunningState({ joinedPlayerIds: [SNOWMEN_GUESSER] });

    lockInTeam(state, "snowmen", DURING_ROUND);

    expect(state.phase).toBe("reveal");
  });
});

describe("pickWinner", () => {
  it("lets an insider pick and change their pick, and pays the bonus at close", () => {
    const state = buildRunningState();
    pickWinner(state, SNOWMEN_INSIDER, "elves");
    pickWinner(state, SNOWMEN_INSIDER, "reindeer");
    lockInTeam(state, "reindeer", DURING_ROUND, { year: 1987, pin: ORLANDO });

    closeRound(state, DURING_ROUND);

    expect(requireRound(state).winnerPicks).toEqual({ [SNOWMEN_INSIDER]: "reindeer" });
    expect(requireRound(state).results?.teams.find((team) => team.teamId === "snowmen")?.bonus).toBe(500);
  });

  it.each([
    ["a non-insider", SNOWMEN_GUESSER, "elves"],
    ["an insider picking their own team", SNOWMEN_INSIDER, "snowmen"],
  ] as const)("is refused for %s", (_description, playerId, pickedTeamId) => {
    const state = buildRunningState();

    expectGameError(() => pickWinner(state, playerId, pickedTeamId), "not_allowed");
  });

  it("is refused once the round is over", () => {
    const state = buildRunningState();
    closeRound(state, DURING_ROUND);

    expectGameError(() => pickWinner(state, SNOWMEN_INSIDER, "elves"), "wrong_phase");
  });
});

describe("advanceTimers", () => {
  it("closes the round at endsAt plus the grace, not before", () => {
    const state = buildRunningState();

    expect(advanceTimers(state, ENDS_AT + 999, buildPresence(state))).toBe(false);
    expect(state.phase).toBe("round");

    expect(advanceTimers(state, ENDS_AT + 1_000, buildPresence(state))).toBe(true);
    expect(state.phase).toBe("reveal");
  });

  it("submits each unlocked team's draft as it stands when time runs out", () => {
    const state = buildRunningState();
    saveDraft(state, requireGuesserId(state, "snowmen"), { year: 1987, pin: ORLANDO });
    saveDraft(state, requireGuesserId(state, "reindeer"), { year: 1987 });
    saveDraft(state, requireGuesserId(state, "elves"), { pin: ORLANDO });

    advanceTimers(state, ENDS_AT + 1_000, buildPresence(state));

    const teamResults = requireRound(state).results?.teams;
    expect(teamResults?.map(({ teamId, total }) => [teamId, total])).toEqual([
      ["snowmen", 10_000],
      ["reindeer", 5_000],
      ["elves", 5_000],
      ["gingerbread", 0],
      ["candycanes", 0],
    ]);
  });

  it("moves from reveal to standings after 8 seconds, then to waiting after 6 more", () => {
    const state = buildRunningState();
    const presence = buildPresence(state);
    closeRound(state, DURING_ROUND);

    expect(advanceTimers(state, DURING_ROUND + 7_999, presence)).toBe(false);
    expect(advanceTimers(state, DURING_ROUND + 8_000, presence)).toBe(true);
    expect(state.phase).toBe("standings");
    expect(advanceTimers(state, DURING_ROUND + 13_999, presence)).toBe(false);
    expect(advanceTimers(state, DURING_ROUND + 14_000, presence)).toBe(true);
    expect(state.phase).toBe("waiting");
    expect(state.phaseEndsAt).toBeNull();
  });

  it("catches up through every phase when it runs very late", () => {
    const state = buildRunningState();
    const presence = buildPresence(state);
    closeRound(state, DURING_ROUND);

    advanceTimers(state, DURING_ROUND + 60_000, presence);

    expect(state.phase).toBe("waiting");
  });
});

describe("pause and resume", () => {
  it("freezes the timers while paused", () => {
    const state = buildRunningState();
    pauseGame(state, DURING_ROUND);

    expect(advanceTimers(state, ENDS_AT + 60_000, buildPresence(state))).toBe(false);
    expect(state.phase).toBe("round");
    expect(findNextWakeAt(state)).toBeNull();
    expectGameError(() => lockInTeam(state, "snowmen", DURING_ROUND), "wrong_phase");
  });

  it("shifts the round by the paused duration on resume", () => {
    const state = buildRunningState();
    pauseGame(state, DURING_ROUND);
    pauseGame(state, DURING_ROUND + 10_000);

    resumeGame(state, DURING_ROUND + 30_000);

    expect(state.pausedAt).toBeNull();
    expect(requireRound(state).startsAt).toBe(STARTS_AT + 30_000);
    expect(requireRound(state).endsAt).toBe(ENDS_AT + 30_000);
  });

  it("keeps a guesser's remaining offline allowance across a pause", () => {
    const state = buildRunningState();
    markGuesserOffline(state, SNOWMEN_GUESSER, DURING_ROUND);
    pauseGame(state, DURING_ROUND + 4_000);

    resumeGame(state, DURING_ROUND + 34_000);

    expect(findNextWakeAt(state)).toBe(DURING_ROUND + 40_000);
  });

  it("gives a guesser who dropped during a pause the full 10 seconds after resume", () => {
    const state = buildRunningState();
    pauseGame(state, DURING_ROUND);
    markGuesserOffline(state, SNOWMEN_GUESSER, DURING_ROUND + 30_000);

    resumeGame(state, DURING_ROUND + 60_000);

    expect(findNextWakeAt(state)).toBe(DURING_ROUND + 70_000);
  });

  it("shifts the reveal timer too", () => {
    const state = buildRunningState();
    closeRound(state, DURING_ROUND);
    pauseGame(state, DURING_ROUND + 1_000);

    resumeGame(state, DURING_ROUND + 21_000);

    expect(state.phaseEndsAt).toBe(DURING_ROUND + 28_000);
  });

  it("ignores a resume when nothing is paused", () => {
    const state = buildRunningState();

    resumeGame(state, DURING_ROUND);

    expect(requireRound(state).endsAt).toBe(ENDS_AT);
  });

  it("refuses to pause in the lobby", () => {
    expectGameError(() => pauseGame(buildLobbyState(), NOW), "wrong_phase");
  });
});

describe("extendTime", () => {
  it("adds seconds to the round deadline", () => {
    const state = buildRunningState();

    extendTime(state, 15);

    expect(requireRound(state).endsAt).toBe(ENDS_AT + 15_000);
    expect(advanceTimers(state, ENDS_AT + 1_000, buildPresence(state))).toBe(false);
  });

  it("is refused outside a round", () => {
    expectGameError(() => extendTime(buildLobbyState(), 15), "wrong_phase");
  });
});

describe("offline guesser handoff", () => {
  const offline = new Set([SNOWMEN_GUESSER]);

  it("hands off to the next eligible teammate after 10 seconds, keeping the draft", () => {
    const state = buildRunningState();
    saveDraft(state, SNOWMEN_GUESSER, { year: 1975 });

    expect(markGuesserOffline(state, SNOWMEN_GUESSER, DURING_ROUND)).toBe(true);
    expect(findNextWakeAt(state)).toBe(DURING_ROUND + 10_000);
    advanceTimers(state, DURING_ROUND + 9_999, buildPresence(state, offline));
    expect(requireGuesserId(state, "snowmen")).toBe(SNOWMEN_GUESSER);

    expect(advanceTimers(state, DURING_ROUND + 10_000, buildPresence(state, offline))).toBe(true);

    expect(requireGuesserId(state, "snowmen")).toBe(SNOWMEN_NEXT_GUESSER);
    expect(requireRound(state).drafts.snowmen).toEqual({ year: 1975, pin: null });
    expect(requireRound(state).guesserOfflineSinceByTeam.snowmen).toBeUndefined();
  });

  it("measures the 10 seconds from the first disconnect", () => {
    const state = buildRunningState();
    markGuesserOffline(state, SNOWMEN_GUESSER, DURING_ROUND);
    markGuesserOffline(state, SNOWMEN_GUESSER, DURING_ROUND + 8_000);

    advanceTimers(state, DURING_ROUND + 10_000, buildPresence(state, offline));

    expect(requireGuesserId(state, "snowmen")).toBe(SNOWMEN_NEXT_GUESSER);
  });

  it("is cancelled when the guesser comes back", () => {
    const state = buildRunningState();
    markGuesserOffline(state, SNOWMEN_GUESSER, DURING_ROUND);

    expect(markGuesserOnline(state, SNOWMEN_GUESSER)).toBe(true);
    advanceTimers(state, DURING_ROUND + 20_000, buildPresence(state));

    expect(requireGuesserId(state, "snowmen")).toBe(SNOWMEN_GUESSER);
  });

  it("ignores teammates and teams that already locked in", () => {
    const state = buildRunningState();
    lockInTeam(state, "snowmen", DURING_ROUND);

    expect(markGuesserOffline(state, SNOWMEN_GUESSER, DURING_ROUND)).toBe(false);
    expect(markGuesserOffline(state, SNOWMEN_NEXT_GUESSER, DURING_ROUND)).toBe(false);
    expect(markGuesserOnline(state, SNOWMEN_NEXT_GUESSER)).toBe(false);
    expect(requireRound(state).guesserOfflineSinceByTeam).toEqual({});
  });

  it("keeps the original guesser and draft when there is nobody to hand off to", () => {
    const state = buildRunningState({ joinedPlayerIds: [SNOWMEN_GUESSER, "ethan-goon"] });
    saveDraft(state, SNOWMEN_GUESSER, { year: 1975 });
    lockInTeam(state, "reindeer", DURING_ROUND);
    markGuesserOffline(state, SNOWMEN_GUESSER, DURING_ROUND);

    advanceTimers(state, DURING_ROUND + 10_000, buildPresence(state, offline));

    expect(state.phase).toBe("round");
    expect(requireGuesserId(state, "snowmen")).toBe(SNOWMEN_GUESSER);
    expect(requireRound(state).drafts.snowmen).toEqual({ year: 1975, pin: null });
    expect(requireRound(state).guesserOfflineSinceByTeam).toEqual({});
    expect(findNextWakeAt(state)).toBe(requireRound(state).endsAt + 1_000);
    lockInTeam(state, "snowmen", DURING_ROUND + 11_000);
    expect(state.phase).toBe("reveal");
  });

  it("leaves no guesser and closes the round when a kicked guesser has no replacement", () => {
    const state = buildRunningState({ joinedPlayerIds: [SNOWMEN_GUESSER, "ethan-goon"] });
    lockInTeam(state, "reindeer", DURING_ROUND);
    revokePlayer(state, SNOWMEN_GUESSER);
    markGuesserOffline(state, SNOWMEN_GUESSER, DURING_ROUND - 10_000);

    advanceTimers(state, DURING_ROUND, buildPresence(state));

    expect(requireRound(state).guesserByTeam.snowmen).toBeNull();
    expect(state.phase).toBe("reveal");
    expect(requireRound(state).results?.teams.find((team) => team.teamId === "snowmen")?.satOut).toBe(true);
  });

  it("never hands off to a teammate who joined after the round started", () => {
    const state = buildRunningState({ joinedPlayerIds: [SNOWMEN_GUESSER] });
    claimPlayer(state, SNOWMEN_NEXT_GUESSER, DURING_ROUND);
    markGuesserOffline(state, SNOWMEN_GUESSER, DURING_ROUND);

    advanceTimers(state, DURING_ROUND + 10_000, buildPresence(state, offline));

    expect(requireGuesserId(state, "snowmen")).toBe(SNOWMEN_GUESSER);
  });
});

describe("setGuesser", () => {
  it("changes the guesser mid-round and sends them to the back of the rotation", () => {
    const state = buildRunningState();

    setGuesser(state, "snowmen", "chloe-shrikumar", DURING_ROUND, buildPresence(state));

    expect(requireGuesserId(state, "snowmen")).toBe("chloe-shrikumar");
    expect(state.rotationByTeam.snowmen.at(-1)).toBe("chloe-shrikumar");
  });

  it("gives a disconnected pick their own 10 seconds, not the old guesser's countdown", () => {
    const state = buildRunningState();
    const presence = buildPresence(state, new Set([SNOWMEN_GUESSER, "chloe-shrikumar"]));
    markGuesserOffline(state, SNOWMEN_GUESSER, DURING_ROUND);

    setGuesser(state, "snowmen", "chloe-shrikumar", DURING_ROUND + 8_000, presence);

    expect(findNextWakeAt(state)).toBe(DURING_ROUND + 18_000);
    advanceTimers(state, DURING_ROUND + 17_999, presence);
    expect(requireGuesserId(state, "snowmen")).toBe("chloe-shrikumar");
    advanceTimers(state, DURING_ROUND + 18_000, presence);
    expect(requireGuesserId(state, "snowmen")).toBe(SNOWMEN_NEXT_GUESSER);
  });

  it("puts the player first in line when no round is running", () => {
    const state = buildLobbyState();

    setGuesser(state, "snowmen", "chloe-shrikumar", DURING_ROUND, buildPresence(state));

    expect(state.rotationByTeam.snowmen[0]).toBe("chloe-shrikumar");
  });

  it("refuses an insider", () => {
    const state = buildRunningState();

    expectGameError(
      () => setGuesser(state, "snowmen", SNOWMEN_INSIDER, DURING_ROUND, buildPresence(state)),
      "not_allowed",
    );
  });

  it("refuses a player from another team", () => {
    const state = buildRunningState();

    expectGameError(
      () => setGuesser(state, "snowmen", "ethan-goon", DURING_ROUND, buildPresence(state)),
      "not_allowed",
    );
  });
});

describe("moving between rounds", () => {
  const photos = () => [buildPhoto(), buildSecondPhoto()];

  it("starts the next photo with the next guessers", () => {
    const state = buildRunningState({ photos: photos() });
    closeRound(state, DURING_ROUND);

    goToNextRound(state, DURING_ROUND + 2_000, buildPresence(state));

    expect(state.phase).toBe("round");
    expect(state.roundIndex).toBe(1);
    expect(requireRound(state).photoId).toBe("photo-2");
    expect(requireRound(state).startsAt).toBe(DURING_ROUND + 5_000);
    expect(requireGuesserId(state, "snowmen")).toBe(SNOWMEN_INSIDER);
    expect(state.phaseEndsAt).toBeNull();
  });

  it("goes to final after the last photo", () => {
    const state = buildRunningState();
    closeRound(state, DURING_ROUND);

    goToNextRound(state, DURING_ROUND, buildPresence(state));

    expect(state.phase).toBe("final");
    expect(findNextWakeAt(state)).toBeNull();
  });

  it("refuses Next while a round is running", () => {
    const state = buildRunningState();

    expectGameError(() => goToNextRound(state, DURING_ROUND, buildPresence(state)), "wrong_phase");
  });

  it("skips a round without scoring it", () => {
    const state = buildRunningState({ photos: photos() });
    lockInTeam(state, "snowmen", DURING_ROUND);

    skipRound(state);

    expect(state.phase).toBe("waiting");
    expect(requireRound(state).results?.skipped).toBe(true);
    expect(requireRound(state).results?.teams.every((team) => team.total === 0)).toBe(true);
  });

  it("refuses to skip or close when no round is running", () => {
    expectGameError(() => skipRound(buildLobbyState()), "wrong_phase");
    expectGameError(() => closeRound(buildLobbyState(), NOW), "wrong_phase");
  });

  it("ends the game early, skipping the running round", () => {
    const state = buildRunningState({ photos: photos() });

    endGame(state);

    expect(state.phase).toBe("final");
    expect(requireRound(state).results?.skipped).toBe(true);
  });

  it("keeps the last round's scores when ending after its reveal", () => {
    const state = buildRunningState();
    closeRound(state, DURING_ROUND);

    endGame(state);

    expect(requireRound(state).results?.skipped).toBe(false);
  });

  it("refuses to end a game that hasn't started", () => {
    expectGameError(() => endGame(buildLobbyState()), "wrong_phase");
  });

  it("resets to the lobby but keeps photos and joined players", () => {
    const state = buildRunningState({ photos: photos() });
    closeRound(state, DURING_ROUND);
    const { sessionsByToken } = structuredClone(state);

    resetGame(state);

    expect(state).toMatchObject({
      phase: "lobby",
      roundIndex: -1,
      rounds: [],
      photoOrder: [],
      pausedAt: null,
      phaseEndsAt: null,
    });
    expect(state.photos).toHaveLength(2);
    expect(state.sessionsByToken).toEqual(sessionsByToken);
    expect(state.rotationByTeam.snowmen[0]).toBe(SNOWMEN_INSIDER);
  });
});
