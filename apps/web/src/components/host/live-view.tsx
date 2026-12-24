import { HOST_EXTEND_SECONDS, TEAMS, type ClientMessage, type HostSnapshot } from "@which-christmas/shared";
import { Button } from "@/components/ui/button";
import { calculateRemainingMs } from "@/lib/clock-sync";
import { formatCountdown } from "@/lib/formatters";
import { buildJoinedPlayers } from "@/lib/host-lobby";
import { PHASE_LABELS, findLiveDeadline } from "@/lib/host-live";
import { cn } from "@/lib/utils";
import { ConfirmActionDialog } from "./confirm-action-dialog";
import { JoinedPlayerWall } from "./joined-player-wall";
import { LiveAnswerCard } from "./live-answer-card";
import { LiveStandings } from "./live-standings";
import { ResetGameForm } from "./reset-game-form";
import { TeamRoundCard } from "./team-round-card";

type LiveViewProps = { snapshot: HostSnapshot; send: (message: ClientMessage) => void; serverNow: number };

export function LiveView({ snapshot, send, serverNow }: LiveViewProps) {
  const deadline = findLiveDeadline(snapshot);
  const isPaused = snapshot.pausedAt !== null;
  const isRound = snapshot.phase === "round";
  const canPause = ["round", "reveal", "standings"].includes(snapshot.phase);
  const canGoNext = ["reveal", "standings", "waiting"].includes(snapshot.phase);
  const canEndGame = snapshot.phase !== "lobby" && snapshot.phase !== "final";
  const isLastRound = snapshot.roundNumber >= snapshot.roundCount;
  const joinedPlayers = buildJoinedPlayers(snapshot, serverNow);

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium text-muted-foreground">{isPaused ? "Paused" : PHASE_LABELS[snapshot.phase]}</span>
          <h1 className="m-0 text-3xl font-semibold tracking-[-0.03em]">
            {snapshot.phase === "lobby" ? "Not started" : `Round ${snapshot.roundNumber}`}{" "}
            <span className="font-medium text-faint">of {snapshot.roundCount}</span>
          </h1>
        </div>
        {deadline !== null && (
          <span className={cn("text-5xl leading-none font-semibold tracking-[-0.04em] tabular-nums", isPaused && "text-faint")}>
            {formatCountdown(calculateRemainingMs(deadline, serverNow, snapshot.pausedAt))}
          </span>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-2">
        {isPaused ? (
          <Button onClick={() => send({ type: "resume" })}>Resume</Button>
        ) : (
          <Button variant="outline" onClick={() => send({ type: "pause" })} disabled={!canPause}>
            Pause
          </Button>
        )}
        <Button variant="outline" onClick={() => send({ type: "extendTime", seconds: HOST_EXTEND_SECONDS })} disabled={!isRound}>
          +{HOST_EXTEND_SECONDS} s
        </Button>
        <Button variant="outline" onClick={() => send({ type: "revealNow" })} disabled={!isRound}>
          Reveal now
        </Button>
        <ConfirmActionDialog
          title="Skip this round?"
          description="Nobody scores for it, and the game moves on to the next photo."
          confirmLabel="Skip round"
          onConfirm={() => send({ type: "skipRound" })}
          trigger={
            <Button variant="outline" disabled={!isRound}>
              Skip round
            </Button>
          }
        />
        <Button onClick={() => send({ type: "nextRound" })} disabled={!canGoNext}>
          {isLastRound ? "Show final" : "Next round"}
        </Button>
        <ConfirmActionDialog
          title="End the game now?"
          description="Every phone jumps to the final standings. Rounds that haven't been played are dropped."
          confirmLabel="End game"
          onConfirm={() => send({ type: "endGame" })}
          trigger={
            <Button variant="outline" className="ml-auto text-christmas-dark" disabled={!canEndGame}>
              End game
            </Button>
          }
        />
      </div>

      <LiveAnswerCard snapshot={snapshot} />

      <section aria-label="Teams this round" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {TEAMS.map((team) => (
          <TeamRoundCard key={team.id} team={team} snapshot={snapshot} send={send} serverNow={serverNow} />
        ))}
      </section>

      <LiveStandings snapshot={snapshot} />

      <section aria-labelledby="live-players-title" className="flex flex-col gap-4">
        <h2 id="live-players-title" className="m-0 text-base font-medium">
          Players <span className="font-normal text-muted-foreground tabular-nums">{joinedPlayers.length} of {snapshot.players.length}</span>
        </h2>
        {joinedPlayers.length ? (
          <JoinedPlayerWall joinedPlayers={joinedPlayers} send={send} className="justify-start" />
        ) : (
          <p className="m-0 text-sm text-muted-foreground">Nobody has joined yet.</p>
        )}
      </section>

      <ResetGameForm send={send} />
    </div>
  );
}
