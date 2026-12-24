/**
 * Plays a whole game against a running room with a fake player for every name: claims every name, plays three
 * rounds with random guesses and lock-in times, kicks a player and restarts the room mid-round,
 * and checks that no non-insider ever receives an answer before its reveal.
 *
 * Usage: ROOM_ADMIN_SECRET=… [ROOM_HOST=localhost:8787] [BOT_PHOTO_URLS=url1,url2,url3] npm run bot
 */
import PartySocket from "partysocket";
import {
  HEARTBEAT_INTERVAL_MS,
  HOST_TOKEN_LIFETIME_MS,
  PLAYERS,
  ROOM_ID,
  ROOM_PARTY,
  TEAMS,
  YEAR_MAX,
  YEAR_MIN,
  buildAdminSignaturePayload,
  generateRandomId,
  serverMessageSchema,
  signAdminRequest,
  signHostToken,
  type ClientMessage,
  type HostSnapshot,
  type PlayerSnapshot,
  type ServerMessage,
} from "@which-christmas/shared";

const ROOM_HOST = process.env.ROOM_HOST ?? "localhost:8787";
const ROOM_ADMIN_SECRET = process.env.ROOM_ADMIN_SECRET ?? "";
const ROUND_COUNT = 3;
const KICK_IN_ROUND = 2;
const RESTART_IN_ROUND = 2;
const DEFAULT_PHOTO_URLS = [1, 2, 3].map((photoNumber) => `http://localhost:8090/photo-${photoNumber}.jpg`);

type BotPlayer = {
  playerId: string;
  socket: PartySocket;
  token: string | null;
  snapshot: PlayerSnapshot | null;
  isKicked: boolean;
  receivedDuringRounds: { text: string; photoUrl: string }[];
};

const failures: string[] = [];

await main();

async function main() {
  if (!ROOM_ADMIN_SECRET) throw new Error("Set ROOM_ADMIN_SECRET to the room's secret.");

  const host = await connectHost();
  const photoAnswers = await preparePhotos(host);
  host.send({ type: "resetGame", confirmation: "RESET" });
  await waitFor(() => host.snapshot?.phase === "lobby", "reset to lobby");
  for (const player of host.snapshot!.players) {
    if (player.presence !== "notJoined") host.send({ type: "kick", playerId: player.playerId });
  }
  await waitFor(() => host.snapshot!.players.every((player) => player.presence === "notJoined"), "earlier players to be removed");

  const players = PLAYERS.map((player) => connectPlayer(player.id));
  await waitFor(() => players.every((botPlayer) => botPlayer.token), "every player to claim");
  log(`All ${players.length} players joined.`);

  host.send({ type: "startGame" });
  for (let roundNumber = 1; roundNumber <= ROUND_COUNT; roundNumber++) {
    await playRound(host, players, roundNumber);
  }

  await waitFor(() => host.snapshot?.phase === "final", "final screen", 15_000);
  checkForLeaks(players, photoAnswers);
  printStandings(host.snapshot!);

  host.socket.close();
  players.forEach((botPlayer) => botPlayer.socket.close());
  if (failures.length) {
    console.error(`\n${failures.length} check(s) failed:\n- ${failures.join("\n- ")}`);
    process.exit(1);
  }
  log("\nAll checks passed.");
  process.exit(0);
}

async function playRound(host: HostConnection, players: BotPlayer[], roundNumber: number) {
  await waitFor(() => host.snapshot?.phase === "round" && host.snapshot.roundNumber === roundNumber, `round ${roundNumber}`);
  const round = host.snapshot!.round!;
  log(`Round ${roundNumber}: guessers ${Object.values(round.guesserByTeam).join(", ")}`);
  await sleep(Math.max(0, round.startsAt - Date.now()) + 200);

  if (roundNumber === KICK_IN_ROUND) kickOneTeammate(host, players);
  if (roundNumber === RESTART_IN_ROUND) await restartRoomMidRound(host, players, roundNumber);

  for (const botPlayer of players) {
    if (botPlayer.isKicked) continue;
    const role = botPlayer.snapshot?.round?.role;
    if (role === "guesser") void playGuesser(botPlayer);
    if (role === "teammate") sendRandomSuggestion(botPlayer);
    if (role === "insider") pickRandomWinner(botPlayer);
  }

  await waitFor(() => host.snapshot?.phase === "reveal" || host.snapshot?.phase === "standings", `round ${roundNumber} reveal`, 90_000);
  const results = host.snapshot!.round!.results!;
  log(`  revealed: ${results.teams.map((result) => `${result.teamId} ${result.total}`).join(", ")}`);
  await waitFor(() => host.snapshot?.phase === "waiting", `round ${roundNumber} waiting`, 20_000);
  const hasMorePhotosThanBotRounds = host.snapshot!.roundCount > ROUND_COUNT;
  host.send({ type: roundNumber === ROUND_COUNT && hasMorePhotosThanBotRounds ? "endGame" : "nextRound" });
}

async function playGuesser(botPlayer: BotPlayer) {
  await sleep(randomBetween(500, 8_000));
  const guess = buildRandomGuess();
  botPlayer.socket.send(JSON.stringify({ type: "draft", year: guess.year } satisfies ClientMessage));
  await sleep(300);
  botPlayer.socket.send(JSON.stringify({ type: "draft", pin: guess.pin } satisfies ClientMessage));
  if (Math.random() < 0.8) {
    await sleep(randomBetween(500, 6_000));
    botPlayer.socket.send(JSON.stringify({ type: "lockIn", ...guess } satisfies ClientMessage));
  }
}

function sendRandomSuggestion(botPlayer: BotPlayer) {
  botPlayer.socket.send(JSON.stringify({ type: "suggest", ...buildRandomGuess() } satisfies ClientMessage));
}

function pickRandomWinner(botPlayer: BotPlayer) {
  const ownTeamId = botPlayer.snapshot?.you?.teamId;
  const otherTeams = TEAMS.filter((team) => team.id !== ownTeamId);
  const pickedTeam = otherTeams[Math.floor(Math.random() * otherTeams.length)]!;
  botPlayer.socket.send(JSON.stringify({ type: "pickWinner", teamId: pickedTeam.id } satisfies ClientMessage));
}

function kickOneTeammate(host: HostConnection, players: BotPlayer[]) {
  const target = players.find((botPlayer) => botPlayer.snapshot?.round?.role === "teammate");
  if (!target) {
    failures.push("No teammate to kick");
    return;
  }
  log(`  kicking ${target.playerId}`);
  host.send({ type: "kick", playerId: target.playerId });
  setTimeout(() => {
    if (!target.isKicked) failures.push(`${target.playerId} never received the kicked message`);
  }, 2_000);
}

async function restartRoomMidRound(host: HostConnection, players: BotPlayer[], roundNumber: number) {
  log("  restarting the room");
  await sendAdminRequest("/admin/restart");
  await sleep(1_500);
  await waitFor(
    () => players.filter((botPlayer) => !botPlayer.isKicked).every((botPlayer) => botPlayer.snapshot?.roundNumber === roundNumber && botPlayer.socket.readyState === 1),
    "players to resume after the restart",
    20_000,
  );
  await waitFor(() => host.snapshot?.phase === "round" && host.snapshot.roundNumber === roundNumber, "round to survive the restart");
  log("  everyone resumed in the same round");
}

type PhotoAnswer = { blobUrl: string; placeLabel: string; year: number };

async function preparePhotos(host: HostConnection): Promise<PhotoAnswer[]> {
  const photoUrls = process.env.BOT_PHOTO_URLS?.split(",") ?? DEFAULT_PHOTO_URLS;
  const answers: PhotoAnswer[] = [];
  for (const [index, blobUrl] of photoUrls.slice(0, ROUND_COUNT).entries()) {
    const photoId = `bot-${index + 1}-${generateRandomId(4)}`;
    await sendAdminRequest("/admin/photos", { id: photoId, blobUrl: `${blobUrl}?bot=${photoId}`, year: null, pin: null });
    const answer = { blobUrl: `${blobUrl}?bot=${photoId}`, placeLabel: `Bot Place ${generateRandomId(4)}`, year: 1990 + index * 7 };
    host.send({
      type: "updatePhoto",
      photoId,
      year: answer.year,
      pin: { lat: 43.65 - index * 5, lng: -79.38 + index * 3 },
      placeLabel: answer.placeLabel,
      submitterPlayerId: PLAYERS[index * 7]!.id,
    });
    answers.push(answer);
  }
  await waitFor(
    () => answers.every((answer) => host.snapshot?.photos.some((photo) => photo.blobUrl === answer.blobUrl && photo.isComplete)),
    "bot photos to be ready",
  );
  host.send({ type: "reorderPhotos", photoIds: host.snapshot!.photos.filter((photo) => answers.some((answer) => answer.blobUrl === photo.blobUrl)).map((photo) => photo.id) });
  log(`Added ${answers.length} bot photos.`);
  return answers;
}

/**
 * Checks every message a non-insider received while a round was being played. Answers, place
 * labels and who sent the photo must never arrive before the reveal.
 */
function checkForLeaks(players: BotPlayer[], photoAnswers: PhotoAnswer[]) {
  for (const botPlayer of players) {
    for (const { text, photoUrl } of botPlayer.receivedDuringRounds) {
      for (const answer of photoAnswers) {
        if (text.includes(answer.placeLabel)) failures.push(`${botPlayer.playerId} saw place label "${answer.placeLabel}" during a round`);
        if (answer.blobUrl !== photoUrl && text.includes(answer.blobUrl)) {
          failures.push(`${botPlayer.playerId} saw another round's photo URL during a round`);
        }
      }
      if (text.includes('"submitterPlayerId"')) failures.push(`${botPlayer.playerId} saw who sent the photo during a round`);
      if (text.includes('"reveal":{')) failures.push(`${botPlayer.playerId} saw reveal data during a round`);
    }
  }
  log(`Leak check: ${players.reduce((count, botPlayer) => count + botPlayer.receivedDuringRounds.length, 0)} round messages scanned.`);
}

type HostConnection = { socket: PartySocket; snapshot: HostSnapshot | null; send: (message: ClientMessage) => void };

async function connectHost(): Promise<HostConnection> {
  const hostToken = await signHostToken(ROOM_ADMIN_SECRET, Date.now() + HOST_TOKEN_LIFETIME_MS);
  const socket = new PartySocket({ host: ROOM_HOST, party: ROOM_PARTY, room: ROOM_ID });
  const host: HostConnection = {
    socket,
    snapshot: null,
    send: (message) => socket.send(JSON.stringify(message)),
  };
  socket.addEventListener("open", () => host.send({ type: "hostHello", hostToken }));
  socket.addEventListener("message", (event) => {
    const message = parseServerMessage(event.data);
    if (message?.type === "hostSnapshot") host.snapshot = message;
    if (message?.type === "error") log(`  host error: ${message.message}`);
  });
  await waitFor(() => host.snapshot !== null, "host snapshot");
  return host;
}

function connectPlayer(playerId: string): BotPlayer {
  const socket = new PartySocket({ host: ROOM_HOST, party: ROOM_PARTY, room: ROOM_ID });
  const botPlayer: BotPlayer = { playerId, socket, token: null, snapshot: null, isKicked: false, receivedDuringRounds: [] };

  socket.addEventListener("open", () => {
    socket.send(JSON.stringify({ type: "hello", token: botPlayer.token ?? undefined } satisfies ClientMessage));
    if (!botPlayer.token) socket.send(JSON.stringify({ type: "claim", playerId } satisfies ClientMessage));
  });
  setInterval(() => {
    if (socket.readyState === 1) socket.send(JSON.stringify({ type: "ping", t: Date.now() } satisfies ClientMessage));
  }, HEARTBEAT_INTERVAL_MS).unref();
  socket.addEventListener("message", (event) => {
    const message = parseServerMessage(event.data);
    if (!message) return;
    if (message.type === "session") botPlayer.token = message.token;
    if (message.type === "kicked") botPlayer.isKicked = true;
    if (message.type === "playerSnapshot") {
      botPlayer.snapshot = message;
      const isNonInsiderInRound = message.phase === "round" && message.round && message.round.role !== "insider";
      if (isNonInsiderInRound) {
        botPlayer.receivedDuringRounds.push({ text: String(event.data), photoUrl: message.round!.photoUrl });
      }
    }
  });
  return botPlayer;
}

async function sendAdminRequest(adminPath: string, requestBody?: unknown) {
  const body = requestBody === undefined ? "" : JSON.stringify(requestBody);
  const signature = await signAdminRequest(ROOM_ADMIN_SECRET, buildAdminSignaturePayload("POST", adminPath, body), Date.now());
  const protocol = ROOM_HOST.startsWith("localhost") ? "http" : "https";
  const response = await fetch(`${protocol}://${ROOM_HOST}/parties/${ROOM_PARTY}/${ROOM_ID}${adminPath}`, {
    method: "POST",
    body: body || undefined,
    headers: { "content-type": "application/json", "x-admin-signature": signature },
  });
  if (!response.ok) throw new Error(`Admin request ${adminPath} failed with ${response.status}`);
}

function printStandings(snapshot: HostSnapshot) {
  log("\nFinal standings:");
  for (const standing of snapshot.standings) log(`  ${standing.rank}. ${standing.teamId} ${standing.total}`);
}

function parseServerMessage(data: unknown): ServerMessage | null {
  try {
    const parsed = serverMessageSchema.safeParse(JSON.parse(String(data)));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function buildRandomGuess() {
  return {
    year: Math.round(randomBetween(YEAR_MIN, YEAR_MAX)),
    pin: { lat: randomBetween(25, 55), lng: randomBetween(-125, -65) },
  };
}

async function waitFor(isReady: () => boolean, description: string, timeoutMs = 10_000) {
  const startedAt = Date.now();
  while (!isReady()) {
    if (Date.now() - startedAt > timeoutMs) throw new Error(`Timed out waiting for ${description}`);
    await sleep(100);
  }
}

function randomBetween(minimum: number, maximum: number) {
  return minimum + Math.random() * (maximum - minimum);
}

function sleep(durationMs: number) {
  return new Promise((resolve) => setTimeout(resolve, durationMs));
}

function log(line: string) {
  console.log(line);
}
