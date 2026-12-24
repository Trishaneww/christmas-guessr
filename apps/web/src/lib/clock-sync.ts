export function calculateMedian(values: number[]) {
  if (!values.length) return 0;
  const sorted = values.toSorted((first, second) => first - second);
  const middleIndex = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middleIndex]! : (sorted[middleIndex - 1]! + sorted[middleIndex]!) / 2;
}

/**
 * Works out how long is left on a server deadline. While the game is paused the clock stands still
 * at the moment of the pause.
 */
export function calculateRemainingMs(endsAt: number, serverNow: number, pausedAt: number | null) {
  return Math.max(0, endsAt - (pausedAt ?? serverNow));
}
