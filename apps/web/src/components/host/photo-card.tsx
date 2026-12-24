"use client";

import { useState } from "react";
import {
  HOUSEHOLD_IDS,
  HOUSEHOLD_NAMES,
  PLAYERS,
  YEAR_MAX,
  YEAR_MIN,
  type ClientMessage,
  type HostPhoto,
} from "@which-christmas/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { HOST_SENDER_OPTION } from "@/constants/photos";
import { usePhotoDeletion } from "@/hooks/use-photo-deletion";
import { formatPinLabel } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { ConfirmActionDialog } from "./confirm-action-dialog";
import { PinPickerDialog } from "./pin-picker-dialog";

type PhotoCardProps = {
  photo: HostPhoto;
  position: number;
  send: (message: ClientMessage) => void;
  isDragging: boolean;
  canReorder: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onDrop: () => void;
};

export function PhotoCard({ photo, position, send, isDragging, canReorder, onDragStart, onDragEnd, onDrop }: PhotoCardProps) {
  const [isPickingPin, setIsPickingPin] = useState(false);
  const { deletePhoto, isDeleting, deleteError } = usePhotoDeletion(photo.id);
  const updatePhoto = (changes: Omit<Extract<ClientMessage, { type: "updatePhoto" }>, "type" | "photoId">) =>
    send({ type: "updatePhoto", photoId: photo.id, ...changes });

  return (
    <article
      aria-label={`Photo ${position}`}
      draggable={canReorder}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={(event) => canReorder && event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        onDrop();
      }}
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border bg-white shadow-xs",
        isDragging && "opacity-50",
        !photo.isComplete && "border-christmas/60",
      )}
    >
      <div className="relative aspect-[4/3] bg-photo-slot">
        <img src={photo.blobUrl} alt={`Photo ${position}`} className="size-full object-cover" draggable={false} />
        <span className="absolute top-2 left-2 rounded-md bg-white/90 px-2 py-0.5 text-xs font-medium tabular-nums">{position}</span>
        {!photo.isComplete && (
          <span className="absolute top-2 right-2 rounded-md bg-christmas px-2 py-0.5 text-xs font-medium text-white">Needs answer</span>
        )}
      </div>

      <div className="flex flex-col gap-3 p-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`year-${photo.id}`} className="text-xs text-muted-foreground">Year</Label>
          <Input
            id={`year-${photo.id}`}
            key={`year-${photo.year}`}
            type="number"
            min={YEAR_MIN}
            max={YEAR_MAX}
            defaultValue={photo.year ?? ""}
            onBlur={(event) => {
              const year = event.target.value ? Number(event.target.value) : null;
              if (year === photo.year) return;
              if (year === null || (Number.isInteger(year) && year >= YEAR_MIN && year <= YEAR_MAX)) updatePhoto({ year });
            }}
            className="tabular-nums"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`place-${photo.id}`} className="text-xs text-muted-foreground">Place label</Label>
          <Input
            id={`place-${photo.id}`}
            key={`place-${photo.placeLabel}`}
            placeholder="Orlando, Florida"
            defaultValue={photo.placeLabel}
            maxLength={120}
            onBlur={(event) => event.target.value !== photo.placeLabel && updatePhoto({ placeLabel: event.target.value })}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`submitter-${photo.id}`} className="text-xs text-muted-foreground">Sent in by</Label>
          <Select
            value={photo.isSentByHost ? HOST_SENDER_OPTION : (photo.submitterPlayerId ?? undefined)}
            onValueChange={(sender) =>
              updatePhoto(sender === HOST_SENDER_OPTION ? { isSentByHost: true } : { submitterPlayerId: sender })
            }
          >
            <SelectTrigger id={`submitter-${photo.id}`} className="w-full">
              <SelectValue placeholder="Choose who sent it" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={HOST_SENDER_OPTION}>The host (everyone plays)</SelectItem>
              {HOUSEHOLD_IDS.map((householdId) => (
                <SelectGroup key={householdId}>
                  <SelectLabel>{HOUSEHOLD_NAMES[householdId]}</SelectLabel>
                  {PLAYERS.filter((player) => player.household === householdId).map((player) => (
                    <SelectItem key={player.id} value={player.id}>
                      {player.firstName}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-sm text-muted-foreground tabular-nums">{photo.pin ? formatPinLabel(photo.pin) : "No location yet"}</span>
          <Button variant="outline" size="sm" onClick={() => setIsPickingPin(true)}>
            {photo.pin ? "Move pin" : "Set location"}
          </Button>
        </div>

        <div className="flex items-center justify-between border-t pt-2">
          <span className="text-xs text-christmas-dark">{deleteError}</span>
          <ConfirmActionDialog
            title="Delete this photo?"
            description="It's removed from the game and can't be brought back."
            confirmLabel="Delete"
            onConfirm={deletePhoto}
            trigger={
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-christmas-dark" disabled={isDeleting}>
                {isDeleting ? "Deleting…" : "Delete"}
              </Button>
            }
          />
        </div>
      </div>

      {isPickingPin && (
        <PinPickerDialog
          initialPin={photo.pin}
          onSave={(pin) => {
            updatePhoto({ pin });
            setIsPickingPin(false);
          }}
          onCancel={() => setIsPickingPin(false)}
        />
      )}
    </article>
  );
}
