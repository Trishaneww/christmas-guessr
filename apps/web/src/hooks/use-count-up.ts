"use client";

import { useEffect, useState } from "react";

export function useCountUp(from: number, to: number, durationMs: number, hasStarted: boolean) {
  const [value, setValue] = useState(from);

  useEffect(() => {
    if (!hasStarted) return;
    let frame = 0;
    const startedAt = performance.now();
    const tick = (now: number) => {
      const progress = durationMs > 0 ? Math.min(1, (now - startedAt) / durationMs) : 1;
      const easedProgress = 1 - (1 - progress) ** 3;
      setValue(Math.round(from + (to - from) * easedProgress));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [from, to, durationMs, hasStarted]);

  return hasStarted ? value : from;
}
