"use client";

import { useMemo } from "react";
import { PICK_WINNER_BONUS, TEAM_BY_ID, type PlayerSnapshot } from "@which-christmas/shared";
import { GameMap } from "@/components/map/game-map";
import { Headline } from "@/components/ui/headline";
import { PhoneScreen } from "@/components/ui/phone-screen";
import { formatDistanceKm, formatPoints, formatYearsOff } from "@/lib/formatters";
import { buildRevealMarkers } from "@/lib/reveal-markers";
import { RevealScoreRow } from "./reveal-score-row";

export function RevealScreen({ snapshot }: { snapshot: PlayerSnapshot }) {
  const { answer, results } = snapshot.reveal!;
  const ownTeamId = snapshot.you?.teamId;
  const ownTeam = ownTeamId ? TEAM_BY_ID.get(ownTeamId) : undefined;
  const ownResult = results.teams.find((result) => result.teamId === ownTeamId);
  const ownPin = ownResult?.guess?.pin ?? null;
  const markers = useMemo(() => buildRevealMarkers(answer, results.teams, ownTeamId), [answer, results.teams, ownTeamId]);

  return (
    <PhoneScreen className="gap-3.5 px-[22px] pt-4 pb-7">
      <span className="flex h-10 items-center text-[17px] font-medium tracking-[-0.01em]">
        Round {snapshot.roundNumber}
        <span className="ml-[5px] font-medium text-faint">· the answer</span>
      </span>

      <Headline
        size="medium"
        lead={`Christmas ${answer.year}.`}
        rest={`${answer.placeLabel}.`}
      />

      <GameMap
        markers={markers}
        connectingLine={ownPin ? [ownPin, answer.pin] : null}
        fitPins={markers.map((marker) => marker.pin)}
        ariaLabel="Map showing the real location and each team's pin"
        className="h-[260px] shrink-0"
      />

      {ownResult && (
        <div className="flex flex-col">
          <div className="flex justify-between border-b border-line px-0.5 pb-2 text-xs font-medium text-muted-foreground">
            <span>Team {ownTeam?.name}</span>
            <span>Points</span>
          </div>
          {ownResult.satOut ? (
            <RevealScoreRow label="Sat out" detail="nobody on your team could guess" points={0} />
          ) : (
            <>
              <RevealScoreRow
                label="Year"
                detail={ownResult.guess?.year != null ? `guessed ${ownResult.guess.year}, ${formatYearsOff(ownResult.yearsOff ?? 0)}` : "no year"}
                points={ownResult.yearPoints}
              />
              <RevealScoreRow
                label="Place"
                detail={ownResult.distanceKm !== null ? `${formatDistanceKm(ownResult.distanceKm)} off` : "no pin"}
                points={ownResult.placePoints}
              />
            </>
          )}
          {ownResult.bonus > 0 && <RevealScoreRow label="Pick the winner" detail="your photo's sender picked right" points={PICK_WINNER_BONUS} />}
          <div className="flex items-center justify-between px-0.5 pt-3.5 text-[17px] font-semibold">
            <span>This round</span>
            <span className="tabular-nums">{formatPoints(ownResult.total)}</span>
          </div>
        </div>
      )}

      <p className="m-0 mt-auto text-center text-sm text-faint">Standings in a moment</p>
    </PhoneScreen>
  );
}
