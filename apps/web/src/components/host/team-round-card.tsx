import { PLAYER_BY_ID, TEAM_BY_ID, findPlayersOnTeam, type ClientMessage, type HostSnapshot, type Team } from "@which-christmas/shared";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TeamDot } from "@/components/ui/team-dot";
import { describeTeamRoundStatus, findTeamGuesserId } from "@/lib/host-live";
import { cn } from "@/lib/utils";
import { PresenceDot } from "./presence-dot";

type TeamRoundCardProps = { team: Team; snapshot: HostSnapshot; send: (message: ClientMessage) => void; serverNow: number };

export function TeamRoundCard({ team, snapshot, send, serverNow }: TeamRoundCardProps) {
  const round = snapshot.round;
  const isRound = snapshot.phase === "round" && !!round;
  const guesserId = findTeamGuesserId(snapshot, team.id);
  const status = describeTeamRoundStatus(snapshot, team.id, serverNow);
  const draft = round?.drafts[team.id];
  const selectableTeammates = findPlayersOnTeam(team.id).filter((player) => !isRound || !round.insiderIds.includes(player.id));
  const insiderPicks = round
    ? Object.entries(round.winnerPicks).filter(([pickerId]) => PLAYER_BY_ID.get(pickerId)?.team === team.id)
    : [];

  return (
    <article aria-label={`Team ${team.name}`} className="flex flex-col gap-3 rounded-xl border bg-white p-4 shadow-xs">
      <h3 className="m-0 flex items-center gap-2 truncate text-[15px] font-medium">
        <TeamDot color={team.color} />
        {team.name}
      </h3>

      <Select value={guesserId ?? undefined} onValueChange={(playerId) => send({ type: "setGuesser", teamId: team.id, playerId })}>
        <SelectTrigger aria-label={`${isRound ? "Guesser" : "Next guesser"} for ${team.name}`} className="w-full">
          <SelectValue placeholder={isRound ? "Sitting out" : "Nobody yet"} />
        </SelectTrigger>
        <SelectContent>
          {selectableTeammates.map((player) => (
            <SelectItem key={player.id} value={player.id}>
              {player.firstName}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <span
        className={cn(
          "flex w-fit items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium",
          status.isLockedIn ? "bg-success-tint text-success" : "bg-muted text-muted-foreground",
        )}
      >
        {status.presence && <PresenceDot presence={status.presence} />}
        {status.label}
      </span>

      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t pt-3 text-sm">
        <dt className="text-muted-foreground">Draft</dt>
        <dd className="m-0 text-right tabular-nums">{draft ? `${draft.year ?? "No year"} · ${draft.pin ? "pin" : "no pin"}` : "—"}</dd>
        {insiderPicks.map(([pickerId, pickedTeamId]) => (
          <div key={pickerId} className="contents">
            <dt className="text-muted-foreground">{PLAYER_BY_ID.get(pickerId)?.firstName}</dt>
            <dd className="m-0 text-right">picked {TEAM_BY_ID.get(pickedTeamId)?.name}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
