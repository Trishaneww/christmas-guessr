import type { ClientMessage } from "@which-christmas/shared";
import type { JoinedPlayer } from "@/lib/host-lobby";
import { cn } from "@/lib/utils";
import { ConfirmActionDialog } from "./confirm-action-dialog";

type JoinedPlayerChipProps = { joinedPlayer: JoinedPlayer; send: (message: ClientMessage) => void };

export function JoinedPlayerChip({ joinedPlayer, send }: JoinedPlayerChipProps) {
  const { player, team, presence } = joinedPlayer;
  const isAway = presence === "away";

  return (
    <ConfirmActionDialog
      title={`Remove ${player.firstName}?`}
      description="Their phone is signed out and the name becomes free for someone else to pick."
      confirmLabel="Remove"
      onConfirm={() => send({ type: "kick", playerId: player.id })}
      trigger={
        <button
          type="button"
          aria-label={`${player.firstName}, Team ${team.name}${isAway ? ", away" : ""}. Click to remove.`}
          className={cn(
            "flex h-11 animate-in items-center gap-2.5 rounded-xl border bg-white pr-4 pl-1.5 text-base font-medium shadow-xs transition-colors duration-300 fade-in zoom-in-95 hover:border-christmas hover:text-christmas-dark",
            isAway && "opacity-50",
          )}
        >
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-lg text-sm font-semibold text-white"
            style={{ backgroundColor: team.color }}
          >
            {player.firstName.charAt(0)}
          </span>
          {player.firstName}
          {isAway && <span className="text-xs font-normal text-muted-foreground">away</span>}
        </button>
      }
    />
  );
}
