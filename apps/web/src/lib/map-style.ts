import type { Map as MapLibreMap } from "maplibre-gl";
import { MAP_COLORS } from "@/constants/map";

/** Recolours the OpenFreeMap liberty style to the game's look: green land, light blue water. */
export function applyChristmasMapColors(map: MapLibreMap) {
  for (const layer of map.getStyle().layers) {
    if (layer.type === "background") {
      map.setPaintProperty(layer.id, "background-color", MAP_COLORS.land);
    } else if (layer.type === "fill" && layer.id.includes("water")) {
      map.setPaintProperty(layer.id, "fill-color", MAP_COLORS.water);
    } else if (layer.type === "fill" && /landcover|park|wood|grass|forest/.test(layer.id)) {
      map.setPaintProperty(layer.id, "fill-color", MAP_COLORS.landcover);
    }
  }
}
