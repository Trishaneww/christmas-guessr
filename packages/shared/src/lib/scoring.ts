import {
  PLACE_POINTS_MAX,
  PLACE_POINTS_SCALE_KM,
  YEAR_POINTS_DECAY_PER_YEAR,
  YEAR_POINTS_MAX,
} from "../config/scoring";

const EARTH_RADIUS_KM = 6371;

export function calculateYearPoints(guessedYear: number, answerYear: number) {
  const yearsOff = Math.abs(guessedYear - answerYear);
  return Math.round(YEAR_POINTS_MAX * YEAR_POINTS_DECAY_PER_YEAR ** yearsOff);
}

export function calculatePlacePoints(distanceKm: number) {
  return Math.round(PLACE_POINTS_MAX * Math.exp(-distanceKm / PLACE_POINTS_SCALE_KM));
}

export type Coordinates = { lat: number; lng: number };

export function calculateDistanceKm(from: Coordinates, to: Coordinates) {
  const latDelta = convertDegreesToRadians(to.lat - from.lat);
  const lngDelta = convertDegreesToRadians(to.lng - from.lng);
  const haversine =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(convertDegreesToRadians(from.lat)) * Math.cos(convertDegreesToRadians(to.lat)) * Math.sin(lngDelta / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(haversine)));
}

function convertDegreesToRadians(degrees: number) {
  return (degrees * Math.PI) / 180;
}
