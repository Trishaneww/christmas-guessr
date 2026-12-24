import type { Presence } from "@which-christmas/shared";

const PRESENCE_COLORS: Record<Presence, string> = {
  connected: "bg-success",
  away: "bg-warning",
  notJoined: "bg-field-line",
};

export function PresenceDot({ presence }: { presence: Presence }) {
  return <span aria-hidden="true" className={`inline-block size-2 shrink-0 rounded-full ${PRESENCE_COLORS[presence]}`} />;
}
