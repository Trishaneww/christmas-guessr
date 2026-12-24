import { TEAM_BY_ID, type PlayerSnapshot } from "@which-christmas/shared";
import { Headline } from "@/components/ui/headline";
import { PhoneScreen } from "@/components/ui/phone-screen";
import { StandingsTable } from "./standings-table";

export function FinalScreen({ snapshot }: { snapshot: PlayerSnapshot }) {
  const winners = snapshot.standings.filter((standing) => standing.rank === 1);
  const winnerNames = winners.map((standing) => TEAM_BY_ID.get(standing.teamId)?.name).join(" and ");
  const ownTeamId = snapshot.you?.teamId;
  const isOwnTeamWinner = winners.some((standing) => standing.teamId === ownTeamId);

  return (
    <PhoneScreen className="gap-5 px-[22px] pt-4 pb-7">
      <div className="h-10" />
      <Headline
        lead={`${winners.length > 1 ? "Teams" : "Team"} ${winnerNames} ${winners.length > 1 ? "win" : "wins"}.`}
        rest={isOwnTeamWinner ? "That's you. Merry Christmas." : "Merry Christmas."}
      />
      <StandingsTable standings={snapshot.standings} ownTeamId={ownTeamId} />
      <p className="m-0 mt-auto text-center text-sm text-faint">Thanks for playing.</p>
    </PhoneScreen>
  );
}
