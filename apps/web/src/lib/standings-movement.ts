import type { Standing, TeamId } from "@which-christmas/shared";

export type StandingMovement = {
  previousTotal: number;
  previousRank: number;
  previousIndex: number;
  rankChange: number;
};

/**
 * Works out where each team stood before the latest round: its total minus that round's points.
 * Tied teams share a rank, as in the standings, and keep their current order so they don't swap.
 */
export function buildStandingMovements(standings: Standing[]) {
  const previousStandings = standings
    .map((standing, currentIndex) => ({ teamId: standing.teamId, previousTotal: standing.total - standing.lastRound, currentIndex }))
    .toSorted((first, second) => second.previousTotal - first.previousTotal || first.currentIndex - second.currentIndex);

  return new Map<TeamId, StandingMovement>(
    standings.map((standing) => {
      const previousTotal = standing.total - standing.lastRound;
      const previousRank = previousStandings.findIndex((other) => other.previousTotal === previousTotal) + 1;
      const previousIndex = previousStandings.findIndex((other) => other.teamId === standing.teamId);
      return [standing.teamId, { previousTotal, previousRank, previousIndex, rankChange: previousRank - standing.rank }];
    }),
  );
}

export function hasEarlierScores(standings: Standing[]) {
  return standings.some((standing) => standing.total - standing.lastRound > 0);
}
