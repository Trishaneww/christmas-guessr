import { TEAMS, type PlayerSnapshot } from "@which-christmas/shared";
import { GameMap } from "@/components/map/game-map";
import { Headline } from "@/components/ui/headline";
import { PhoneScreen } from "@/components/ui/phone-screen";
import { TeamDot } from "@/components/ui/team-dot";
import { calculateRemainingMs } from "@/lib/clock-sync";
import { formatCountdown } from "@/lib/formatters";
import { RoundHeader } from "./round-header";

type LockedInScreenProps = { snapshot: PlayerSnapshot; serverNow: number };

export function LockedInScreen({ snapshot, serverNow }: LockedInScreenProps) {
  const round = snapshot.round!;
  const lockIn = round.teamLockIn!;
  const remainingMs = calculateRemainingMs(round.endsAt, serverNow, snapshot.pausedAt);

  return (
    <PhoneScreen className="gap-[22px] px-[22px] pt-4 pb-7">
      <RoundHeader roundNumber={snapshot.roundNumber} roundCount={snapshot.roundCount} remainingMs={null} />
      <Headline lead={`Locked in: ${lockIn.year}.`} rest="Your pin is on the map." />

      <GameMap
        markers={[{ id: "locked-in", pin: lockIn.pin, type: "guess" }]}
        fitPins={[lockIn.pin]}
        ariaLabel="Map showing your team's locked-in pin"
        className="h-[220px] shrink-0"
      />

      <div className="flex items-baseline justify-between">
        <span className="text-[15px] text-muted-foreground">Round ends in</span>
        <span className="text-[34px] font-semibold tracking-[-0.03em] tabular-nums">{formatCountdown(remainingMs)}</span>
      </div>

      <div className="flex flex-col">
        {TEAMS.map((team) => {
          const isLocked = round.lockedTeamIds.includes(team.id);
          return (
            <div key={team.id} className="flex items-center gap-2.5 border-b border-line px-0.5 py-3 text-[15px]">
              <TeamDot color={team.color} />
              <span className={`flex-1 ${team.id === snapshot.you?.teamId ? "font-medium" : ""}`}>{team.name}</span>
              <span className={`text-sm ${isLocked ? "font-medium text-ink" : "text-faint"}`}>
                {isLocked ? "Locked in" : "Still guessing"}
              </span>
            </div>
          );
        })}
      </div>
    </PhoneScreen>
  );
}
