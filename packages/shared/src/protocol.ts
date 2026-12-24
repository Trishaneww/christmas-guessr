import { z } from "zod";
import { YEAR_MAX, YEAR_MIN, RESET_CONFIRMATION } from "./config/game";
import { PLAYER_BY_ID, TEAM_IDS } from "./config/roster";

export const teamIdSchema = z.enum(TEAM_IDS);
export const playerIdSchema = z.string().refine((playerId) => PLAYER_BY_ID.has(playerId), "Unknown player");
export const yearSchema = z.number().int().min(YEAR_MIN).max(YEAR_MAX);
export const pinSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export type Pin = z.infer<typeof pinSchema>;

const photoIdSchema = z.string().min(1).max(64);

// Player → server

const guessFieldsSchema = { year: yearSchema.optional(), pin: pinSchema.optional() };

export const playerMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("hello"), token: z.string().max(128).optional() }),
  z.object({ type: z.literal("claim"), playerId: playerIdSchema }),
  z.object({ type: z.literal("claimRequest"), playerId: playerIdSchema }),
  z.object({ type: z.literal("draft"), ...guessFieldsSchema }),
  z.object({ type: z.literal("suggest"), ...guessFieldsSchema }),
  z.object({ type: z.literal("lockIn"), year: yearSchema, pin: pinSchema }),
  z.object({ type: z.literal("pickWinner"), teamId: teamIdSchema }),
  z.object({ type: z.literal("ping"), t: z.number() }),
]);

export type PlayerMessage = z.infer<typeof playerMessageSchema>;

// Host → server

export const hostMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("hostHello"), hostToken: z.string().max(256) }),
  z.object({ type: z.literal("startGame") }),
  z.object({ type: z.literal("pause") }),
  z.object({ type: z.literal("resume") }),
  z.object({ type: z.literal("extendTime"), seconds: z.number().int().min(1).max(300) }),
  z.object({ type: z.literal("skipRound") }),
  z.object({ type: z.literal("nextRound") }),
  z.object({ type: z.literal("revealNow") }),
  z.object({ type: z.literal("kick"), playerId: playerIdSchema }),
  z.object({ type: z.literal("approveTakeover"), requestId: z.string().max(64) }),
  z.object({ type: z.literal("denyTakeover"), requestId: z.string().max(64) }),
  z.object({ type: z.literal("setGuesser"), teamId: teamIdSchema, playerId: playerIdSchema }),
  z.object({ type: z.literal("endGame") }),
  z.object({ type: z.literal("resetGame"), confirmation: z.literal(RESET_CONFIRMATION) }),
  z.object({
    type: z.literal("updatePhoto"),
    photoId: photoIdSchema,
    year: yearSchema.nullable().optional(),
    pin: pinSchema.nullable().optional(),
    placeLabel: z.string().trim().max(120).optional(),
    submitterPlayerId: playerIdSchema.nullable().optional(),
    isSentByHost: z.boolean().optional(),
  }),
  z.object({ type: z.literal("reorderPhotos"), photoIds: z.array(photoIdSchema).max(500) }),
  z.object({ type: z.literal("shufflePhotos") }),
]);

export type HostMessage = z.infer<typeof hostMessageSchema>;

export const clientMessageSchema = z.union([playerMessageSchema, hostMessageSchema]);

export type ClientMessage = z.infer<typeof clientMessageSchema>;

// Next.js upload route → room (signed HTTPS)

export const addPhotoRequestSchema = z.object({
  id: photoIdSchema,
  blobUrl: z.url(),
  year: yearSchema.nullable(),
  pin: pinSchema.nullable(),
});

export type AddPhotoRequest = z.infer<typeof addPhotoRequestSchema>;

// Server → clients

export const gamePhaseSchema = z.enum(["lobby", "round", "reveal", "standings", "waiting", "final"]);
export type GamePhase = z.infer<typeof gamePhaseSchema>;

export const presenceSchema = z.enum(["notJoined", "connected", "away"]);
export type Presence = z.infer<typeof presenceSchema>;

export const playerRoleSchema = z.enum(["guesser", "teammate", "insider"]);
export type PlayerRole = z.infer<typeof playerRoleSchema>;

export const guessSchema = z.object({ year: yearSchema.nullable(), pin: pinSchema.nullable() });
export type Guess = z.infer<typeof guessSchema>;

export const lockInSchema = z.object({ year: yearSchema, pin: pinSchema, lockedAt: z.number() });
export type LockIn = z.infer<typeof lockInSchema>;

export const answerSchema = z.object({
  year: yearSchema,
  pin: pinSchema,
  placeLabel: z.string(),
  submitterPlayerId: playerIdSchema.nullable(),
  isSentByHost: z.boolean(),
});
export type Answer = z.infer<typeof answerSchema>;

export const teamRoundResultSchema = z.object({
  teamId: teamIdSchema,
  guess: guessSchema.nullable(),
  yearsOff: z.number().nullable(),
  distanceKm: z.number().nullable(),
  yearPoints: z.number(),
  placePoints: z.number(),
  satOut: z.boolean(),
  bonus: z.number(),
  total: z.number(),
});
export type TeamRoundResult = z.infer<typeof teamRoundResultSchema>;

export const roundResultsSchema = z.object({
  teams: z.array(teamRoundResultSchema),
  winningTeamIds: z.array(teamIdSchema),
  skipped: z.boolean(),
});
export type RoundResults = z.infer<typeof roundResultsSchema>;

export const standingSchema = z.object({
  teamId: teamIdSchema,
  rank: z.number(),
  total: z.number(),
  lastRound: z.number(),
  bestRound: z.object({ roundNumber: z.number(), points: z.number() }).nullable(),
});
export type Standing = z.infer<typeof standingSchema>;

const suggestionSchema = z.object({
  playerId: z.string(),
  year: yearSchema.nullable(),
  pin: pinSchema.nullable(),
});
export type Suggestion = z.infer<typeof suggestionSchema>;

const timingFields = {
  serverNow: z.number(),
  phase: gamePhaseSchema,
  pausedAt: z.number().nullable(),
  roundNumber: z.number(),
  roundCount: z.number(),
};

export const playerSnapshotSchema = z.object({
  type: z.literal("playerSnapshot"),
  ...timingFields,
  you: z.object({ playerId: z.string(), teamId: teamIdSchema }).nullable(),
  pendingClaimPlayerId: z.string().nullable(),
  presenceByPlayer: z.record(z.string(), presenceSchema),
  round: z
    .object({
      photoUrl: z.string(),
      startsAt: z.number(),
      endsAt: z.number(),
      role: playerRoleSchema,
      teamGuesserId: z.string().nullable(),
      teamDraft: guessSchema.nullable(),
      teamLockIn: lockInSchema.nullable(),
      suggestions: z.array(suggestionSchema),
      lockedTeamIds: z.array(teamIdSchema),
      firstLockedTeamId: teamIdSchema.nullable(),
      winnerPick: teamIdSchema.nullable(),
    })
    .nullable(),
  reveal: z
    .object({ photoUrl: z.string(), answer: answerSchema, results: roundResultsSchema })
    .nullable(),
  standings: z.array(standingSchema),
  nextGuesserId: z.string().nullable(),
});
export type PlayerSnapshot = z.infer<typeof playerSnapshotSchema>;

export const hostPhotoSchema = z.object({
  id: z.string(),
  blobUrl: z.string(),
  year: yearSchema.nullable(),
  pin: pinSchema.nullable(),
  placeLabel: z.string(),
  submitterPlayerId: playerIdSchema.nullable(),
  isSentByHost: z.boolean(),
  order: z.number(),
  isComplete: z.boolean(),
});
export type HostPhoto = z.infer<typeof hostPhotoSchema>;

export const hostSnapshotSchema = z.object({
  type: z.literal("hostSnapshot"),
  ...timingFields,
  phaseEndsAt: z.number().nullable(),
  photos: z.array(hostPhotoSchema),
  photoOrder: z.array(z.string()),
  players: z.array(
    z.object({
      playerId: z.string(),
      presence: presenceSchema,
      lastSeenAt: z.number().nullable(),
      joinedAt: z.number().nullable(),
    }),
  ),
  takeoverRequests: z.array(
    z.object({ id: z.string(), playerId: z.string(), requestedAt: z.number() }),
  ),
  round: z
    .object({
      photoId: z.string(),
      startsAt: z.number(),
      endsAt: z.number(),
      guesserByTeam: z.partialRecord(teamIdSchema, z.string().nullable()),
      drafts: z.partialRecord(teamIdSchema, guessSchema),
      lockIns: z.partialRecord(teamIdSchema, lockInSchema),
      winnerPicks: z.record(z.string(), teamIdSchema),
      insiderIds: z.array(z.string()),
      results: roundResultsSchema.nullable(),
    })
    .nullable(),
  standings: z.array(standingSchema),
  nextGuesserByTeam: z.partialRecord(teamIdSchema, z.string().nullable()),
});
export type HostSnapshot = z.infer<typeof hostSnapshotSchema>;

export const errorCodeSchema = z.enum([
  "invalid_message",
  "rate_limited",
  "not_allowed",
  "name_taken",
  "name_free",
  "token_revoked",
  "too_early",
  "too_late",
  "already_locked",
  "wrong_phase",
  "not_found",
  "photos_incomplete",
]);
export type ErrorCode = z.infer<typeof errorCodeSchema>;

export const serverMessageSchema = z.discriminatedUnion("type", [
  playerSnapshotSchema,
  hostSnapshotSchema,
  z.object({ type: z.literal("session"), token: z.string(), playerId: z.string() }),
  z.object({ type: z.literal("deadline"), endsAt: z.number() }),
  z.object({ type: z.literal("kicked") }),
  z.object({ type: z.literal("pong"), t: z.number(), serverNow: z.number() }),
  z.object({ type: z.literal("error"), code: errorCodeSchema, message: z.string() }),
]);

export type ServerMessage = z.infer<typeof serverMessageSchema>;
