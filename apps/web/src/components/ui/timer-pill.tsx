import { formatCountdown } from "@/lib/formatters";

const URGENT_BELOW_MS = 10_000;

export function TimerPill({ remainingMs }: { remainingMs: number }) {
  const isUrgent = remainingMs < URGENT_BELOW_MS;
  return (
    <span
      role="timer"
      aria-live="off"
      className={`flex h-8 items-center gap-1.5 rounded-full border px-[11px] text-sm font-medium tabular-nums ${
        isUrgent ? "border-christmas bg-christmas text-white" : "border-line text-ink"
      }`}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={isUrgent ? "#fff" : "#C8322F"} strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l2 2M9 2h6" />
      </svg>
      {formatCountdown(remainingMs)}
    </span>
  );
}
