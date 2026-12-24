import { TEAM_BY_ID, type Answer, type TeamId, type TeamRoundResult } from "@which-christmas/shared";
import type { MapMarker } from "./map-markers";

export function buildRevealMarkers(answer: Answer, teamResults: TeamRoundResult[], ownTeamId: TeamId | undefined) {
  const markers: MapMarker[] = teamResults.flatMap((result) => {
    const pin = result.guess?.pin;
    if (!pin) return [];
    const team = TEAM_BY_ID.get(result.teamId);
    return result.teamId === ownTeamId
      ? [{ id: `team-${result.teamId}`, pin, type: "team" as const }]
      : [{ id: `team-${result.teamId}`, pin, type: "team" as const, color: team?.color, label: team?.name }];
  });
  markers.push({ id: "answer", pin: answer.pin, type: "answer" });
  return markers;
}
