import "server-only";
import { buildAdminSignaturePayload, signAdminRequest } from "@which-christmas/shared";
import { buildRoomHttpUrl } from "./room-url";
import { readServerEnv } from "./server-env";

export class RoomAdminError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Sends a signed request to the game room's admin endpoint. Players never reach this endpoint. */
export async function sendRoomAdminRequest<ResponseBody>(
  method: "POST" | "DELETE",
  adminPath: string,
  requestBody?: unknown,
) {
  const body = requestBody === undefined ? "" : JSON.stringify(requestBody);
  const signature = await signAdminRequest(
    readServerEnv("ROOM_ADMIN_SECRET"),
    buildAdminSignaturePayload(method, adminPath, body),
    Date.now(),
  );

  const response = await fetch(buildRoomHttpUrl(adminPath), {
    method,
    body: body || undefined,
    headers: { "content-type": "application/json", "x-admin-signature": signature },
    cache: "no-store",
  });
  if (!response.ok) {
    const errorBody = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new RoomAdminError(response.status, errorBody?.message ?? `The game room answered ${response.status}.`);
  }
  return (await response.json()) as ResponseBody;
}
