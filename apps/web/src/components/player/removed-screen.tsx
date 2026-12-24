import { Headline } from "@/components/ui/headline";
import { PhoneScreen } from "@/components/ui/phone-screen";

export function RemovedScreen() {
  return (
    <PhoneScreen className="justify-center gap-4 px-[22px]">
      <Headline lead="You've been removed from the game." rest="Close this tab." />
      <p className="m-0 text-base leading-normal text-muted-foreground">If this is a mistake, ask the host to let you back in.</p>
    </PhoneScreen>
  );
}
