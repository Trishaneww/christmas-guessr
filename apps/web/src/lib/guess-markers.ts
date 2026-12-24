import { PLAYER_BY_ID, type Pin, type Suggestion } from "@which-christmas/shared";
import type { MapMarker } from "./map-markers";

type GuessMarkersInput = {
  ownPin: Pin | null;
  isGuesser: boolean;
  guesserId: string | null;
  guesserDraftPin: Pin | null;
  suggestions: Suggestion[];
};

export function buildGuessMarkers({ ownPin, isGuesser, guesserId, guesserDraftPin, suggestions }: GuessMarkersInput) {
  const markers: MapMarker[] = suggestions.flatMap((suggestion) =>
    suggestion.pin && suggestion.playerId !== guesserId
      ? [
          {
            id: `suggestion-${suggestion.playerId}`,
            pin: suggestion.pin,
            type: "suggestion" as const,
            label: PLAYER_BY_ID.get(suggestion.playerId)?.firstName,
          },
        ]
      : [],
  );
  if (!isGuesser && guesserDraftPin) {
    markers.push({
      id: "guesser-draft",
      pin: guesserDraftPin,
      type: "team",
      label: guesserId ? PLAYER_BY_ID.get(guesserId)?.firstName : undefined,
    });
  }
  if (ownPin) markers.push({ id: "own-pin", pin: ownPin, type: "guess" });
  return markers;
}
