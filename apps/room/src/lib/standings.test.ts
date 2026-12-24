import { TEAM_IDS, type TeamId } from "@which-christmas/shared";
import { describe, expect, it } from "vitest";
import { createInitialGameState, type Round, type TeamRecord } from "./game-state";
import { buildSkippedRoundResults } from "./round-results";
import { buildStandings } from "./standings";

function buildScoredRound(totalByTeam: TeamRecord<number>): Round {
  const results = buildSkippedRoundResults();
  return {
    photoId: "photo-1",
    createdAt: 0,
    startsAt: 0,
    endsAt: 0,
    guesserByTeam: {},
    guesserOfflineSinceByTeam: {},
    drafts: {},
    lockIns: {},
    winnerPicks: {},
    firstLockedTeamId: null,
    results: {
      ...results,
      skipped: false,
      teams: results.teams.map((team) => ({ ...team, total: totalByTeam[team.teamId] ?? 0 })),
    },
  };
}

function findStanding(standings: ReturnType<typeof buildStandings>, teamId: TeamId) {
  const standing = standings.find((candidate) => candidate.teamId === teamId);
  if (!standing) throw new Error(`No standing for ${teamId}`);
  return standing;
}

describe("buildStandings", () => {
  it("starts every team tied first on 0", () => {
    const standings = buildStandings(createInitialGameState());

    expect(standings.map((standing) => standing.teamId)).toEqual([...TEAM_IDS]);
    expect(standings[0]).toEqual({ teamId: "snowmen", rank: 1, total: 0, lastRound: 0, bestRound: null });
    expect(standings.every((standing) => standing.rank === 1)).toBe(true);
  });

  it("adds up rounds and ranks by total, reporting the last and best rounds", () => {
    const state = createInitialGameState();
    state.rounds = [
      buildScoredRound({ snowmen: 9_000, reindeer: 4_000 }),
      buildScoredRound({ snowmen: 1_000, reindeer: 7_000 }),
    ];

    const standings = buildStandings(state);

    expect(standings.slice(0, 2)).toEqual([
      {
        teamId: "reindeer",
        rank: 1,
        total: 11_000,
        lastRound: 7_000,
        bestRound: { roundNumber: 2, points: 7_000 },
      },
      {
        teamId: "snowmen",
        rank: 2,
        total: 10_000,
        lastRound: 1_000,
        bestRound: { roundNumber: 1, points: 9_000 },
      },
    ]);
  });

  it("shares a rank between tied teams and skips the next one", () => {
    const state = createInitialGameState();
    state.rounds = [buildScoredRound({ snowmen: 500, reindeer: 500, elves: 100 })];

    const standings = buildStandings(state);

    expect(standings.map((standing) => standing.rank)).toEqual([1, 1, 3, 4, 4]);
  });

  it("leaves out skipped and unfinished rounds while keeping round numbers", () => {
    const state = createInitialGameState();
    const skippedRound = { ...buildScoredRound({}), results: buildSkippedRoundResults() };
    const runningRound = { ...buildScoredRound({}), results: null };
    state.rounds = [skippedRound, buildScoredRound({ elves: 800 }), runningRound];

    expect(findStanding(buildStandings(state), "elves")).toMatchObject({
      total: 800,
      lastRound: 800,
      bestRound: { roundNumber: 2, points: 800 },
    });
  });
});
