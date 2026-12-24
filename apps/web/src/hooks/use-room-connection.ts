"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import PartySocket from "partysocket";
import {
  CLOCK_SYNC_PING_COUNT,
  HEARTBEAT_INTERVAL_MS,
  ROOM_ID,
  ROOM_PARTY,
  serverMessageSchema,
  type ClientMessage,
  type ServerMessage,
} from "@which-christmas/shared";
import { ROOM_HOST } from "@/lib/room-url";
import { calculateMedian } from "@/lib/clock-sync";

const CLOCK_SYNC_PING_SPACING_MS = 200;

type RoomConnectionOptions = {
  buildHelloMessage: () => ClientMessage;
  onServerMessage: (message: ServerMessage) => void;
};

/**
 * Holds one auto-reconnecting socket to the game room. Every (re)connect says hello again, then
 * measures the server clock with five pings and keeps the median offset; a heartbeat ping every
 * five seconds keeps the player marked as connected.
 */
export function useRoomConnection({ buildHelloMessage, onServerMessage }: RoomConnectionOptions) {
  const socketRef = useRef<PartySocket | null>(null);
  const buildHelloMessageRef = useRef(buildHelloMessage);
  const onServerMessageRef = useRef(onServerMessage);
  const clockOffsetSamplesRef = useRef<number[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);

  useEffect(() => {
    buildHelloMessageRef.current = buildHelloMessage;
    onServerMessageRef.current = onServerMessage;
  });

  useEffect(() => {
    const socket = new PartySocket({ host: ROOM_HOST, party: ROOM_PARTY, room: ROOM_ID });
    socketRef.current = socket;
    const syncTimers: ReturnType<typeof setTimeout>[] = [];

    const sendMessage = (message: ClientMessage) => socket.send(JSON.stringify(message));

    const handleOpen = () => {
      setIsOpen(true);
      clockOffsetSamplesRef.current = [];
      sendMessage(buildHelloMessageRef.current());
      for (let pingIndex = 0; pingIndex < CLOCK_SYNC_PING_COUNT; pingIndex++) {
        syncTimers.push(
          setTimeout(
            () => sendMessage({ type: "ping", t: Date.now() }),
            pingIndex * CLOCK_SYNC_PING_SPACING_MS,
          ),
        );
      }
    };

    const handleMessage = (event: MessageEvent) => {
      const parsed = serverMessageSchema.safeParse(parseJson(event.data));
      if (!parsed.success) return;
      const message = parsed.data;

      if (message.type === "pong") {
        const receivedAt = Date.now();
        const roundTripMs = receivedAt - message.t;
        const samples = [...clockOffsetSamplesRef.current, message.serverNow + roundTripMs / 2 - receivedAt];
        clockOffsetSamplesRef.current = samples.slice(-CLOCK_SYNC_PING_COUNT);
        setClockOffsetMs(calculateMedian(clockOffsetSamplesRef.current));
        return;
      }
      onServerMessageRef.current(message);
    };

    const handleClose = () => setIsOpen(false);

    socket.addEventListener("open", handleOpen);
    socket.addEventListener("message", handleMessage);
    socket.addEventListener("close", handleClose);
    const heartbeat = setInterval(() => {
      if (socket.readyState === WebSocket.OPEN) sendMessage({ type: "ping", t: Date.now() });
    }, HEARTBEAT_INTERVAL_MS);

    return () => {
      clearInterval(heartbeat);
      syncTimers.forEach(clearTimeout);
      socket.removeEventListener("open", handleOpen);
      socket.removeEventListener("message", handleMessage);
      socket.removeEventListener("close", handleClose);
      socket.close();
      socketRef.current = null;
    };
  }, []);

  const send = useCallback((message: ClientMessage) => {
    socketRef.current?.send(JSON.stringify(message));
  }, []);

  return { isOpen, clockOffsetMs, send };
}

function parseJson(text: unknown): unknown {
  if (typeof text !== "string") return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
