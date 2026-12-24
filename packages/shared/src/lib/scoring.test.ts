import { describe, expect, it } from "vitest";
import { calculateDistanceKm, calculatePlacePoints, calculateYearPoints } from "./scoring";

const TORONTO = { lat: 43.6532, lng: -79.3832 };
const ORLANDO = { lat: 28.5384, lng: -81.3789 };

describe("calculateYearPoints", () => {
  it.each([
    [0, 5000],
    [2, 4232],
    [5, 3295],
    [10, 2172],
  ])("scores a guess %i years off as %i", (yearsOff, points) => {
    expect(calculateYearPoints(1990 + yearsOff, 1990)).toBe(points);
  });

  it("scores early and late guesses the same", () => {
    expect(calculateYearPoints(1985, 1990)).toBe(calculateYearPoints(1995, 1990));
  });

  it("stays at zero or above for the widest possible miss", () => {
    expect(calculateYearPoints(1950, 2026)).toBeGreaterThanOrEqual(0);
    expect(calculateYearPoints(1950, 2026)).toBeLessThan(50);
  });
});

describe("calculatePlacePoints", () => {
  it.each([
    [0, 5000],
    [10, 4934],
    [100, 4376],
    [500, 2567],
    [1700, 518],
  ])("scores a pin %i km away as %i", (distanceKm, points) => {
    expect(calculatePlacePoints(distanceKm)).toBe(points);
  });

  it("scores the other side of the world as almost nothing", () => {
    expect(calculatePlacePoints(20_015)).toBe(0);
  });
});

describe("calculateDistanceKm", () => {
  it("measures Toronto to Orlando as about 1700 km", () => {
    const distanceKm = calculateDistanceKm(TORONTO, ORLANDO);
    expect(distanceKm).toBeGreaterThan(1650);
    expect(distanceKm).toBeLessThan(1750);
  });

  it("is zero for the same point and symmetric between two points", () => {
    expect(calculateDistanceKm(TORONTO, TORONTO)).toBe(0);
    expect(calculateDistanceKm(TORONTO, ORLANDO)).toBeCloseTo(calculateDistanceKm(ORLANDO, TORONTO), 6);
  });

  it("takes the short way across the antimeridian", () => {
    expect(calculateDistanceKm({ lat: 0, lng: 179.5 }, { lat: 0, lng: -179.5 })).toBeCloseTo(111.19, 1);
  });

  it("returns half the circumference for antipodal points", () => {
    expect(calculateDistanceKm({ lat: 0, lng: 0 }, { lat: 0, lng: 180 })).toBeCloseTo(Math.PI * 6371, 3);
  });
});
