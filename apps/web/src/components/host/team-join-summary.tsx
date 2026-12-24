import { TEAMS, findPlayersOnTeam } from "@which-christmas/shared";
import { TeamDot } from "@/components/ui/team-dot";
import type { JoinedPlayer } from "@/lib/host-lobby";

export function TeamJoinSummary({ joinedPlayers }: { joinedPlayers: JoinedPlayer[] }) {
  return (
    <ul aria-label="Players joined per team" className="m-0 flex list-none flex-wrap justify-center gap-2 p-0">
      {TEAMS.map((team) => {
        const joinedCount = joinedPlayers.filter((joinedPlayer) => joinedPlayer.team.id === team.id).length;
        return (
          <li key={team.id} className="flex h-8 items-center gap-2 rounded-full bg-muted px-3 text-sm text-muted-foreground">
            <TeamDot color={team.color} />
            {team.name}
            <span className="font-medium text-ink tabular-nums">
              {joinedCount}/{findPlayersOnTeam(team.id).length}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
