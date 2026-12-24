import { PLAYER_BY_ID, TEAM_BY_ID, type HostSnapshot, type Player, type Presence, type Team } from "@which-christmas/shared";
import { resolvePresence } from "./host-presence";

export type JoinedPlayer = { player: Player; team: Team; presence: Presence; joinedAt: number };

/** Lists the players who have joined, oldest first, so new arrivals appear at the end like a lobby wall. */
export function buildJoinedPlayers(snapshot: HostSnapshot, serverNow: number): JoinedPlayer[] {
  return snapshot.players
    .flatMap((hostPlayer) => {
      const player = PLAYER_BY_ID.get(hostPlayer.playerId);
      const team = player ? TEAM_BY_ID.get(player.team) : undefined;
      if (!player || !team || hostPlayer.presence === "notJoined") return [];
      return [{ player, team, presence: resolvePresence(hostPlayer, serverNow), joinedAt: hostPlayer.joinedAt ?? 0 }];
    })
    .toSorted((first, second) => first.joinedAt - second.joinedAt);
}
