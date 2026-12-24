import type { PlayerSnapshot } from "@which-christmas/shared";
import { PhoneScreen } from "@/components/ui/phone-screen";

export function GetReadyScreen({ snapshot }: { snapshot: PlayerSnapshot }) {
  return (
    <PhoneScreen className="items-center justify-center gap-2 px-[22px] text-center">
      <span className="text-[15px] font-medium text-faint">Get ready</span>
      <h1 className="m-0 text-[56px] font-semibold leading-none tracking-[-0.04em]">Round {snapshot.roundNumber}</h1>
      <span className="text-[15px] text-muted-foreground">of {snapshot.roundCount}</span>
      {snapshot.round && (
        // Preloads the photo during the countdown so it's ready when the round starts.
        <img src={snapshot.round.photoUrl} alt="" className="hidden" />
      )}
    </PhoneScreen>
  );
}
