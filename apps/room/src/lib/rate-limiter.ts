export class RateLimiter {
  private readonly timestampsByKey = new Map<string, number[]>();

  /** Records an attempt and says whether it fits within `limit` attempts per `windowMs`. */
  tryConsume(key: string, limit: number, windowMs: number, now: number) {
    const recent = (this.timestampsByKey.get(key) ?? []).filter(
      (timestamp) => now - timestamp < windowMs,
    );
    if (recent.length >= limit) {
      this.timestampsByKey.set(key, recent);
      return false;
    }
    recent.push(now);
    this.timestampsByKey.set(key, recent);
    return true;
  }

  forgetPrefix(prefix: string) {
    for (const key of this.timestampsByKey.keys()) {
      if (key.startsWith(prefix)) this.timestampsByKey.delete(key);
    }
  }
}
