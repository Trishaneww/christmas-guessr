"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { YEAR_DEFAULT, type ClientMessage, type Guess, type Pin, type PlayerRole } from "@which-christmas/shared";
import { createTrailingThrottle } from "@/lib/throttle";

const GUESSER_SEND_INTERVAL_MS = 200;
const TEAMMATE_SEND_INTERVAL_MS = 500;

type GuessFields = { year?: number; pin?: Pin };

type GuessInputOptions = {
  role: PlayerRole;
  teamDraft: Guess | null;
  send: (message: ClientMessage) => void;
};

/**
 * Holds this phone's year and pin for the round. The guesser's changes go out as the team draft,
 * everyone else's as suggestions, throttled to stay inside the room's rate limits. A year only
 * counts once it has been moved, so an untouched slider never scores.
 */
export function useGuessInput({ role, teamDraft, send }: GuessInputOptions) {
  const isGuesser = role === "guesser";
  const [year, setYear] = useState<number | null>(isGuesser ? (teamDraft?.year ?? null) : null);
  const [pin, setPin] = useState<Pin | null>(isGuesser ? (teamDraft?.pin ?? null) : null);
  const throttleRef = useRef<ReturnType<typeof createTrailingThrottle<GuessFields>> | null>(null);

  useEffect(() => {
    const throttle = createTrailingThrottle<GuessFields>(
      (fields) => send({ type: isGuesser ? "draft" : "suggest", ...fields }),
      isGuesser ? GUESSER_SEND_INTERVAL_MS : TEAMMATE_SEND_INTERVAL_MS,
    );
    throttleRef.current = throttle;
    return () => throttle.cancel();
  }, [isGuesser, send]);

  const updateYear = useCallback(
    (nextYear: number) => {
      setYear(nextYear);
      throttleRef.current?.call({ year: nextYear, pin: pin ?? undefined });
    },
    [pin],
  );

  const dropPin = useCallback(
    (nextPin: Pin) => {
      setPin(nextPin);
      throttleRef.current?.call({ year: year ?? undefined, pin: nextPin });
    },
    [year],
  );

  const lockIn = useCallback(() => {
    if (!isGuesser || !pin) return;
    throttleRef.current?.cancel();
    send({ type: "lockIn", year: year ?? YEAR_DEFAULT, pin });
  }, [isGuesser, pin, send, year]);

  return { year, pin, updateYear, dropPin, lockIn, isGuesser };
}
