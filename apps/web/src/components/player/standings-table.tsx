import type { Standing, TeamId } from "@which-christmas/shared";
import { formatPoints } from "@/lib/formatters";
import { StandingsRow } from "./standings-row";
import { StandingsTableHeader } from "./standings-table-header";

type StandingsTableProps = {
  standings: Standing[];
  ownTeamId: TeamId | undefined;
};

export function StandingsTable({ standings, ownTeamId }: StandingsTableProps) {
  return (
    <div className="flex flex-col">
      <StandingsTableHeader />
      {standings.map((standing) => (
        <StandingsRow
          key={standing.teamId}
          teamId={standing.teamId}
          rank={standing.rank}
          total={standing.total}
          detail={
            standing.bestRound
              ? `Best: round ${standing.bestRound.roundNumber}, ${formatPoints(standing.bestRound.points)}`
              : "No rounds scored"
          }
          isOwnTeam={standing.teamId === ownTeamId}
        />
      ))}
    </div>
  );
}
