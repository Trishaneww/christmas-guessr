import {
  PICK_WINNER_BONUS,
  TEAMS,
  calculateDistanceKm,
  calculatePlacePoints,
  calculateYearPoints,
  type Answer,
  type Guess,
  type RoundResults,
  type TeamId,
  type TeamRoundResult,
} from "@which-christmas/shared";
import type { TeamRecord } from "./game-state";

type WinnerPick = { pickerTeamId: TeamId; pickedTeamId: TeamId };

type RoundResultsInput = {
  answer: Answer;
  guesserByTeam: TeamRecord<string | null>;
  guessByTeam: TeamRecord<Guess>;
  winnerPicks: WinnerPick[];
};

/**
 * Scores a round. A team with no guesser sat out and scores 0, like a team that didn't guess, though
 * its insider can still earn the pick-the-winner bonus. Pick the winner compares year and place
 * points only, among teams that played; a correct pick gives the picker's team the bonus at most
 * once, however many of its insiders picked right.
 */
export function calculateRoundResults({
  answer,
  guesserByTeam,
  guessByTeam,
  winnerPicks,
}: RoundResultsInput): RoundResults {
  const playedResults = TEAMS.filter((team) => guesserByTeam[team.id]).map((team) =>
    scoreGuess(team.id, guessByTeam[team.id] ?? { year: null, pin: null }, answer),
  );

  const playedBasePoints = playedResults.map((result) => result.yearPoints + result.placePoints);
  const bestBasePoints = playedBasePoints.length ? Math.max(...playedBasePoints) : null;
  const winningTeamIds = playedResults
    .filter((result) => result.yearPoints + result.placePoints === bestBasePoints)
    .map((result) => result.teamId);

  const teams = TEAMS.map((team): TeamRoundResult => {
    const playedResult = playedResults.find((result) => result.teamId === team.id);
    const hasCorrectPick = winnerPicks.some(
      (pick) => pick.pickerTeamId === team.id && winningTeamIds.includes(pick.pickedTeamId),
    );
    const bonus = hasCorrectPick ? PICK_WINNER_BONUS : 0;

    if (!playedResult) {
      return {
        teamId: team.id,
        guess: null,
        yearsOff: null,
        distanceKm: null,
        yearPoints: 0,
        placePoints: 0,
        satOut: true,
        bonus,
        total: bonus,
      };
    }
    return {
      ...playedResult,
      bonus,
      total: playedResult.yearPoints + playedResult.placePoints + bonus,
    };
  });

  return { teams, winningTeamIds, skipped: false };
}

export function buildSkippedRoundResults(): RoundResults {
  return {
    teams: TEAMS.map((team) => ({
      teamId: team.id,
      guess: null,
      yearsOff: null,
      distanceKm: null,
      yearPoints: 0,
      placePoints: 0,
      satOut: false,
      bonus: 0,
      total: 0,
    })),
    winningTeamIds: [],
    skipped: true,
  };
}

function scoreGuess(teamId: TeamId, guess: Guess, answer: Answer) {
  const yearsOff = guess.year === null ? null : Math.abs(guess.year - answer.year);
  const distanceKm = guess.pin === null ? null : calculateDistanceKm(guess.pin, answer.pin);
  return {
    teamId,
    guess,
    yearsOff,
    distanceKm,
    yearPoints: guess.year === null ? 0 : calculateYearPoints(guess.year, answer.year),
    placePoints: distanceKm === null ? 0 : calculatePlacePoints(distanceKm),
    satOut: false,
  };
}
