"use client";

import { useEffect, useState } from "react";

const HOLD_BEFORE_MOVING_MS = 800;
const MOVE_DURATION_MS = 1_000;

export type StandingsRevealStage = "before" | "moving" | "after";

/** Holds the standings as they were before the round for a moment, then plays the move to the new order. */
export function useStandingsReveal() {
  const [stage, setStage] = useState<StandingsRevealStage>("before");
  const [prefersReducedMotion] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    if (prefersReducedMotion) return;
    const moveTimer = setTimeout(() => setStage("moving"), HOLD_BEFORE_MOVING_MS);
    const settleTimer = setTimeout(() => setStage("after"), HOLD_BEFORE_MOVING_MS + MOVE_DURATION_MS);
    return () => {
      clearTimeout(moveTimer);
      clearTimeout(settleTimer);
    };
  }, [prefersReducedMotion]);

  return {
    stage: prefersReducedMotion ? "after" : stage,
    moveDurationMs: prefersReducedMotion ? 0 : MOVE_DURATION_MS,
  };
}
