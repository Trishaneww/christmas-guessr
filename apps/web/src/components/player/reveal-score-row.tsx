import { formatPoints } from "@/lib/formatters";

type RevealScoreRowProps = { label: string; detail: string; points: number };

export function RevealScoreRow({ label, detail, points }: RevealScoreRowProps) {
  return (
    <div className="flex items-center justify-between border-b border-line px-0.5 py-3 text-[15px]">
      <span>
        {label} <span className="text-muted-foreground">· {detail}</span>
      </span>
      <span className="font-medium tabular-nums">{formatPoints(points)}</span>
    </div>
  );
}
