import { PICK_WINNER_BONUS, TEAMS, TEAM_BY_ID, type ClientMessage, type PlayerSnapshot } from "@which-christmas/shared";
import { Headline } from "@/components/ui/headline";
import { PhoneScreen } from "@/components/ui/phone-screen";
import { TeamDot } from "@/components/ui/team-dot";
import { calculateRemainingMs } from "@/lib/clock-sync";
import { formatPoints } from "@/lib/formatters";
import { RoundHeader } from "./round-header";

type InsiderScreenProps = {
  snapshot: PlayerSnapshot;
  send: (message: ClientMessage) => void;
  serverNow: number;
};

export function InsiderScreen({ snapshot, send, serverNow }: InsiderScreenProps) {
  const round = snapshot.round!;
  const ownTeam = snapshot.you ? TEAM_BY_ID.get(snapshot.you.teamId) : undefined;
  const otherTeams = TEAMS.filter((team) => team.id !== ownTeam?.id);
  const pickedTeam = round.winnerPick ? TEAM_BY_ID.get(round.winnerPick) : undefined;

  return (
    <PhoneScreen className="gap-[22px] px-[22px] pt-4 pb-7">
      <RoundHeader
        roundNumber={snapshot.roundNumber}
        roundCount={snapshot.roundCount}
        remainingMs={calculateRemainingMs(round.endsAt, serverNow, snapshot.pausedAt)}
      />

      <div className="flex flex-col gap-4 pt-2">
        <span className="flex size-[52px] items-center justify-center rounded-[14px] bg-christmas-tint">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#C8322F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 12s3.5-6 9-6c2 0 3.7.8 5 1.8M21 12s-3.5 6-9 6c-2 0-3.7-.8-5-1.8" />
            <path d="M4 20 20 4" />
          </svg>
        </span>
        <Headline lead="Poker face." rest="This one's your photo." />
        <p className="m-0 text-base leading-normal text-muted-foreground">
          You sit this round out. No hints, no groans, no laughing. Your teammates are on their own.
        </p>
      </div>

      <div className="mt-auto flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-[17px] font-medium tracking-[-0.01em]">
            Pick the winner. <span className="font-medium text-faint">Who&apos;ll get closest?</span>
          </span>
          <span className="text-sm leading-[1.45] text-muted-foreground">
            You know the answer. Watch the other teams and pick one. Right, and Team {ownTeam?.name} gets{" "}
            <span className="font-medium text-ink">+{formatPoints(PICK_WINNER_BONUS)}</span>.
          </span>
        </div>
        <div role="radiogroup" aria-label="Pick the team that will be closest" className="flex flex-col overflow-hidden rounded-xl border border-line">
          {otherTeams.map((team, index) => {
            const isChecked = round.winnerPick === team.id;
            return (
              <button
                key={team.id}
                type="button"
                role="radio"
                aria-checked={isChecked}
                onClick={() => send({ type: "pickWinner", teamId: team.id })}
                className={`flex h-11 items-center gap-3 px-4 text-[15px] font-medium ${index > 0 ? "border-t border-line" : ""} ${isChecked ? "bg-christmas-tint" : "bg-white"}`}
              >
                <TeamDot color={team.color} />
                <span className="flex-1 text-left">{team.name}</span>
                <span className={`flex size-[22px] items-center justify-center rounded-full border-[1.5px] ${isChecked ? "border-christmas" : "border-field-line"}`}>
                  {isChecked && <span className="size-3 rounded-full bg-christmas" />}
                </span>
              </button>
            );
          })}
        </div>
        <p className="m-0 text-center text-[13px] text-faint">
          {pickedTeam ? `You picked ${pickedTeam.name}. You can change it until time runs out.` : "You can change your pick until time runs out."}
        </p>
      </div>
    </PhoneScreen>
  );
}
