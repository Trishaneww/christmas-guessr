import { TimerPill } from "@/components/ui/timer-pill";

type RoundHeaderProps = {
  roundNumber: number;
  roundCount: number;
  remainingMs: number | null;
};

export function RoundHeader({ roundNumber, roundCount, remainingMs }: RoundHeaderProps) {
  return (
    <div className="flex h-10 items-center justify-between">
      <span className="text-[17px] font-medium tracking-[-0.01em]">
        Round {roundNumber} <span className="font-medium text-faint">of {roundCount}</span>
      </span>
      {remainingMs !== null && <TimerPill remainingMs={remainingMs} />}
    </div>
  );
}
