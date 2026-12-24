import { TEAM_IDS, type Answer, type RoundResults, type TeamId } from "@which-christmas/shared";
import { describe, expect, it } from "vitest";
import { buildSkippedRoundResults, calculateRoundResults } from "./round-results";
import { ORLANDO, TORONTO } from "./test-fixtures";

const answer: Answer = {
  year: 1990,
  pin: ORLANDO,
  placeLabel: "Orlando, Florida",
  submitterPlayerId: "lucky-kp",
  isSentByHost: false,
};

const perfectGuess = { year: 1990, pin: ORLANDO };
const closeGuess = { year: 1992, pin: ORLANDO };
const farGuess = { year: 2000, pin: TORONTO };

const everyTeamGuessing = {
  snowmen: "josh-weerisinghe",
  reindeer: "ethan-goon",
  elves: "acquila-goon",
  gingerbread: "atara-wijeyawickrema",
  candycanes: "yohan-wijeyawickrema",
};

function findTeamResult(results: RoundResults, teamId: TeamId) {
  const teamResult = results.teams.find((candidate) => candidate.teamId === teamId);
  if (!teamResult) throw new Error(`No result for ${teamId}`);
  return teamResult;
}

describe("calculateRoundResults", () => {
  it("scores year and place for each team that played, listed in team order", () => {
    const results = calculateRoundResults({
      answer,
      guesserByTeam: everyTeamGuessing,
      guessByTeam: { snowmen: perfectGuess, reindeer: farGuess },
      winnerPicks: [],
    });

    expect(results.teams.map((team) => team.teamId)).toEqual([...TEAM_IDS]);
    expect(results.skipped).toBe(false);
    expect(findTeamResult(results, "snowmen")).toMatchObject({
      guess: perfectGuess,
      yearsOff: 0,
      distanceKm: 0,
      yearPoints: 5000,
      placePoints: 5000,
      satOut: false,
      bonus: 0,
      total: 10_000,
    });
    expect(findTeamResult(results, "reindeer")).toMatchObject({ yearsOff: 10, yearPoints: 2172 });
    expect(results.winningTeamIds).toEqual(["snowmen"]);
  });

  it("scores 0 for a missing year but still scores the pin", () => {
    const results = calculateRoundResults({
      answer,
      guesserByTeam: everyTeamGuessing,
      guessByTeam: { snowmen: { year: null, pin: ORLANDO } },
      winnerPicks: [],
    });

    expect(findTeamResult(results, "snowmen")).toMatchObject({
      yearsOff: null,
      yearPoints: 0,
      placePoints: 5000,
      total: 5000,
    });
  });

  it("scores 0 for a missing pin but still scores the year", () => {
    const results = calculateRoundResults({
      answer,
      guesserByTeam: everyTeamGuessing,
      guessByTeam: { snowmen: { year: 1990, pin: null } },
      winnerPicks: [],
    });

    expect(findTeamResult(results, "snowmen")).toMatchObject({
      distanceKm: null,
      yearPoints: 5000,
      placePoints: 0,
      total: 5000,
    });
  });

  it("scores a team with a guesser but no guess at all as 0, not as sat out", () => {
    const results = calculateRoundResults({
      answer,
      guesserByTeam: everyTeamGuessing,
      guessByTeam: { snowmen: perfectGuess },
      winnerPicks: [],
    });

    expect(findTeamResult(results, "elves")).toMatchObject({ satOut: false, total: 0 });
  });

  it("gives a sat-out team 0", () => {
    const results = calculateRoundResults({
      answer,
      guesserByTeam: { snowmen: "josh-weerisinghe", reindeer: "ethan-goon", elves: null },
      guessByTeam: { snowmen: perfectGuess, reindeer: { year: 1992, pin: null }, elves: perfectGuess },
      winnerPicks: [],
    });

    expect(findTeamResult(results, "elves")).toEqual({
      teamId: "elves",
      guess: null,
      yearsOff: null,
      distanceKm: null,
      yearPoints: 0,
      placePoints: 0,
      satOut: true,
      bonus: 0,
      total: 0,
    });
  });

  it("gives everyone 0 and no winner when no team played", () => {
    const results = calculateRoundResults({
      answer,
      guesserByTeam: {},
      guessByTeam: {},
      winnerPicks: [{ pickerTeamId: "snowmen", pickedTeamId: "reindeer" }],
    });

    expect(results.winningTeamIds).toEqual([]);
    expect(results.teams.map((team) => team.total)).toEqual([0, 0, 0, 0, 0]);
  });
});

describe("Pick the winner", () => {
  it("adds 500 to the picker's team for a correct pick and nothing for a wrong one", () => {
    const results = calculateRoundResults({
      answer,
      guesserByTeam: everyTeamGuessing,
      guessByTeam: { snowmen: perfectGuess, reindeer: closeGuess, elves: farGuess },
      winnerPicks: [
        { pickerTeamId: "elves", pickedTeamId: "snowmen" },
        { pickerTeamId: "gingerbread", pickedTeamId: "reindeer" },
      ],
    });

    expect(findTeamResult(results, "elves").bonus).toBe(500);
    expect(findTeamResult(results, "elves").total).toBe(
      findTeamResult(results, "elves").yearPoints + findTeamResult(results, "elves").placePoints + 500,
    );
    expect(findTeamResult(results, "gingerbread")).toMatchObject({ bonus: 0, total: 0 });
  });

  it("compares base points only, so a bonus never changes who won", () => {
    const results = calculateRoundResults({
      answer,
      guesserByTeam: everyTeamGuessing,
      guessByTeam: { snowmen: perfectGuess, reindeer: { year: 1991, pin: ORLANDO } },
      winnerPicks: [
        { pickerTeamId: "reindeer", pickedTeamId: "snowmen" },
        { pickerTeamId: "elves", pickedTeamId: "reindeer" },
      ],
    });

    expect(findTeamResult(results, "reindeer").total).toBeGreaterThan(
      findTeamResult(results, "snowmen").total,
    );
    expect(results.winningTeamIds).toEqual(["snowmen"]);
    expect(findTeamResult(results, "elves").bonus).toBe(0);
  });

  it("counts a pick of any tied team", () => {
    const results = calculateRoundResults({
      answer,
      guesserByTeam: everyTeamGuessing,
      guessByTeam: { snowmen: perfectGuess, reindeer: perfectGuess },
      winnerPicks: [
        { pickerTeamId: "elves", pickedTeamId: "snowmen" },
        { pickerTeamId: "gingerbread", pickedTeamId: "reindeer" },
      ],
    });

    expect(results.winningTeamIds).toEqual(["snowmen", "reindeer"]);
    expect(findTeamResult(results, "elves").bonus).toBe(500);
    expect(findTeamResult(results, "gingerbread").bonus).toBe(500);
  });

  it("pays at most once per team when two of its insiders pick right", () => {
    const results = calculateRoundResults({
      answer,
      guesserByTeam: everyTeamGuessing,
      guessByTeam: { snowmen: perfectGuess },
      winnerPicks: [
        { pickerTeamId: "elves", pickedTeamId: "snowmen" },
        { pickerTeamId: "elves", pickedTeamId: "snowmen" },
      ],
    });

    expect(findTeamResult(results, "elves").bonus).toBe(500);
  });

  it("never treats a sat-out team as the winner", () => {
    const results = calculateRoundResults({
      answer,
      guesserByTeam: { snowmen: "josh-weerisinghe", reindeer: "ethan-goon" },
      guessByTeam: { snowmen: farGuess, reindeer: farGuess, elves: perfectGuess },
      winnerPicks: [{ pickerTeamId: "snowmen", pickedTeamId: "elves" }],
    });

    expect(results.winningTeamIds).toEqual(["snowmen", "reindeer"]);
    expect(findTeamResult(results, "snowmen").bonus).toBe(0);
  });

  it("still gives a sat-out team its insider's bonus", () => {
    const results = calculateRoundResults({
      answer,
      guesserByTeam: { snowmen: "josh-weerisinghe" },
      guessByTeam: { snowmen: perfectGuess },
      winnerPicks: [{ pickerTeamId: "elves", pickedTeamId: "snowmen" }],
    });

    expect(findTeamResult(results, "elves")).toMatchObject({ satOut: true, bonus: 500, total: 500 });
  });
});

describe("buildSkippedRoundResults", () => {
  it("gives every team 0, no winners, and marks the round skipped", () => {
    const results = buildSkippedRoundResults();

    expect(results.skipped).toBe(true);
    expect(results.winningTeamIds).toEqual([]);
    expect(results.teams).toHaveLength(TEAM_IDS.length);
    expect(results.teams.every((team) => team.total === 0 && team.guess === null)).toBe(true);
  });
});
