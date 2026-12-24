export const MAP_STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

export const MAP_COLORS = {
  land: "#d7ebc3",
  landcover: "#b9dc9c",
  water: "#a3d3f2",
  answerPin: "#c8322f",
  teamPin: "#1a2233",
  suggestionPin: "#8a93a6",
} as const;

export const WORLD_VIEW = { center: [-40, 30] as [number, number], zoom: 1.2 };

export const NORTH_AMERICA_VIEW = { center: [-82, 38] as [number, number], zoom: 2.4 };
