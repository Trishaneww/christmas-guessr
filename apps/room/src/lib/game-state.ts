import {
  TEAMS,
  findPlayersOnTeam,
  type GamePhase,
  type Guess,
  type LockIn,
  type Pin,
  type RoundResults,
  type TeamId,
} from "@which-christmas/shared";

export type TeamRecord<Value> = Partial<Record<TeamId, Value>>;

export type StoredPhoto = {
  id: string;
  blobUrl: string;
  year: number | null;
  pin: Pin | null;
  placeLabel: string;
  submitterPlayerId: string | null;
  /** The host sent it in, so nobody sits out its round. */
  isSentByHost: boolean;
  order: number;
};

export type Session = {
  token: string;
  playerId: string;
  connectedAt: number;
};

export type Round = {
  photoId: string;
  createdAt: number;
  startsAt: number;
  endsAt: number;
  guesserByTeam: TeamRecord<string | null>;
  guesserOfflineSinceByTeam: TeamRecord<number>;
  drafts: TeamRecord<Guess>;
  lockIns: TeamRecord<LockIn>;
  winnerPicks: Record<string, TeamId>;
  firstLockedTeamId: TeamId | null;
  results: RoundResults | null;
};

export type TakeoverRequest = {
  id: string;
  playerId: string;
  connectionId: string;
  requestedAt: number;
};

export type GameState = {
  phase: GamePhase;
  photos: StoredPhoto[];
  photoOrder: string[];
  roundIndex: number;
  rounds: Round[];
  pausedAt: number | null;
  phaseEndsAt: number | null;
  sessionsByToken: Record<string, Session>;
  revokedTokens: string[];
  rotationByTeam: Record<TeamId, string[]>;
  takeoverRequests: TakeoverRequest[];
};

export function createInitialGameState(): GameState {
  return {
    phase: "lobby",
    photos: [],
    photoOrder: [],
    roundIndex: -1,
    rounds: [],
    pausedAt: null,
    phaseEndsAt: null,
    sessionsByToken: {},
    revokedTokens: [],
    rotationByTeam: buildInitialRotation(),
    takeoverRequests: [],
  };
}

/**
 * Brings a saved game up to date with the current code and roster, so a room saved by an older version
 * still loads. A team whose saved rotation no longer matches its roster gets a fresh rotation.
 */
export function normalizeStoredGameState(state: GameState): GameState {
  for (const photo of state.photos) photo.isSentByHost ??= false;
  const rosterRotation = buildInitialRotation();
  for (const team of TEAMS) {
    if (!hasSameMembers(state.rotationByTeam[team.id] ?? [], rosterRotation[team.id])) {
      state.rotationByTeam[team.id] = rosterRotation[team.id];
    }
  }
  return state;
}

function hasSameMembers(savedRotation: string[], rosterRotation: string[]) {
  const rosterMembers = new Set(rosterRotation);
  return savedRotation.length === rosterMembers.size && savedRotation.every((playerId) => rosterMembers.has(playerId));
}

export function buildInitialRotation() {
  return Object.fromEntries(
    TEAMS.map((team) => [team.id, findPlayersOnTeam(team.id).map((player) => player.id)]),
  ) as Record<TeamId, string[]>;
}

export function findCurrentRound(state: GameState) {
  return state.rounds[state.roundIndex] ?? null;
}

export function findPhoto(state: GameState, photoId: string) {
  return state.photos.find((photo) => photo.id === photoId) ?? null;
}

export function findSessionByPlayer(state: GameState, playerId: string) {
  return Object.values(state.sessionsByToken).find((session) => session.playerId === playerId) ?? null;
}

export function isPhotoComplete(photo: StoredPhoto) {
  return (
    photo.year !== null &&
    photo.pin !== null &&
    photo.placeLabel.trim().length > 0 &&
    (photo.submitterPlayerId !== null || photo.isSentByHost)
  );
}
