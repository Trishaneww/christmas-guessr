import { describe, expect, it } from "vitest";
import { createInitialGameState } from "./game-state";
import {
  movePlayerToBackOfRotation,
  movePlayerToFrontOfRotation,
  pickNextGuesser,
  predictNextGuesser,
} from "./guesser-rotation";

const [rehan, yohan, josh, aja, shuresh] = [
  "lucky-kp",
  "josh-weerisinghe",
  "ino-goon",
  "chloe-shrikumar",
  "shiro-kandy",
];

const isAnyone = () => true;

describe("pickNextGuesser", () => {
  it("picks the first player in team order and moves them to the back", () => {
    const state = createInitialGameState();

    expect(pickNextGuesser(state, "snowmen", isAnyone)).toBe(rehan);
    expect(state.rotationByTeam.snowmen).toEqual([yohan, josh, aja, shuresh, rehan]);
    expect(pickNextGuesser(state, "snowmen", isAnyone)).toBe(yohan);
  });

  it("keeps skipped players at the front so they go next round", () => {
    const state = createInitialGameState();

    const chosenPlayerId = pickNextGuesser(
      state,
      "snowmen",
      (playerId) => playerId !== rehan && playerId !== yohan,
    );

    expect(chosenPlayerId).toBe(josh);
    expect(state.rotationByTeam.snowmen).toEqual([rehan, yohan, aja, shuresh, josh]);
    expect(pickNextGuesser(state, "snowmen", isAnyone)).toBe(rehan);
  });

  it("returns null and leaves the order alone when nobody is eligible", () => {
    const state = createInitialGameState();

    expect(pickNextGuesser(state, "snowmen", () => false)).toBeNull();
    expect(state.rotationByTeam.snowmen).toEqual([rehan, yohan, josh, aja, shuresh]);
  });

  it("only rotates the team that was asked for", () => {
    const state = createInitialGameState();
    const reindeerRotation = [...state.rotationByTeam.reindeer];

    pickNextGuesser(state, "snowmen", isAnyone);

    expect(state.rotationByTeam.reindeer).toEqual(reindeerRotation);
  });
});

describe("predictNextGuesser", () => {
  it("names the first joined player in rotation without rotating", () => {
    const state = createInitialGameState();

    expect(predictNextGuesser(state, "snowmen", (playerId) => playerId !== rehan)).toBe(yohan);
    expect(state.rotationByTeam.snowmen).toEqual([rehan, yohan, josh, aja, shuresh]);
  });

  it("returns null when nobody has joined", () => {
    expect(predictNextGuesser(createInitialGameState(), "snowmen", () => false)).toBeNull();
  });
});

describe("moving a player within the rotation", () => {
  it("moves a player to the front without duplicating them", () => {
    const state = createInitialGameState();

    movePlayerToFrontOfRotation(state, "snowmen", aja);

    expect(state.rotationByTeam.snowmen).toEqual([aja, rehan, yohan, josh, shuresh]);
  });

  it("moves a player to the back without duplicating them", () => {
    const state = createInitialGameState();

    movePlayerToBackOfRotation(state, "snowmen", yohan);

    expect(state.rotationByTeam.snowmen).toEqual([rehan, josh, aja, shuresh, yohan]);
  });
});
