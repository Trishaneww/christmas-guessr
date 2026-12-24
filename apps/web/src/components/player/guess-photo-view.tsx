import { PLAYER_BY_ID, type Suggestion } from "@which-christmas/shared";
import { LockAlert } from "./lock-alert";
import { MapTileButton } from "./map-tile-button";
import { RoundHeader } from "./round-header";
import { YearPicker } from "./year-picker";

type GuessPhotoViewProps = {
  roundNumber: number;
  roundCount: number;
  remainingMs: number;
  lockAlert: string | null;
  photoUrl: string;
  teamName: string;
  isGuesser: boolean;
  guesserName: string | undefined;
  guesserDraftYear: number | null;
  suggestions: Suggestion[];
  year: number | null;
  hasPin: boolean;
  onYearChange: (year: number) => void;
  onOpenMap: () => void;
};

export function GuessPhotoView({
  roundNumber,
  roundCount,
  remainingMs,
  lockAlert,
  photoUrl,
  teamName,
  isGuesser,
  guesserName,
  guesserDraftYear,
  suggestions,
  year,
  hasPin,
  onYearChange,
  onOpenMap,
}: GuessPhotoViewProps) {
  const suggestedYears = suggestions.filter((suggestion) => suggestion.year !== null);

  return (
    <>
      <div className="px-5 pt-4 pb-2">
        <RoundHeader roundNumber={roundNumber} roundCount={roundCount} remainingMs={remainingMs} />
      </div>
      <div className="px-5 pb-3 text-sm text-muted-foreground">
        {isGuesser ? (
          <>
            Your turn to guess for <span className="font-medium text-ink">Team {teamName}</span>
          </>
        ) : (
          <>
            <span className="font-medium text-ink">{guesserName ?? "Nobody"}</span> is guessing
            {guesserDraftYear !== null && (
              <>
                {" · "}
                <span className="font-medium text-ink tabular-nums">{guesserDraftYear}</span>
              </>
            )}
            . Suggest a year and a pin.
          </>
        )}
      </div>
      {lockAlert && <LockAlert message={lockAlert} />}

      <div className="relative mx-3 min-h-0 flex-1 overflow-hidden rounded-[14px] bg-photo-slot">
        <img src={photoUrl} alt="The family Christmas photo for this round" className="size-full object-contain" />
        <MapTileButton onClick={onOpenMap} hasPin={hasPin} />
      </div>

      {suggestedYears.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-5 pt-3" aria-label="Your team's suggestions">
          {suggestedYears.map((suggestion) => (
            <span key={suggestion.playerId} className="rounded-full bg-panel px-2.5 py-1 text-[13px] text-muted-foreground">
              {PLAYER_BY_ID.get(suggestion.playerId)?.firstName}{" "}
              <span className="font-medium text-ink tabular-nums">{suggestion.year}</span>
            </span>
          ))}
        </div>
      )}
      <YearPicker year={year} onYearChange={onYearChange} />
    </>
  );
}
