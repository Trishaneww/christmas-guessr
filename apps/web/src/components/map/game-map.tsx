"use client";

import { useGameMap } from "@/hooks/use-game-map";
import type { MapMarker } from "@/lib/map-markers";
import type { Pin } from "@which-christmas/shared";

const NO_PINS: Pin[] = [];

type GameMapProps = {
  markers: MapMarker[];
  onPinDrop?: (pin: Pin) => void;
  connectingLine?: [Pin, Pin] | null;
  fitPins?: Pin[];
  className?: string;
  ariaLabel: string;
};

export function GameMap({
  markers,
  onPinDrop,
  connectingLine = null,
  fitPins = NO_PINS,
  className,
  ariaLabel,
}: GameMapProps) {
  const { containerRef, hasFailed } = useGameMap({ markers, onPinDrop, connectingLine, fitPins });

  if (hasFailed) {
    return (
      <div className={`flex items-center justify-center rounded-[14px] bg-panel p-6 text-center ${className ?? ""}`}>
        <p className="text-[15px] leading-normal text-muted-foreground">
          This phone can&apos;t show the map. Use a teammate&apos;s phone for this part.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      role="application"
      aria-label={ariaLabel}
      className={`overflow-hidden rounded-[14px] bg-panel ${className ?? ""}`}
    />
  );
}
