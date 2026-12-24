import type { Pin } from "@which-christmas/shared";
import { GameMap } from "@/components/map/game-map";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Headline } from "@/components/ui/headline";
import { TimerPill } from "@/components/ui/timer-pill";
import type { MapMarker } from "@/lib/map-markers";
import { LockAlert } from "./lock-alert";
import { YearPicker } from "./year-picker";

type GuessMapViewProps = {
  remainingMs: number;
  lockAlert: string | null;
  markers: MapMarker[];
  year: number | null;
  hasPin: boolean;
  isGuesser: boolean;
  guesserName: string | undefined;
  onYearChange: (year: number) => void;
  onPinDrop: (pin: Pin) => void;
  onLockIn: () => void;
  onBack: () => void;
};

export function GuessMapView({
  remainingMs,
  lockAlert,
  markers,
  year,
  hasPin,
  isGuesser,
  guesserName,
  onYearChange,
  onPinDrop,
  onLockIn,
  onBack,
}: GuessMapViewProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3.5 px-5 pt-4 pb-7">
      <div className="flex items-center justify-between">
        <Button variant="outline" size="icon" onClick={onBack} aria-label="Back to the photo">
          <ChevronLeft />
        </Button>
        <TimerPill remainingMs={remainingMs} />
      </div>

      <Headline lead="Where was it taken?" rest="Drop your pin, set the year." size="medium" />
      {lockAlert && <LockAlert message={lockAlert} />}

      <GameMap
        markers={markers}
        onPinDrop={onPinDrop}
        ariaLabel="World map. Tap where the photo was taken to drop your pin."
        className="min-h-[220px] flex-1"
      />

      <div className="flex flex-col gap-3">
        <YearPicker year={year} onYearChange={onYearChange} isCompact className="border-t border-line px-0 pt-3 pb-0" />
        {isGuesser ? (
          <Button className="w-full" onClick={onLockIn} disabled={!hasPin}>
            {hasPin ? "Lock in guess" : "Drop a pin first"}
          </Button>
        ) : (
          <p className="m-0 text-center text-sm text-muted-foreground">
            Only {guesserName ?? "your guesser"} can lock in. Your pin shows on their map.
          </p>
        )}
      </div>
    </div>
  );
}
