"use client";

import { useState } from "react";
import {
  HOUSEHOLD_IDS,
  PLAYER_BY_ID,
  TEAMS,
  TEAM_BY_ID,
  findPlayersOnTeam,
  type ClientMessage,
  type PlayerSnapshot,
} from "@which-christmas/shared";
import { BrandMark } from "@/components/ui/brand-mark";
import { Headline } from "@/components/ui/headline";
import { PhoneScreen } from "@/components/ui/phone-screen";
import { Button } from "@/components/ui/button";
import { TeamDot } from "@/components/ui/team-dot";
import { NamePickerButton } from "./name-picker-button";

type JoinScreenProps = {
  snapshot: PlayerSnapshot;
  send: (message: ClientMessage) => void;
};

export function JoinScreen({ snapshot, send }: JoinScreenProps) {
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const selectedPlayer = selectedPlayerId ? PLAYER_BY_ID.get(selectedPlayerId) : undefined;
  const selectedTeam = selectedPlayer ? TEAM_BY_ID.get(selectedPlayer.team) : undefined;
  const isSelectedTaken = !!selectedPlayerId && snapshot.presenceByPlayer[selectedPlayerId] !== "notJoined";
  const pendingPlayer = snapshot.pendingClaimPlayerId ? PLAYER_BY_ID.get(snapshot.pendingClaimPlayerId) : undefined;

  if (pendingPlayer) {
    return (
      <PhoneScreen className="justify-center gap-4 px-[22px]">
        <Headline lead={`Asking the host to let you in as ${pendingPlayer.firstName}.`} rest="Hang on a second." />
        <p className="m-0 text-base leading-normal text-muted-foreground">
          Someone else already joined with this name. Once the host approves, this phone takes over.
        </p>
      </PhoneScreen>
    );
  }

  const handleJoin = () => {
    if (!selectedPlayerId) return;
    send({ type: isSelectedTaken ? "claimRequest" : "claim", playerId: selectedPlayerId });
  };

  return (
    <PhoneScreen className="gap-[26px] px-[22px] pt-[18px] pb-7">
      <BrandMark />

      <div className="flex flex-col gap-3.5">
        <Headline lead="Merry Christmas." rest="Let's see who knows the family best." />
        <div className="flex flex-wrap gap-2">
          {[`${snapshot.roundCount} photos`, `${TEAMS.length} teams`, `${HOUSEHOLD_IDS.length} families`].map((chip) => (
            <span key={chip} className="flex h-8 items-center rounded-full border px-3 text-sm text-chip-text">
              {chip}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-5">
        <span className="text-sm font-medium">Tap your name</span>
        {TEAMS.map((team) => (
          <section key={team.id} aria-label={`Team ${team.name}`} className="flex flex-col gap-2">
            <h2 className="m-0 flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
              <TeamDot color={team.color} />
              Team {team.name}
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {findPlayersOnTeam(team.id).map((player) => (
                <NamePickerButton
                  key={player.id}
                  firstName={player.firstName}
                  isTaken={snapshot.presenceByPlayer[player.id] !== "notJoined"}
                  isSelected={selectedPlayerId === player.id}
                  onSelect={() => setSelectedPlayerId(player.id)}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="sticky bottom-0 -mx-[22px] mt-auto flex flex-col gap-3.5 bg-white px-[22px] pt-3 pb-1">
        {selectedTeam && (
          <div className="flex items-center justify-between rounded-lg bg-muted px-4 py-2.5">
            <span className="text-[15px] text-muted-foreground">
              You&apos;re on <span className="font-medium text-ink">Team {selectedTeam.name}</span>
            </span>
            <span className="text-sm text-muted-foreground">{findPlayersOnTeam(selectedTeam.id).length} players</span>
          </div>
        )}
        <Button className="w-full" onClick={handleJoin} disabled={!selectedPlayer}>
          {!selectedPlayer ? "Pick your name" : isSelectedTaken ? `This is me, ${selectedPlayer.firstName}` : "Join the game"}
        </Button>
        {isSelectedTaken && (
          <p className="m-0 text-center text-[13px] text-muted-foreground">
            {selectedPlayer?.firstName} already joined. The host will check it&apos;s really you.
          </p>
        )}
      </div>
    </PhoneScreen>
  );
}
