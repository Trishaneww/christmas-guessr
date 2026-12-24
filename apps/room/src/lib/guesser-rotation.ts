import type { TeamId } from "@which-christmas/shared";
import type { GameState } from "./game-state";

/**
 * Picks the team's guesser for a round: the first player in rotation order who can guess, who then
 * moves to the back of the queue. Players skipped because they were offline or insiders keep their
 * place at the front, so they guess first next time.
 * @returns The chosen player's id, or null when nobody on the team can guess.
 */
export function pickNextGuesser(
  state: GameState,
  teamId: TeamId,
  isEligible: (playerId: string) => boolean,
) {
  const rotation = state.rotationByTeam[teamId];
  const chosenIndex = rotation.findIndex(isEligible);
  if (chosenIndex === -1) return null;

  const [chosenPlayerId] = rotation.splice(chosenIndex, 1);
  if (!chosenPlayerId) return null;
  rotation.push(chosenPlayerId);
  return chosenPlayerId;
}

export function movePlayerToFrontOfRotation(state: GameState, teamId: TeamId, playerId: string) {
  const rotation = state.rotationByTeam[teamId].filter((rotationPlayerId) => rotationPlayerId !== playerId);
  state.rotationByTeam[teamId] = [playerId, ...rotation];
}

export function movePlayerToBackOfRotation(state: GameState, teamId: TeamId, playerId: string) {
  const rotation = state.rotationByTeam[teamId].filter((rotationPlayerId) => rotationPlayerId !== playerId);
  state.rotationByTeam[teamId] = [...rotation, playerId];
}

/**
 * Predicts who guesses next without looking at the next photo, so showing it on the standings
 * screen can't hint at whose photo is coming up.
 */
export function predictNextGuesser(
  state: GameState,
  teamId: TeamId,
  hasJoined: (playerId: string) => boolean,
) {
  return state.rotationByTeam[teamId].find(hasJoined) ?? null;
}
