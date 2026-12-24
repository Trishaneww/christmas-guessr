import type { AddPhotoRequest, HostMessage } from "@which-christmas/shared";
import { findPhoto, isPhotoComplete, type GameState, type StoredPhoto } from "./game-state";
import { GameError } from "./game-engine";

export function addPhoto(state: GameState, request: AddPhotoRequest) {
  if (findPhoto(state, request.id)) return;
  const lastOrder = Math.max(-1, ...state.photos.map((photo) => photo.order));
  state.photos.push({
    id: request.id,
    blobUrl: request.blobUrl,
    year: request.year,
    pin: request.pin,
    placeLabel: "",
    submitterPlayerId: null,
    isSentByHost: false,
    order: lastOrder + 1,
  });
}

type PhotoChanges = Omit<Extract<HostMessage, { type: "updatePhoto" }>, "type" | "photoId">;

/**
 * Changes a photo's answer. A photo in the running game must keep a complete answer, because its
 * round can't be scored or revealed without one.
 */
export function updatePhoto(state: GameState, photoId: string, changes: PhotoChanges) {
  const photo = findPhoto(state, photoId);
  if (!photo) throw new GameError("not_found", "That photo no longer exists.");
  const changedPhoto = applyPhotoChanges(photo, changes);
  const isInRunningGame = state.phase !== "lobby" && state.photoOrder.includes(photoId);
  if (isInRunningGame && !isPhotoComplete(changedPhoto)) {
    throw new GameError("not_allowed", "This photo is in the running game, so its answer can't be left blank.");
  }
  Object.assign(photo, changedPhoto);
}

/** Builds the changed photo. A photo has one sender, so choosing a player clears the host and choosing the host clears the player. */
function applyPhotoChanges(photo: StoredPhoto, changes: PhotoChanges): StoredPhoto {
  const changedPhoto = { ...photo };
  if (changes.year !== undefined) changedPhoto.year = changes.year;
  if (changes.pin !== undefined) changedPhoto.pin = changes.pin;
  if (changes.placeLabel !== undefined) changedPhoto.placeLabel = changes.placeLabel;
  if (changes.submitterPlayerId !== undefined) {
    changedPhoto.submitterPlayerId = changes.submitterPlayerId;
    if (changes.submitterPlayerId !== null) changedPhoto.isSentByHost = false;
  }
  if (changes.isSentByHost !== undefined) {
    changedPhoto.isSentByHost = changes.isSentByHost;
    if (changes.isSentByHost) changedPhoto.submitterPlayerId = null;
  }
  return changedPhoto;
}

/** Deletes a photo, unless the running game uses it. */
export function deletePhoto(state: GameState, photoId: string) {
  const photo = findPhoto(state, photoId);
  if (!photo) throw new GameError("not_found", "That photo no longer exists.");
  if (state.phase !== "lobby" && state.photoOrder.includes(photoId)) {
    throw new GameError("not_allowed", "This photo is part of the running game.");
  }
  state.photos = state.photos.filter((storedPhoto) => storedPhoto.id !== photoId);
  return photo;
}

/** Puts photos in the given order. Photos missing from the list keep their place after them. */
export function reorderPhotos(state: GameState, photoIds: string[]) {
  const orderById = new Map(photoIds.map((photoId, index) => [photoId, index]));
  const sorted = state.photos.toSorted(
    (first, second) =>
      (orderById.get(first.id) ?? photoIds.length + first.order) -
      (orderById.get(second.id) ?? photoIds.length + second.order),
  );
  sorted.forEach((photo, index) => {
    photo.order = index;
  });
}

export function shufflePhotos(state: GameState) {
  const shuffledIds = state.photos.map((photo) => photo.id);
  for (let index = shuffledIds.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffledIds[index], shuffledIds[swapIndex]] = [shuffledIds[swapIndex]!, shuffledIds[index]!];
  }
  reorderPhotos(state, shuffledIds);
}
