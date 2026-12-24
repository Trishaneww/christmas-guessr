"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import type { Standing } from "@which-christmas/shared";
import { useCountUp } from "@/hooks/use-count-up";
import type { StandingsRevealStage } from "@/hooks/use-standings-reveal";
import { formatPoints } from "@/lib/formatters";
import type { StandingMovement } from "@/lib/standings-movement";
import { cn } from "@/lib/utils";
import { StandingsRow } from "./standings-row";

type AnimatedStandingsRowProps = {
  standing: Standing;
  movement: StandingMovement;
  rowsToTravel: number;
  showsMovement: boolean;
  stage: StandingsRevealStage;
  moveDurationMs: number;
  isOwnTeam: boolean;
};

export function AnimatedStandingsRow({
  standing,
  movement,
  rowsToTravel,
  showsMovement,
  stage,
  moveDurationMs,
  isOwnTeam,
}: AnimatedStandingsRowProps) {
  const hasStartedMoving = stage !== "before";
  const shownTotal = useCountUp(movement.previousTotal, standing.total, moveDurationMs, hasStartedMoving);

  return (
    <StandingsRow
      teamId={standing.teamId}
      rank={hasStartedMoving || !showsMovement ? standing.rank : movement.previousRank}
      total={shownTotal}
      detail={`+${formatPoints(standing.lastRound)} last round`}
      isOwnTeam={isOwnTeam}
      movementBadge={stage === "after" && showsMovement && <MovementBadge rankChange={movement.rankChange} />}
      className={cn("relative", !isOwnTeam && "bg-white", movement.rankChange > 0 && "z-10")}
      style={{
        transform: hasStartedMoving ? "translateY(0)" : `translateY(${rowsToTravel * 100}%)`,
        transition: hasStartedMoving ? `transform ${moveDurationMs}ms cubic-bezier(0.22, 1, 0.36, 1)` : "none",
      }}
    />
  );
}

function MovementBadge({ rankChange }: { rankChange: number }) {
  if (rankChange === 0) return null;
  const hasMovedUp = rankChange > 0;
  return (
    <span
      className={cn(
        "inline-flex items-center text-xs font-medium tabular-nums animate-in fade-in zoom-in-75 duration-300",
        hasMovedUp ? "text-success" : "text-muted-foreground",
      )}
      aria-label={hasMovedUp ? `Up ${rankChange}` : `Down ${-rankChange}`}
    >
      {hasMovedUp ? <ArrowUp className="size-3" strokeWidth={2.5} /> : <ArrowDown className="size-3" strokeWidth={2.5} />}
      {Math.abs(rankChange)}
    </span>
  );
}
