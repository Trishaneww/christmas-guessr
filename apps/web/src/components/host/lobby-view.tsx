import { QRCodeSVG } from "qrcode.react";
import type { ClientMessage, HostSnapshot } from "@which-christmas/shared";
import { Button } from "@/components/ui/button";
import { buildJoinedPlayers } from "@/lib/host-lobby";
import { buildJoinUrl } from "@/lib/room-url";
import { JoinedPlayerWall } from "./joined-player-wall";
import { TeamJoinSummary } from "./team-join-summary";

type LobbyViewProps = { snapshot: HostSnapshot; send: (message: ClientMessage) => void; serverNow: number };

export function LobbyView({ snapshot, send, serverNow }: LobbyViewProps) {
  const joinUrl = buildJoinUrl();
  const joinedPlayers = buildJoinedPlayers(snapshot, serverNow);
  const readyPhotoCount = snapshot.photos.filter((photo) => photo.isComplete).length;
  const isLobby = snapshot.phase === "lobby";

  return (
    <div className="flex flex-1 flex-col gap-10">
      <section className="flex flex-col items-center gap-6 rounded-2xl border bg-white p-6 shadow-xs md:flex-row md:gap-8 md:p-8">
        <div className="rounded-xl border p-3">
          <QRCodeSVG value={joinUrl} size={168} marginSize={0} title="Scan to join the game" />
        </div>
        <div className="flex flex-1 flex-col items-center gap-1 text-center md:items-start md:text-left">
          <span className="text-sm font-medium text-muted-foreground">Join at</span>
          <span className="text-3xl font-semibold tracking-[-0.03em] md:text-4xl">{joinUrl.replace(/^https?:\/\//, "")}</span>
          <span className="text-[15px] text-muted-foreground">Scan the code or open the link, then tap your name.</span>
        </div>
        <div className="flex flex-col items-center gap-3 md:items-end">
          <span className="flex items-baseline gap-2">
            <span className="text-5xl font-semibold tracking-[-0.04em] tabular-nums">{joinedPlayers.length}</span>
            <span className="text-base text-muted-foreground">of {snapshot.players.length} joined</span>
          </span>
          {isLobby ? (
            <Button className="px-6" disabled={!readyPhotoCount} onClick={() => send({ type: "startGame" })}>
              {readyPhotoCount ? `Start game · ${readyPhotoCount} photos` : "Add photos to start"}
            </Button>
          ) : (
            <span className="text-sm font-medium text-muted-foreground">Game running. Late players can still join.</span>
          )}
        </div>
      </section>

      <section aria-label="Players in the lobby" className="flex flex-1 flex-col items-center justify-center gap-8 pb-10">
        {joinedPlayers.length ? (
          <JoinedPlayerWall joinedPlayers={joinedPlayers} send={send} />
        ) : (
          <p className="m-0 flex animate-pulse items-center py-16 text-xl font-medium text-faint">Waiting for players…</p>
        )}
        <TeamJoinSummary joinedPlayers={joinedPlayers} />
      </section>
    </div>
  );
}
