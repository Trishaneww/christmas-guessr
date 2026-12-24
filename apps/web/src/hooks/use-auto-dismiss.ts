"use client";

import { useEffect } from "react";

export function useAutoDismiss(onDismiss: () => void, delayMs: number, dismissKey: unknown) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, delayMs);
    return () => clearTimeout(timer);
  }, [onDismiss, delayMs, dismissKey]);
}
