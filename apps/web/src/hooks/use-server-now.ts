"use client";

import { useSyncExternalStore } from "react";

const TICK_MS = 250;

let currentLocalNow = 0;

function subscribeToClock(onTick: () => void) {
  currentLocalNow = Date.now();
  const timer = setInterval(() => {
    currentLocalNow = Date.now();
    onTick();
  }, TICK_MS);
  return () => clearInterval(timer);
}

function readLocalNow() {
  return currentLocalNow || Date.now();
}

function readPrerenderNow() {
  return 0;
}

/** Returns the estimated server time, ticking four times a second. */
export function useServerNow(clockOffsetMs: number) {
  return useSyncExternalStore(subscribeToClock, readLocalNow, readPrerenderNow) + clockOffsetMs;
}
