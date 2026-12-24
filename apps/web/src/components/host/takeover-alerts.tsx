import { PLAYER_BY_ID, type ClientMessage, type HostSnapshot } from "@which-christmas/shared";
import { Button } from "@/components/ui/button";

type TakeoverAlertsProps = { snapshot: HostSnapshot; send: (message: ClientMessage) => void };

export function TakeoverAlerts({ snapshot, send }: TakeoverAlertsProps) {
  if (!snapshot.takeoverRequests.length) return null;

  return (
    <section aria-label="Name takeover requests" className="flex flex-col gap-2">
      {snapshot.takeoverRequests.map((request) => {
        const firstName = PLAYER_BY_ID.get(request.playerId)?.firstName ?? request.playerId;
        return (
          <div
            key={request.id}
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-christmas/40 bg-christmas-tint px-4 py-3 shadow-xs"
          >
            <span className="text-[15px]">
              Another phone says it&apos;s <span className="font-medium">{firstName}</span>. Approving signs out the phone that has the name now.
            </span>
            <span className="flex gap-2">
              <Button variant="outline" onClick={() => send({ type: "denyTakeover", requestId: request.id })}>
                Deny
              </Button>
              <Button onClick={() => send({ type: "approveTakeover", requestId: request.id })}>Approve</Button>
            </span>
          </div>
        );
      })}
    </section>
  );
}
