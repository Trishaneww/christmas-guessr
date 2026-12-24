import type { CSSProperties, ReactNode, Ref } from "react";
import { TEAM_BY_ID, type TeamId } from "@which-christmas/shared";
import { TeamDot } from "@/components/ui/team-dot";
import { formatPoints } from "@/lib/formatters";
import { cn } from "@/lib/utils";

type StandingsRowProps = {
  teamId: TeamId;
  rank: number;
  total: number;
  detail: string;
  isOwnTeam: boolean;
  movementBadge?: ReactNode;
  className?: string;
  style?: CSSProperties;
  ref?: Ref<HTMLDivElement>;
};

export function StandingsRow({ teamId, rank, total, detail, isOwnTeam, movementBadge, className, style, ref }: StandingsRowProps) {
  const team = TEAM_BY_ID.get(teamId);
  return (
    <div
      ref={ref}
      style={style}
      className={cn(
        "flex items-center gap-3 border-b border-line px-1 py-3",
        isOwnTeam && "-mx-1 rounded-[10px] border-transparent bg-panel px-2",
        className,
      )}
    >
      <span className="w-[18px] text-sm text-faint tabular-nums">{rank}</span>
      <TeamDot color={team?.color ?? "#8A93A6"} />
      <span className="flex flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-1.5 text-[15px] font-medium">
          <span>
            {team?.name}
            {isOwnTeam && <span className="font-normal text-muted-foreground"> · you</span>}
          </span>
          {movementBadge}
        </span>
        <span className="text-[13px] text-muted-foreground">{detail}</span>
      </span>
      <span className="text-[17px] font-medium tabular-nums">{formatPoints(total)}</span>
    </div>
  );
}
