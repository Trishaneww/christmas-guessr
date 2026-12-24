"use client";

import { useState } from "react";
import { ErrorToast } from "@/components/player/error-toast";
import { BrandMark } from "@/components/ui/brand-mark";
import { useHostGame } from "@/hooks/use-host-game";
import { useServerNow } from "@/hooks/use-server-now";
import { cn } from "@/lib/utils";
import { LiveView } from "./live-view";
import { LobbyView } from "./lobby-view";
import { PhotosView } from "./photos-view";
import { TakeoverAlerts } from "./takeover-alerts";

type HostTab = "photos" | "lobby" | "live";

const TAB_LABELS: Record<HostTab, string> = { photos: "Photos", lobby: "Lobby", live: "Live" };

export function HostConsole({ hostToken }: { hostToken: string }) {
  const { snapshot, send, clockOffsetMs, isOpen, lastError, clearError } = useHostGame(hostToken);
  const serverNow = useServerNow(clockOffsetMs);
  const [chosenTab, setChosenTab] = useState<HostTab | null>(null);

  if (!snapshot) {
    return <p className="p-8 text-muted-foreground">{isOpen ? "Loading the game…" : "Connecting to the game room…"}</p>;
  }
  const activeTab = chosenTab ?? (snapshot.phase === "lobby" ? (snapshot.photos.length ? "lobby" : "photos") : "live");

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="sticky top-0 z-30 border-b bg-white/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2.5 md:grid md:h-14 md:grid-cols-[1fr_auto_1fr] md:py-0 md:px-8">
          <BrandMark />
          <nav aria-label="Host views" className="order-last flex h-9 w-full items-center rounded-lg bg-muted p-1 md:order-none md:w-auto">
            {(Object.keys(TAB_LABELS) as HostTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                aria-current={activeTab === tab ? "page" : undefined}
                onClick={() => setChosenTab(tab)}
                className={cn(
                  "h-7 flex-1 rounded-md px-4 text-sm font-medium transition-colors md:flex-none",
                  activeTab === tab ? "bg-white text-ink shadow-xs" : "text-muted-foreground hover:text-ink",
                )}
              >
                {TAB_LABELS[tab]}
              </button>
            ))}
          </nav>
          <span className="flex items-center justify-self-end gap-2 text-sm text-muted-foreground">
            <span aria-hidden="true" className={cn("size-2 rounded-full", isOpen ? "bg-success" : "animate-pulse bg-warning")} />
            {isOpen ? "Connected" : "Reconnecting…"}
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 md:px-8">
        <TakeoverAlerts snapshot={snapshot} send={send} />
        {activeTab === "photos" && <PhotosView snapshot={snapshot} send={send} />}
        {activeTab === "lobby" && <LobbyView snapshot={snapshot} send={send} serverNow={serverNow} />}
        {activeTab === "live" && <LiveView snapshot={snapshot} send={send} serverNow={serverNow} />}
      </main>

      {lastError && <ErrorToast message={lastError.message} onDismiss={clearError} />}
    </div>
  );
}
