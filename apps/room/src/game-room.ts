import { Server, type Connection, type WSMessage } from "partyserver";
import {
  AWAY_AFTER_MS,
  CLAIMS_PER_MINUTE,
  DRAFTS_PER_SECOND,
  GUESSER_HANDOFF_AFTER_MS,
  MAX_MESSAGE_BYTES,
  PLAYER_BY_ID,
  PLAYERS,
  SUGGESTIONS_PER_SECOND,
  addPhotoRequestSchema,
  buildAdminSignaturePayload,
  clientMessageSchema,
  hostMessageSchema,
  verifyAdminSignature,
  verifyHostToken,
  type ClientMessage,
  type ErrorCode,
  type HostMessage,
  type Pin,
  type PlayerMessage,
  type Presence,
  type ServerMessage,
  type Suggestion,
  type TeamId,
} from "@which-christmas/shared";
import {
  createInitialGameState,
  normalizeStoredGameState,
  findCurrentRound,
  findSessionByPlayer,
  type GameState,
} from "./lib/game-state";
import {
  GameError,
  advanceTimers,
  closeRound,
  endGame,
  extendTime,
  findNextWakeAt,
  findPlayerRole,
  goToNextRound,
  lockInGuess,
  markGuesserOffline,
  markGuesserOnline,
  pauseGame,
  pickWinner,
  resetGame,
  resumeGame,
  saveDraft,
  setGuesser,
  skipRound,
  startGame,
  type PresenceLookup,
} from "./lib/game-engine";
import { addPhoto, deletePhoto, reorderPhotos, shufflePhotos, updatePhoto } from "./lib/photos";
import { RateLimiter } from "./lib/rate-limiter";
import {
  claimPlayer,
  findActiveSession,
  isTokenRevoked,
  removeTakeoverRequest,
  removeTakeoverRequestsFromConnection,
  requestTakeover,
  revokePlayer,
} from "./lib/sessions";
import { buildHostSnapshot, buildPlayerSnapshot, type SnapshotContext } from "./lib/snapshots";

const GAME_STATE_KEY = "game";
const HOST_REFRESH_DELAY_MS = 1_000;

type ConnectionState =
  | { role: "unidentified" }
  | { role: "host" }
  | { role: "kicked" }
  | {
      role: "player";
      playerId: string | null;
      pendingClaimPlayerId: string | null;
    };

type RoomConnection = Connection<ConnectionState>;

type CommitOptions = { broadcastDeadline?: boolean; onlyTeamId?: TeamId };

export class GameRoom extends Server<Cloudflare.Env> {
  private game: GameState = createInitialGameState();
  private readonly rateLimiter = new RateLimiter();
  private readonly lastSeenAtByPlayer = new Map<string, number>();
  private readonly suggestionsByPlayer = new Map<string, Suggestion>();
  private suggestionsRoundIndex = -1;
  private hostRefreshTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly presence: PresenceLookup = {
    isConnected: (playerId) => this.buildPresenceByPlayer()[playerId] === "connected",
  };

  async onStart() {
    const storedGame = await this.ctx.storage.get<GameState>(GAME_STATE_KEY);
    this.game = storedGame ? normalizeStoredGameState(storedGame) : createInitialGameState();
    await this.scheduleNextWake();
  }

  onConnect(connection: RoomConnection) {
    connection.setState({ role: "unidentified" });
  }

  async onMessage(connection: RoomConnection, message: WSMessage) {
    if (typeof message !== "string" || message.length > MAX_MESSAGE_BYTES) return;

    const parsed = clientMessageSchema.safeParse(parseJson(message));
    if (!parsed.success) {
      this.sendError(connection, "invalid_message", "That message wasn't understood.");
      return;
    }

    try {
      await this.handleMessage(connection, parsed.data);
    } catch (error) {
      if (!(error instanceof GameError)) throw error;
      this.sendError(connection, error.code, error.message);
    }
  }

  async onClose(connection: RoomConnection) {
    this.rateLimiter.forgetPrefix(`${connection.id}:`);
    const hasRemovedRequests = removeTakeoverRequestsFromConnection(this.game, connection.id);
    const playerId = connection.state?.role === "player" ? connection.state.playerId : null;
    const isGuesserNowOffline =
      !!playerId &&
      !this.findPlayerConnections(playerId).some((other) => other.id !== connection.id) &&
      markGuesserOffline(this.game, playerId, Date.now());

    if (hasRemovedRequests || isGuesserNowOffline) await this.commit();
    else this.scheduleHostRefresh();
  }

  async onAlarm() {
    const hasChanged = advanceTimers(this.game, Date.now(), this.presence);
    if (hasChanged) await this.commit();
    else await this.scheduleNextWake();
  }

  async onRequest(request: Request) {
    const adminPath = new URL(request.url).pathname.match(/\/admin\/.+$/)?.[0];
    if (!adminPath) return new Response("Not found", { status: 404 });

    const body = await request.text();
    const isSigned = await verifyAdminSignature(
      this.env.ROOM_ADMIN_SECRET,
      request.headers.get("x-admin-signature") ?? "",
      buildAdminSignaturePayload(request.method, adminPath, body),
      Date.now(),
    );
    if (!isSigned) return new Response("Unauthorized", { status: 401 });

    try {
      return await this.handleAdminRequest(request.method, adminPath, body);
    } catch (error) {
      if (!(error instanceof GameError)) throw error;
      return Response.json({ code: error.code, message: error.message }, { status: 409 });
    }
  }

  private async handleAdminRequest(method: string, adminPath: string, body: string) {
    if (method === "POST" && adminPath === "/admin/photos") {
      const photoRequest = addPhotoRequestSchema.safeParse(parseJson(body));
      if (!photoRequest.success) return new Response("Invalid photo", { status: 400 });
      addPhoto(this.game, photoRequest.data);
      await this.commit();
      return Response.json({ ok: true });
    }

    if (method === "POST" && adminPath === "/admin/restart") {
      // Simulates a crash for rehearsals: every socket drops and the state reloads from storage.
      setTimeout(() => this.ctx.abort("Restarted by the host"), 50);
      return Response.json({ ok: true });
    }

    const deletedPhotoId = adminPath.match(/^\/admin\/photos\/([^/]+)$/)?.[1];
    if (method === "DELETE" && deletedPhotoId) {
      const photo = deletePhoto(this.game, decodeURIComponent(deletedPhotoId));
      await this.commit();
      return Response.json({ blobUrl: photo.blobUrl });
    }

    return new Response("Not found", { status: 404 });
  }

  private async handleMessage(connection: RoomConnection, message: ClientMessage) {
    if (message.type === "hostHello") {
      await this.identifyHost(connection, message.hostToken);
      return;
    }
    if (isHostMessage(message)) {
      if (connection.state?.role !== "host") {
        throw new GameError("not_allowed", "Only the host can do that.");
      }
      await this.handleHostMessage(message);
      return;
    }
    await this.handlePlayerMessage(connection, message);
  }

  private async identifyHost(connection: RoomConnection, hostToken: string) {
    const isValid = await verifyHostToken(this.env.ROOM_ADMIN_SECRET, hostToken, Date.now());
    if (!isValid) throw new GameError("not_allowed", "Your host session expired. Sign in again.");
    connection.setState({ role: "host" });
    this.send(connection, buildHostSnapshot(this.game, this.buildSnapshotContext()));
  }

  private async handlePlayerMessage(connection: RoomConnection, message: PlayerMessage) {
    const now = Date.now();
    const connectionState = connection.state;
    if (connectionState?.role === "kicked") {
      this.send(connection, { type: "kicked" });
      return;
    }

    if (message.type === "ping") {
      this.send(connection, { type: "pong", t: message.t, serverNow: now });
      if (connectionState?.role === "player" && connectionState.playerId) {
        this.lastSeenAtByPlayer.set(connectionState.playerId, now);
        this.scheduleHostRefresh();
      }
      return;
    }

    if (message.type === "hello") {
      await this.greetPlayer(connection, message.token, now);
      return;
    }

    if (connectionState?.role !== "player") {
      throw new GameError("not_allowed", "Say hello first.");
    }

    if (message.type === "claim" || message.type === "claimRequest") {
      if (!this.rateLimiter.tryConsume(`${connection.id}:claim`, CLAIMS_PER_MINUTE, 60_000, now)) {
        throw new GameError("rate_limited", "Too many tries. Wait a minute.");
      }
      if (connectionState.playerId) throw new GameError("not_allowed", "You've already joined.");
      if (message.type === "claim") await this.claimForConnection(connection, message.playerId, now);
      else {
        requestTakeover(this.game, message.playerId, connection.id, now);
        connection.setState({ ...connectionState, pendingClaimPlayerId: message.playerId });
        await this.commit();
      }
      return;
    }

    const playerId = connectionState.playerId;
    if (!playerId) throw new GameError("not_allowed", "Pick your name first.");
    const teamId = PLAYER_BY_ID.get(playerId)?.team;

    switch (message.type) {
      case "draft": {
        if (!this.rateLimiter.tryConsume(`${connection.id}:draft`, DRAFTS_PER_SECOND, 1_000, now)) return;
        saveDraft(this.game, playerId, { year: message.year, pin: message.pin });
        await this.commit({ onlyTeamId: teamId });
        return;
      }
      case "suggest": {
        if (!this.rateLimiter.tryConsume(`${connection.id}:suggest`, SUGGESTIONS_PER_SECOND, 1_000, now)) {
          return;
        }
        this.saveSuggestion(playerId, { year: message.year, pin: message.pin });
        this.sendSnapshots({ onlyTeamId: teamId });
        return;
      }
      case "lockIn": {
        const { hasDeadlineChanged } = lockInGuess(this.game, playerId, message, now);
        await this.commit({ broadcastDeadline: hasDeadlineChanged });
        return;
      }
      case "pickWinner": {
        pickWinner(this.game, playerId, message.teamId);
        await this.commit({ onlyTeamId: teamId });
        return;
      }
    }
  }

  private async greetPlayer(connection: RoomConnection, token: string | undefined, now: number) {
    if (token && isTokenRevoked(this.game, token)) {
      connection.setState({ role: "kicked" });
      this.send(connection, { type: "kicked" });
      return;
    }

    const session = token ? findActiveSession(this.game, token) : null;
    connection.setState({
      role: "player",
      playerId: session?.playerId ?? null,
      pendingClaimPlayerId: null,
    });
    if (!session) {
      this.sendSnapshotTo(connection, this.buildSnapshotContext());
      return;
    }

    this.lastSeenAtByPlayer.set(session.playerId, now);
    markGuesserOnline(this.game, session.playerId);
    await this.commit();
  }

  private async claimForConnection(
    connection: RoomConnection,
    playerId: string,
    now: number,
    connectedAt = now,
  ) {
    const token = claimPlayer(this.game, playerId, connectedAt);
    connection.setState({ role: "player", playerId, pendingClaimPlayerId: null });
    this.lastSeenAtByPlayer.set(playerId, now);
    markGuesserOnline(this.game, playerId);
    this.send(connection, { type: "session", token, playerId });
    await this.commit();
  }

  private saveSuggestion(playerId: string, { year, pin }: { year?: number; pin?: Pin }) {
    const round = findCurrentRound(this.game);
    if (this.game.phase !== "round" || !round) throw new GameError("wrong_phase", "No round is running.");
    if (findPlayerRole(this.game, round, playerId) === "insider") {
      throw new GameError("not_allowed", "Insiders can't suggest.");
    }
    this.resetSuggestionsForNewRound();

    const previous = this.suggestionsByPlayer.get(playerId);
    this.suggestionsByPlayer.set(playerId, {
      playerId,
      year: year ?? previous?.year ?? null,
      pin: pin ?? previous?.pin ?? null,
    });
  }

  private resetSuggestionsForNewRound() {
    if (this.suggestionsRoundIndex === this.game.roundIndex) return;
    this.suggestionsByPlayer.clear();
    this.suggestionsRoundIndex = this.game.roundIndex;
  }

  private async handleHostMessage(message: HostMessage) {
    const now = Date.now();
    const state = this.game;

    switch (message.type) {
      case "startGame":
        startGame(state, now, this.presence);
        break;
      case "nextRound":
        goToNextRound(state, now, this.presence);
        break;
      case "pause":
        pauseGame(state, now);
        break;
      case "resume":
        resumeGame(state, now);
        await this.commit({ broadcastDeadline: true });
        return;
      case "extendTime":
        extendTime(state, message.seconds);
        await this.commit({ broadcastDeadline: true });
        return;
      case "revealNow":
        closeRound(state, now);
        break;
      case "skipRound":
        skipRound(state);
        break;
      case "endGame":
        endGame(state);
        break;
      case "resetGame":
        resetGame(state);
        break;
      case "kick":
        this.removePlayer(message.playerId, now);
        break;
      case "approveTakeover":
        await this.approveTakeover(message.requestId, now);
        return;
      case "denyTakeover": {
        const request = removeTakeoverRequest(state, message.requestId);
        this.clearPendingClaim(request.connectionId);
        break;
      }
      case "setGuesser":
        setGuesser(state, message.teamId, message.playerId, now, this.presence);
        break;
      case "updatePhoto": {
        const { photoId, ...changes } = message;
        updatePhoto(state, photoId, changes);
        break;
      }
      case "reorderPhotos":
        reorderPhotos(state, message.photoIds);
        break;
      case "shufflePhotos":
        shufflePhotos(state);
        break;
      case "hostHello":
        return;
    }
    await this.commit();
  }

  private removePlayer(playerId: string, now: number) {
    this.revokeAndDisconnect(playerId);
    markGuesserOffline(this.game, playerId, now - GUESSER_HANDOFF_AFTER_MS);
    advanceTimers(this.game, now, this.presence);
  }

  private revokeAndDisconnect(playerId: string) {
    if (!revokePlayer(this.game, playerId)) throw new GameError("not_found", "That player hasn't joined.");
    for (const playerConnection of this.findPlayerConnections(playerId)) {
      playerConnection.setState({ role: "kicked" });
      this.send(playerConnection, { type: "kicked" });
    }
    this.lastSeenAtByPlayer.delete(playerId);
  }

  private async approveTakeover(requestId: string, now: number) {
    const request = removeTakeoverRequest(this.game, requestId);
    const requesterConnection = this.getConnection<ConnectionState>(request.connectionId);
    if (!requesterConnection) {
      await this.commit();
      throw new GameError("not_found", "That phone has disconnected. Ask them to try again.");
    }

    // A takeover is the same person on a new phone, so they keep their guesser role and join time.
    const previousConnectedAt = findSessionByPlayer(this.game, request.playerId)?.connectedAt ?? now;
    this.revokeAndDisconnect(request.playerId);
    await this.claimForConnection(requesterConnection, request.playerId, now, previousConnectedAt);
  }

  private clearPendingClaim(connectionId: string) {
    const connection = this.getConnection<ConnectionState>(connectionId);
    if (connection?.state?.role === "player") {
      connection.setState({ ...connection.state, pendingClaimPlayerId: null });
    }
  }

  private async commit(options: CommitOptions = {}) {
    await this.ctx.storage.put(GAME_STATE_KEY, this.game);
    await this.scheduleNextWake();

    const round = findCurrentRound(this.game);
    if (options.broadcastDeadline && round && this.game.phase === "round") {
      for (const connection of this.getConnections<ConnectionState>()) {
        if (connection.state?.role === "player" && connection.state.playerId) {
          this.send(connection, { type: "deadline", endsAt: round.endsAt });
        }
      }
    }
    this.sendSnapshots(options);
  }

  private async scheduleNextWake() {
    const nextWakeAt = findNextWakeAt(this.game);
    if (nextWakeAt === null) await this.ctx.storage.deleteAlarm();
    else await this.ctx.storage.setAlarm(Math.max(nextWakeAt, Date.now() + 10));
  }

  private sendSnapshots({ onlyTeamId }: Pick<CommitOptions, "onlyTeamId"> = {}) {
    const context = this.buildSnapshotContext();
    for (const connection of this.getConnections<ConnectionState>()) {
      if (connection.state?.role === "host") {
        this.send(connection, buildHostSnapshot(this.game, context));
        continue;
      }
      if (onlyTeamId && connection.state?.role === "player") {
        const playerId = connection.state.playerId;
        if (!playerId || PLAYER_BY_ID.get(playerId)?.team !== onlyTeamId) continue;
      }
      this.sendSnapshotTo(connection, context);
    }
  }

  private sendSnapshotTo(connection: RoomConnection, context: SnapshotContext) {
    if (connection.state?.role !== "player") return;
    this.send(
      connection,
      buildPlayerSnapshot(
        this.game,
        {
          playerId: connection.state.playerId,
          pendingClaimPlayerId: connection.state.pendingClaimPlayerId,
        },
        context,
      ),
    );
  }

  /** Refreshes host screens at most once a second for presence-only changes like heartbeats. */
  private scheduleHostRefresh() {
    if (this.hostRefreshTimer) return;
    this.hostRefreshTimer = setTimeout(() => {
      this.hostRefreshTimer = null;
      const context = this.buildSnapshotContext();
      for (const connection of this.getConnections<ConnectionState>()) {
        if (connection.state?.role === "host") this.send(connection, buildHostSnapshot(this.game, context));
      }
    }, HOST_REFRESH_DELAY_MS);
  }

  private buildSnapshotContext(): SnapshotContext {
    this.resetSuggestionsForNewRound();
    return {
      now: Date.now(),
      presenceByPlayer: this.buildPresenceByPlayer(),
      lastSeenAtByPlayer: this.lastSeenAtByPlayer,
      suggestionsByPlayer: this.suggestionsByPlayer,
    };
  }

  private buildPresenceByPlayer() {
    const now = Date.now();
    const connectedPlayerIds = new Set<string>();
    for (const connection of this.getConnections<ConnectionState>()) {
      if (connection.state?.role === "player" && connection.state.playerId) {
        connectedPlayerIds.add(connection.state.playerId);
      }
    }

    const presenceByPlayer: Record<string, Presence> = {};
    for (const player of PLAYERS) {
      const lastSeenAt = this.lastSeenAtByPlayer.get(player.id);
      if (!findSessionByPlayer(this.game, player.id)) presenceByPlayer[player.id] = "notJoined";
      else if (connectedPlayerIds.has(player.id) && lastSeenAt && now - lastSeenAt < AWAY_AFTER_MS) {
        presenceByPlayer[player.id] = "connected";
      } else presenceByPlayer[player.id] = "away";
    }
    return presenceByPlayer;
  }

  private findPlayerConnections(playerId: string) {
    return [...this.getConnections<ConnectionState>()].filter(
      (connection) => connection.state?.role === "player" && connection.state.playerId === playerId,
    );
  }

  private send(connection: RoomConnection, message: ServerMessage) {
    connection.send(JSON.stringify(message));
  }

  private sendError(connection: RoomConnection, code: ErrorCode, message: string) {
    this.send(connection, { type: "error", code, message });
  }
}

const HOST_MESSAGE_TYPES = new Set<string>(
  hostMessageSchema.options.map((option) => option.shape.type.value),
);

function isHostMessage(message: ClientMessage): message is HostMessage {
  return HOST_MESSAGE_TYPES.has(message.type);
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
