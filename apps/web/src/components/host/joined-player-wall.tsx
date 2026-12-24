import type { ClientMessage } from "@which-christmas/shared";
import type { JoinedPlayer } from "@/lib/host-lobby";
import { cn } from "@/lib/utils";
import { JoinedPlayerChip } from "./joined-player-chip";

type JoinedPlayerWallProps = { joinedPlayers: JoinedPlayer[]; send: (message: ClientMessage) => void; className?: string };

export function JoinedPlayerWall({ joinedPlayers, send, className }: JoinedPlayerWallProps) {
  return (
    <ul aria-label="Joined players" className={cn("m-0 flex list-none flex-wrap justify-center gap-3 p-0", className)}>
      {joinedPlayers.map((joinedPlayer) => (
        <li key={joinedPlayer.player.id}>
          <JoinedPlayerChip joinedPlayer={joinedPlayer} send={send} />
        </li>
      ))}
    </ul>
  );
}
