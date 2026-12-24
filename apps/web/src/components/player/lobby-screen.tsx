import { TEAM_BY_ID, findPlayersOnTeam, type PlayerSnapshot } from "@which-christmas/shared";
import { BrandMark } from "@/components/ui/brand-mark";
import { Headline } from "@/components/ui/headline";
import { PhoneScreen } from "@/components/ui/phone-screen";
import { TeamDot } from "@/components/ui/team-dot";

export function LobbyScreen({ snapshot }: { snapshot: PlayerSnapshot }) {
  const team = snapshot.you ? TEAM_BY_ID.get(snapshot.you.teamId) : undefined;
  if (!team) return null;
  const teammates = findPlayersOnTeam(team.id);

  return (
    <PhoneScreen className="gap-[26px] px-[22px] pt-[18px] pb-7">
      <BrandMark />
      <Headline lead={`You're on Team ${team.name}.`} rest="Waiting for the host to start." />

      <div className="flex flex-col">
        <div className="flex items-center gap-2 border-b border-line px-0.5 pb-2 text-xs font-medium text-muted-foreground">
          <TeamDot color={team.color} size={8} />
          Team {team.name}
        </div>
        {teammates.map((teammate) => {
          const hasJoined = snapshot.presenceByPlayer[teammate.id] !== "notJoined";
          return (
            <div key={teammate.id} className="flex items-center justify-between border-b border-line px-0.5 py-3 text-[15px]">
              <span className={teammate.id === snapshot.you?.playerId ? "font-medium" : ""}>
                {teammate.firstName}
                {teammate.id === snapshot.you?.playerId && <span className="font-normal text-muted-foreground"> · you</span>}
              </span>
              <span className={`text-sm ${hasJoined ? "text-ink" : "text-faint"}`}>{hasJoined ? "Joined" : "Not here yet"}</span>
            </div>
          );
        })}
      </div>

      <p className="m-0 mt-auto text-center text-sm leading-normal text-muted-foreground">
        {snapshot.roundCount} photos tonight. Keep this tab open; it comes back by itself if you lock your phone.
      </p>
    </PhoneScreen>
  );
}
