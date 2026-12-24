"use client";

import { useMemo } from "react";
import type { Standing, TeamId } from "@which-christmas/shared";
import { useStandingsReveal } from "@/hooks/use-standings-reveal";
import { buildStandingMovements, hasEarlierScores } from "@/lib/standings-movement";
import { AnimatedStandingsRow } from "./animated-standings-row";
import { StandingsTableHeader } from "./standings-table-header";

type AnimatedStandingsTableProps = {
  standings: Standing[];
  ownTeamId: TeamId | undefined;
};

export function AnimatedStandingsTable({ standings, ownTeamId }: AnimatedStandingsTableProps) {
  const movements = useMemo(() => buildStandingMovements(standings), [standings]);
  const showsMovement = useMemo(() => hasEarlierScores(standings), [standings]);
  const { stage, moveDurationMs } = useStandingsReveal();

  return (
    <div className="flex flex-col">
      <StandingsTableHeader />
      {standings.map((standing, currentIndex) => (
        <AnimatedStandingsRow
          key={standing.teamId}
          standing={standing}
          movement={movements.get(standing.teamId)!}
          rowsToTravel={showsMovement ? movements.get(standing.teamId)!.previousIndex - currentIndex : 0}
          showsMovement={showsMovement}
          stage={stage}
          moveDurationMs={moveDurationMs}
          isOwnTeam={standing.teamId === ownTeamId}
        />
      ))}
    </div>
  );
}
