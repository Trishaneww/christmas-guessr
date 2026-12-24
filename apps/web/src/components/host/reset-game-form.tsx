"use client";

import { useState } from "react";
import { RESET_CONFIRMATION, type ClientMessage } from "@which-christmas/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ResetGameForm({ send }: { send: (message: ClientMessage) => void }) {
  const [confirmation, setConfirmation] = useState("");

  return (
    <form
      aria-labelledby="reset-game-title"
      onSubmit={(event) => {
        event.preventDefault();
        if (confirmation !== RESET_CONFIRMATION) return;
        send({ type: "resetGame", confirmation: RESET_CONFIRMATION });
        setConfirmation("");
      }}
      className="flex flex-col gap-3 border-t pt-6"
    >
      <div className="flex flex-col gap-1">
        <h2 id="reset-game-title" className="m-0 text-base font-medium">Reset the game</h2>
        <p className="m-0 text-sm text-muted-foreground">
          Clears every score and round and goes back to the lobby. Photos and joined players stay.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="reset-confirmation" className="text-sm text-muted-foreground">
          Type {RESET_CONFIRMATION} to confirm
        </Label>
        <div className="flex gap-2">
          <Input
            id="reset-confirmation"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            autoComplete="off"
            className="w-40"
          />
          <Button type="submit" variant="outline" className="text-christmas-dark" disabled={confirmation !== RESET_CONFIRMATION}>
            Reset game
          </Button>
        </div>
      </div>
    </form>
  );
}
