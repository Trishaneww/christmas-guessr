"use client";

import { useState } from "react";
import type { Pin } from "@which-christmas/shared";
import { GameMap } from "@/components/map/game-map";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatPinLabel } from "@/lib/formatters";

type PinPickerDialogProps = {
  initialPin: Pin | null;
  onSave: (pin: Pin) => void;
  onCancel: () => void;
};

export function PinPickerDialog({ initialPin, onSave, onCancel }: PinPickerDialogProps) {
  const [pin, setPin] = useState<Pin | null>(initialPin);

  return (
    <Dialog open onOpenChange={(isOpen) => !isOpen && onCancel()}>
      <DialogContent className="flex h-[min(720px,90dvh)] flex-col gap-4 sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Where was it taken?</DialogTitle>
          <DialogDescription>Zoom in and click the spot.</DialogDescription>
        </DialogHeader>
        <GameMap
          markers={pin ? [{ id: "answer", pin, type: "answer" }] : []}
          onPinDrop={setPin}
          fitPins={initialPin ? [initialPin] : undefined}
          ariaLabel="Map. Click to place the answer pin."
          className="min-h-0 flex-1"
        />
        <DialogFooter className="items-center sm:justify-between">
          <span className="text-sm text-muted-foreground tabular-nums">{pin ? formatPinLabel(pin) : "No pin yet"}</span>
          <span className="flex gap-2">
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button disabled={!pin} onClick={() => pin && onSave(pin)}>
              Save location
            </Button>
          </span>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
