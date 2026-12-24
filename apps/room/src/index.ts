import { routePartykitRequest } from "partyserver";
import { ROOM_ID } from "@which-christmas/shared";

export { GameRoom } from "./game-room";

export default {
  async fetch(request, env) {
    const rejectUnknownRoom = (_request: Request, lobby: { name: string }) =>
      lobby.name === ROOM_ID ? undefined : new Response("Not found", { status: 404 });

    const response = await routePartykitRequest(request, env, {
      onBeforeConnect: rejectUnknownRoom,
      onBeforeRequest: rejectUnknownRoom,
    });
    return response ?? new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<Cloudflare.Env>;
