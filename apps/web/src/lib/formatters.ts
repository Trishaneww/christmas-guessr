import { PLAYER_BY_ID } from "@which-christmas/shared";

const pointsFormatter = new Intl.NumberFormat("en-US");

export function formatPoints(points: number) {
  return pointsFormatter.format(points);
}

export function formatCountdown(remainingMs: number) {
  const totalSeconds = Math.ceil(remainingMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function formatDistanceKm(distanceKm: number) {
  if (distanceKm < 1) return "under 1 km";
  return `${pointsFormatter.format(Math.round(distanceKm))} km`;
}

export function formatYearsOff(yearsOff: number) {
  if (yearsOff === 0) return "spot on";
  return `${yearsOff} ${yearsOff === 1 ? "year" : "years"} off`;
}

export function formatPinLabel(pin: { lat: number; lng: number }) {
  const latitude = `${Math.abs(pin.lat).toFixed(1)}°${pin.lat >= 0 ? "N" : "S"}`;
  const longitude = `${Math.abs(pin.lng).toFixed(1)}°${pin.lng >= 0 ? "E" : "W"}`;
  return `${latitude} ${longitude}`;
}

export function formatPhotoSender(photo: { submitterPlayerId: string | null; isSentByHost: boolean }) {
  if (photo.isSentByHost) return "the host";
  return photo.submitterPlayerId ? (PLAYER_BY_ID.get(photo.submitterPlayerId)?.firstName ?? null) : null;
}
