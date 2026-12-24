"use client";

import { useMemo, useState } from "react";
import { PLAYER_BY_ID, TEAM_BY_ID, type ClientMessage, type PlayerSnapshot } from "@which-christmas/shared";
import { useGuessInput } from "@/hooks/use-guess-input";
import { calculateRemainingMs } from "@/lib/clock-sync";
import { buildGuessMarkers } from "@/lib/guess-markers";
import { PhoneScreen } from "@/components/ui/phone-screen";
import { GuessMapView } from "./guess-map-view";
import { GuessPhotoView } from "./guess-photo-view";

type GuessingScreenProps = {
  snapshot: PlayerSnapshot;
  send: (message: ClientMessage) => void;
  serverNow: number;
};

export function GuessingScreen({ snapshot, send, serverNow }: GuessingScreenProps) {
  const round = snapshot.round!;
  const [view, setView] = useState<"photo" | "map">("photo");
  const { year, pin, updateYear, dropPin, lockIn, isGuesser } = useGuessInput({
    role: round.role,
    teamDraft: round.teamDraft,
    send,
  });

  const guesserName = round.teamGuesserId ? PLAYER_BY_ID.get(round.teamGuesserId)?.firstName : undefined;
  const firstLockedTeam = round.firstLockedTeamId ? TEAM_BY_ID.get(round.firstLockedTeamId) : undefined;
  const remainingMs = calculateRemainingMs(round.endsAt, serverNow, snapshot.pausedAt);
  const markers = useMemo(
    () =>
      buildGuessMarkers({
        ownPin: pin,
        isGuesser,
        guesserId: round.teamGuesserId,
        guesserDraftPin: round.teamDraft?.pin ?? null,
        suggestions: round.suggestions,
      }),
    [pin, isGuesser, round.teamGuesserId, round.teamDraft?.pin, round.suggestions],
  );

  const sharedProps = {
    roundNumber: snapshot.roundNumber,
    roundCount: snapshot.roundCount,
    remainingMs,
    lockAlert: firstLockedTeam && firstLockedTeam.id !== snapshot.you?.teamId ? `${firstLockedTeam.name} locked in. 15 seconds left.` : null,
  };

  return (
    <PhoneScreen className="h-dvh">
      {view === "photo" ? (
        <GuessPhotoView
          {...sharedProps}
          photoUrl={round.photoUrl}
          teamName={snapshot.you ? TEAM_BY_ID.get(snapshot.you.teamId)?.name ?? "" : ""}
          isGuesser={isGuesser}
          guesserName={guesserName}
          guesserDraftYear={round.teamDraft?.year ?? null}
          suggestions={round.suggestions}
          year={year}
          hasPin={!!pin}
          onYearChange={updateYear}
          onOpenMap={() => setView("map")}
        />
      ) : (
        <GuessMapView
          {...sharedProps}
          markers={markers}
          year={year}
          hasPin={!!pin}
          isGuesser={isGuesser}
          guesserName={guesserName}
          onYearChange={updateYear}
          onPinDrop={dropPin}
          onLockIn={lockIn}
          onBack={() => setView("photo")}
        />
      )}
    </PhoneScreen>
  );
}
