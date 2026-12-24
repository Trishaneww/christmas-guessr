"use client";

import { useCallback, useState } from "react";
import type { ErrorCode, HostSnapshot, ServerMessage } from "@which-christmas/shared";
import { useRoomConnection } from "./use-room-connection";

type RoomError = { code: ErrorCode; message: string; receivedAt: number };

export function useHostGame(hostToken: string) {
  const [snapshot, setSnapshot] = useState<HostSnapshot | null>(null);
  const [lastError, setLastError] = useState<RoomError | null>(null);

  const handleServerMessage = useCallback((message: ServerMessage) => {
    if (message.type === "hostSnapshot") setSnapshot(message);
    if (message.type === "error") setLastError({ code: message.code, message: message.message, receivedAt: Date.now() });
  }, []);

  const connection = useRoomConnection({
    buildHelloMessage: () => ({ type: "hostHello", hostToken }),
    onServerMessage: handleServerMessage,
  });

  const clearError = useCallback(() => setLastError(null), []);

  return { ...connection, snapshot, lastError, clearError };
}
