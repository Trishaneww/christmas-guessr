/**
 * Wraps a sender so it fires at most once per interval, always delivering the latest value at the
 * end of a burst, so the final slider position or pin is never dropped.
 */
export function createTrailingThrottle<Value>(send: (value: Value) => void, intervalMs: number) {
  let lastSentAt = 0;
  let pendingValue: { value: Value } | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const flush = () => {
    timer = null;
    if (!pendingValue) return;
    lastSentAt = Date.now();
    send(pendingValue.value);
    pendingValue = null;
  };

  return {
    call(value: Value) {
      pendingValue = { value };
      const waitMs = intervalMs - (Date.now() - lastSentAt);
      if (waitMs <= 0) flush();
      else timer ??= setTimeout(flush, waitMs);
    },
    cancel() {
      if (timer) clearTimeout(timer);
      timer = null;
      pendingValue = null;
    },
  };
}
