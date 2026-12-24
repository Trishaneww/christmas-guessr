"use client";

import { useCallback, useState } from "react";
import type { ErrorCode, PlayerSnapshot, ServerMessage } from "@which-christmas/shared";
import { readSessionToken, saveSessionToken } from "@/lib/session-token";
import { useRoomConnection } from "./use-room-connection";

type RoomError = { code: ErrorCode; message: string };

export function usePlayerGame() {
  const [snapshot, setSnapshot] = useState<PlayerSnapshot | null>(null);
  const [isKicked, setIsKicked] = useState(false);
  const [lastError, setLastError] = useState<RoomError | null>(null);

  const handleServerMessage = useCallback((message: ServerMessage) => {
    switch (message.type) {
      case "playerSnapshot":
        setSnapshot(message);
        return;
      case "session":
        saveSessionToken(message.token);
        return;
      case "kicked":
        setIsKicked(true);
        return;
      case "deadline":
        setSnapshot((previous) =>
          previous?.round ? { ...previous, round: { ...previous.round, endsAt: message.endsAt } } : previous,
        );
        return;
      case "error":
        setLastError({ code: message.code, message: message.message });
        return;
    }
  }, []);

  const connection = useRoomConnection({
    buildHelloMessage: () => ({ type: "hello", token: readSessionToken() ?? undefined }),
    onServerMessage: handleServerMessage,
  });

  const clearError = useCallback(() => setLastError(null), []);

  return { ...connection, snapshot, isKicked, lastError, clearError };
}
