import { PLAYER_BY_ID, TEAM_BY_ID, type PlayerSnapshot } from "@which-christmas/shared";
import { Headline } from "@/components/ui/headline";
import { PhoneScreen } from "@/components/ui/phone-screen";
import { AnimatedStandingsTable } from "./animated-standings-table";

export function StandingsScreen({ snapshot }: { snapshot: PlayerSnapshot }) {
  const ownTeam = snapshot.you ? TEAM_BY_ID.get(snapshot.you.teamId) : undefined;
  const nextGuesser = snapshot.nextGuesserId ? PLAYER_BY_ID.get(snapshot.nextGuesserId) : undefined;
  const isLastRound = snapshot.roundNumber >= snapshot.roundCount;
  const progressPercent = snapshot.roundCount ? (snapshot.roundNumber / snapshot.roundCount) * 100 : 0;

  return (
    <PhoneScreen className="gap-5 px-[22px] pt-4 pb-7">
      <div className="h-10" />
      <Headline lead="Standings." rest={`After round ${snapshot.roundNumber} of ${snapshot.roundCount}.`} />

      <div className="h-1.5 overflow-hidden rounded-[3px] bg-track" role="progressbar" aria-valuemin={0} aria-valuemax={snapshot.roundCount} aria-valuenow={snapshot.roundNumber} aria-label="Rounds played">
        <div className="h-full bg-christmas" style={{ width: `${progressPercent}%` }} />
      </div>

      <AnimatedStandingsTable key={snapshot.roundNumber} standings={snapshot.standings} ownTeamId={ownTeam?.id} />

      {!isLastRound && nextGuesser && ownTeam && (
        <p className="m-0 text-sm leading-normal text-muted-foreground">
          Next guesser for Team {ownTeam.name} is <span className="font-medium text-ink">{nextGuesser.firstName}</span>.
        </p>
      )}

      <div className="mt-auto flex h-9 items-center justify-center rounded-md bg-muted text-sm font-medium text-muted-foreground">
        {isLastRound ? "Final results coming up" : snapshot.phase === "waiting" ? "Next round coming up" : "Next round soon"}
      </div>
    </PhoneScreen>
  );
}
