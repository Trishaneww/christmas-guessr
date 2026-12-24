import { describe, expect, it } from "vitest";
import { createInitialGameState, isPhotoComplete, type GameState } from "./game-state";
import { addPhoto, deletePhoto, reorderPhotos, shufflePhotos, updatePhoto } from "./photos";
import {
  ORLANDO,
  buildLobbyState,
  buildPhoto,
  buildRunningState,
  buildSecondPhoto,
  expectGameError,
} from "./test-fixtures";

function listPhotoIdsInOrder(state: GameState) {
  return state.photos.toSorted((first, second) => first.order - second.order).map((photo) => photo.id);
}

function buildStateWithThreePhotos() {
  return buildLobbyState({
    photos: [buildPhoto(), buildSecondPhoto(), buildPhoto({ id: "photo-3", order: 2 })],
  });
}

describe("addPhoto", () => {
  const request = { id: "photo-1", blobUrl: "https://blob.example/p/first.webp", year: 1987, pin: ORLANDO };

  it("adds an incomplete photo at the end", () => {
    const state = createInitialGameState();

    addPhoto(state, request);
    addPhoto(state, { ...request, id: "photo-2" });

    expect(state.photos.map((photo) => photo.order)).toEqual([0, 1]);
    expect(state.photos[0]).toMatchObject({ placeLabel: "", submitterPlayerId: null });
    expect(isPhotoComplete(state.photos[0]!)).toBe(false);
  });

  it("ignores a repeated upload of the same photo", () => {
    const state = createInitialGameState();
    addPhoto(state, request);

    addPhoto(state, { ...request, year: 2000 });

    expect(state.photos).toHaveLength(1);
    expect(state.photos[0]?.year).toBe(1987);
  });
});

describe("updatePhoto", () => {
  it("changes only the fields sent, and null clears one", () => {
    const state = buildLobbyState();

    updatePhoto(state, "photo-1", { placeLabel: "Kissimmee", year: null });

    expect(state.photos[0]).toMatchObject({
      placeLabel: "Kissimmee",
      year: null,
      pin: ORLANDO,
      submitterPlayerId: "lucky-kp",
    });
  });

  it.each([
    ["year", { year: null }],
    ["pin", { pin: null }],
    ["place label", { placeLabel: "" }],
    ["submitter", { submitterPlayerId: null }],
  ])("refuses to blank the %s of a photo in the running game", (_field, changes) => {
    const state = buildRunningState();

    expectGameError(() => updatePhoto(state, "photo-1", changes), "not_allowed");
    expect(state.photos[0]).toEqual(buildPhoto());
  });

  it("treats a photo the host sent in as complete", () => {
    expect(isPhotoComplete(buildPhoto({ submitterPlayerId: null, isSentByHost: true }))).toBe(true);
  });

  it("keeps one sender, so choosing the host clears the player and the other way round", () => {
    const state = buildLobbyState();

    updatePhoto(state, "photo-1", { isSentByHost: true });
    expect(state.photos[0]).toMatchObject({ submitterPlayerId: null, isSentByHost: true });

    updatePhoto(state, "photo-1", { submitterPlayerId: "ino-goon" });
    expect(state.photos[0]).toMatchObject({ submitterPlayerId: "ino-goon", isSentByHost: false });
  });

  it("refuses to clear the host as sender of a photo in the running game", () => {
    const state = buildRunningState({ photos: [buildPhoto({ submitterPlayerId: null, isSentByHost: true })] });

    expectGameError(() => updatePhoto(state, "photo-1", { isSentByHost: false }), "not_allowed");
  });

  it("still lets the answer of a photo in the running game be corrected", () => {
    const state = buildRunningState();

    updatePhoto(state, "photo-1", { year: 1988 });

    expect(state.photos[0]?.year).toBe(1988);
  });

  it("refuses an unknown photo", () => {
    expectGameError(() => updatePhoto(buildLobbyState(), "missing", { year: 1990 }), "not_found");
  });
});

describe("deletePhoto", () => {
  it("removes and returns the photo in the lobby", () => {
    const state = buildStateWithThreePhotos();

    expect(deletePhoto(state, "photo-2").id).toBe("photo-2");
    expect(listPhotoIdsInOrder(state)).toEqual(["photo-1", "photo-3"]);
  });

  it("refuses a photo the running game uses", () => {
    const state = buildRunningState();

    expectGameError(() => deletePhoto(state, "photo-1"), "not_allowed");
    expect(state.photos).toHaveLength(1);
  });

  it("allows deleting an unused photo mid-game", () => {
    const state = buildRunningState({ photos: [buildPhoto(), buildSecondPhoto({ year: null })] });

    deletePhoto(state, "photo-2");

    expect(listPhotoIdsInOrder(state)).toEqual(["photo-1"]);
  });

  it("refuses an unknown photo", () => {
    expectGameError(() => deletePhoto(buildLobbyState(), "missing"), "not_found");
  });
});

describe("ordering photos", () => {
  it("puts photos in the given order", () => {
    const state = buildStateWithThreePhotos();

    reorderPhotos(state, ["photo-3", "photo-1", "photo-2"]);

    expect(listPhotoIdsInOrder(state)).toEqual(["photo-3", "photo-1", "photo-2"]);
  });

  it("keeps unlisted photos after the listed ones and ignores unknown ids", () => {
    const state = buildStateWithThreePhotos();

    reorderPhotos(state, ["photo-3", "missing"]);

    expect(listPhotoIdsInOrder(state)).toEqual(["photo-3", "photo-1", "photo-2"]);
    expect(state.photos.map((photo) => photo.order).toSorted()).toEqual([0, 1, 2]);
  });

  it("shuffles without losing or duplicating a photo", () => {
    const state = buildStateWithThreePhotos();

    shufflePhotos(state);

    expect(listPhotoIdsInOrder(state).toSorted()).toEqual(["photo-1", "photo-2", "photo-3"]);
    expect(state.photos.map((photo) => photo.order).toSorted()).toEqual([0, 1, 2]);
  });
});
