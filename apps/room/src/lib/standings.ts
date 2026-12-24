import { TEAMS, type Standing } from "@which-christmas/shared";
import type { GameState } from "./game-state";

export function buildStandings(state: GameState): Standing[] {
  const scoredRounds = state.rounds
    .map((round, roundIndex) => ({ results: round.results, roundNumber: roundIndex + 1 }))
    .filter((round) => round.results && !round.results.skipped);
  const latestScoredRound = scoredRounds.at(-1);

  const unranked = TEAMS.map((team) => {
    const roundPoints = scoredRounds.map((round) => ({
      roundNumber: round.roundNumber,
      points: round.results?.teams.find((result) => result.teamId === team.id)?.total ?? 0,
    }));
    const bestRound = roundPoints.reduce<(typeof roundPoints)[number] | null>(
      (best, round) => (!best || round.points > best.points ? round : best),
      null,
    );

    return {
      teamId: team.id,
      total: roundPoints.reduce((sum, round) => sum + round.points, 0),
      lastRound:
        latestScoredRound?.results?.teams.find((result) => result.teamId === team.id)?.total ?? 0,
      bestRound,
    };
  });

  const sorted = unranked.toSorted((first, second) => second.total - first.total);
  return sorted.map((standing) => ({
    ...standing,
    rank: sorted.findIndex((other) => other.total === standing.total) + 1,
  }));
}
