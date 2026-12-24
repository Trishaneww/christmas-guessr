"use client";

import { usePlayerGame } from "@/hooks/use-player-game";
import { useServerNow } from "@/hooks/use-server-now";
import { selectPlayerScreen } from "@/lib/player-screen";
import { PhoneScreen } from "@/components/ui/phone-screen";
import { ErrorToast } from "./error-toast";
import { FinalScreen } from "./final-screen";
import { GetReadyScreen } from "./get-ready-screen";
import { GuessingScreen } from "./guessing-screen";
import { InsiderScreen } from "./insider-screen";
import { JoinScreen } from "./join-screen";
import { LobbyScreen } from "./lobby-screen";
import { LockedInScreen } from "./locked-in-screen";
import { PausedOverlay } from "./paused-overlay";
import { RemovedScreen } from "./removed-screen";
import { RevealScreen } from "./reveal-screen";
import { StandingsScreen } from "./standings-screen";

export function PlayerGame() {
  const { snapshot, isKicked, lastError, clearError, send, clockOffsetMs, isOpen } = usePlayerGame();
  const serverNow = useServerNow(clockOffsetMs);
  const screenType = selectPlayerScreen(snapshot, isKicked, serverNow);

  if (screenType === "removed") return <RemovedScreen />;
  if (screenType === "connecting" || !snapshot) {
    return (
      <PhoneScreen className="items-center justify-center px-6">
        <p className="text-[15px] text-muted-foreground">Connecting to the game…</p>
      </PhoneScreen>
    );
  }

  return (
    <>
      {screenType === "join" && <JoinScreen snapshot={snapshot} send={send} />}
      {screenType === "lobby" && <LobbyScreen snapshot={snapshot} />}
      {screenType === "getReady" && <GetReadyScreen snapshot={snapshot} />}
      {screenType === "guessing" && (
        <GuessingScreen
          key={`${snapshot.roundNumber}-${snapshot.round?.role}`}
          snapshot={snapshot}
          send={send}
          serverNow={serverNow}
        />
      )}
      {screenType === "insider" && <InsiderScreen snapshot={snapshot} send={send} serverNow={serverNow} />}
      {screenType === "lockedIn" && <LockedInScreen snapshot={snapshot} serverNow={serverNow} />}
      {screenType === "reveal" && <RevealScreen snapshot={snapshot} />}
      {screenType === "standings" && <StandingsScreen snapshot={snapshot} />}
      {screenType === "final" && <FinalScreen snapshot={snapshot} />}
      {snapshot.pausedAt !== null && screenType !== "join" && <PausedOverlay />}
      {!isOpen && (
        <div className="fixed inset-x-0 top-0 z-40 bg-ink py-1.5 text-center text-[13px] font-medium text-white">
          Reconnecting…
        </div>
      )}
      {lastError && <ErrorToast message={lastError.message} onDismiss={clearError} />}
    </>
  );
}
