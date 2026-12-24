import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type NamePickerButtonProps = {
  firstName: string;
  isTaken: boolean;
  isSelected: boolean;
  onSelect: () => void;
};

export function NamePickerButton({ firstName, isTaken, isSelected, onSelect }: NamePickerButtonProps) {
  return (
    <Button
      variant="outline"
      aria-pressed={isSelected}
      onClick={onSelect}
      className={cn(
        "justify-between px-3 text-[15px]",
        isSelected && "border-christmas bg-christmas-tint text-christmas-dark hover:bg-christmas-tint hover:text-christmas-dark",
        isTaken && !isSelected && "bg-muted text-faint",
      )}
    >
      <span className="truncate">{firstName}</span>
      {isSelected ? <Check className="text-christmas" /> : isTaken && <span className="text-xs">Joined</span>}
    </Button>
  );
}
