import { ChevronLeft, ChevronRight } from "lucide-react";
import { YEAR_DEFAULT, YEAR_MAX, YEAR_MIN } from "@which-christmas/shared";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type YearPickerProps = {
  year: number | null;
  onYearChange: (year: number) => void;
  isCompact?: boolean;
  className?: string;
};

export function YearPicker({ year, onYearChange, isCompact = false, className }: YearPickerProps) {
  const shownYear = year ?? YEAR_DEFAULT;
  const changeBy = (yearDelta: number) =>
    onYearChange(Math.min(YEAR_MAX, Math.max(YEAR_MIN, shownYear + yearDelta)));

  return (
    <div className={cn("flex flex-col gap-1.5 px-5 pt-3.5 pb-6", className)}>
      <div className="flex items-center justify-between">
        <Button variant="outline" size="icon" aria-label="One year earlier" onClick={() => changeBy(-1)}>
          <ChevronLeft />
        </Button>
        <span className="flex items-baseline gap-2">
          <span
            className={cn(
              "font-semibold tracking-[-0.03em] tabular-nums",
              isCompact ? "text-[28px]" : "text-[40px]",
              year === null ? "text-field-line" : "text-ink",
            )}
          >
            {shownYear}
          </span>
          <span className="text-[15px] text-faint">{year === null ? "Slide to guess" : "Christmas"}</span>
        </span>
        <Button variant="outline" size="icon" aria-label="One year later" onClick={() => changeBy(1)}>
          <ChevronRight />
        </Button>
      </div>
      <label htmlFor="year-slider" className="sr-only">
        Year
      </label>
      <input
        id="year-slider"
        type="range"
        className="year-slider"
        min={YEAR_MIN}
        max={YEAR_MAX}
        step={1}
        value={shownYear}
        onChange={(event) => onYearChange(Number(event.target.value))}
      />
      {!isCompact && (
        <div className="flex justify-between text-xs text-faint tabular-nums">
          <span>{YEAR_MIN}</span>
          <span>{YEAR_MAX}</span>
        </div>
      )}
    </div>
  );
}

