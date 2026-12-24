"use client";

import { useEffect, useRef, useState } from "react";
import type { GeoJSONSource, Map as MapLibreMap, Marker } from "maplibre-gl";
import type { Pin } from "@which-christmas/shared";
import { MAP_STYLE_URL, NORTH_AMERICA_VIEW } from "@/constants/map";
import { buildMarkerElement, type MapMarker } from "@/lib/map-markers";
import { applyChristmasMapColors } from "@/lib/map-style";

type MapLibreModule = typeof import("maplibre-gl");

type GameMapOptions = {
  markers: MapMarker[];
  onPinDrop?: (pin: Pin) => void;
  connectingLine: [Pin, Pin] | null;
  fitPins: Pin[];
};

const CONNECTING_LINE_ID = "connecting-line";

/**
 * Runs a MapLibre globe that flattens into a street map as you zoom. MapLibre loads on demand so
 * the photo shows first; if the globe can't start, the map falls back to flat, and if WebGL is
 * missing entirely `hasFailed` lets the screen ask for a teammate's phone.
 */
export function useGameMap({ markers, onPinDrop, connectingLine, fitPins }: GameMapOptions) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const mapLibreRef = useRef<MapLibreModule | null>(null);
  const markersByIdRef = useRef(new Map<string, { marker: Marker; appearanceKey: string }>());
  const onPinDropRef = useRef(onPinDrop);
  const [isReady, setIsReady] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    onPinDropRef.current = onPinDrop;
  });

  useEffect(() => {
    let isCancelled = false;
    let map: MapLibreMap | null = null;
    const markersById = markersByIdRef.current;

    import("maplibre-gl")
      .then((mapLibre) => {
        if (isCancelled || !containerRef.current) return;
        try {
          map = new mapLibre.Map({
            container: containerRef.current,
            style: MAP_STYLE_URL,
            center: NORTH_AMERICA_VIEW.center,
            zoom: NORTH_AMERICA_VIEW.zoom,
            attributionControl: { compact: true },
            dragRotate: false,
            touchPitch: false,
          });
        } catch {
          setHasFailed(true);
          return;
        }
        const loadedMap = map;
        mapLibreRef.current = mapLibre;
        mapRef.current = loadedMap;
        loadedMap.touchZoomRotate.disableRotation();
        loadedMap.on("style.load", () => {
          try {
            loadedMap.setProjection({ type: "globe" });
          } catch {
            loadedMap.setProjection({ type: "mercator" });
          }
          applyChristmasMapColors(loadedMap);
          setIsReady(true);
        });
        loadedMap.on("click", (event) => {
          onPinDropRef.current?.({ lat: event.lngLat.lat, lng: event.lngLat.wrap().lng });
        });
      })
      .catch(() => setHasFailed(true));

    return () => {
      isCancelled = true;
      markersById.clear();
      map?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const mapLibre = mapLibreRef.current;
    if (!isReady || !map || !mapLibre) return;

    const markersById = markersByIdRef.current;
    const nextIds = new Set(markers.map((marker) => marker.id));
    for (const [markerId, entry] of markersById) {
      if (nextIds.has(markerId)) continue;
      entry.marker.remove();
      markersById.delete(markerId);
    }

    for (const marker of markers) {
      const appearanceKey = `${marker.type}|${marker.label ?? ""}|${marker.color ?? ""}`;
      const existing = markersById.get(marker.id);
      if (existing?.appearanceKey === appearanceKey) {
        existing.marker.setLngLat([marker.pin.lng, marker.pin.lat]);
        continue;
      }
      existing?.marker.remove();
      const created = new mapLibre.Marker({ element: buildMarkerElement(marker), anchor: "bottom" })
        .setLngLat([marker.pin.lng, marker.pin.lat])
        .addTo(map);
      markersById.set(marker.id, { marker: created, appearanceKey });
    }
  }, [isReady, markers]);

  const connectingLineKey = connectingLine ? JSON.stringify(connectingLine) : "";
  useEffect(() => {
    const map = mapRef.current;
    if (!isReady || !map) return;

    const line: [Pin, Pin] | null = connectingLineKey ? JSON.parse(connectingLineKey) : null;
    const lineData: GeoJSON.Feature | GeoJSON.FeatureCollection = line
      ? {
          type: "Feature",
          properties: {},
          geometry: {
            type: "LineString",
            coordinates: line.map((pin) => [pin.lng, pin.lat]),
          },
        }
      : { type: "FeatureCollection", features: [] };

    const source = map.getSource<GeoJSONSource>(CONNECTING_LINE_ID);
    if (source) {
      source.setData(lineData);
      return;
    }
    map.addSource(CONNECTING_LINE_ID, { type: "geojson", data: lineData });
    map.addLayer({
      id: CONNECTING_LINE_ID,
      type: "line",
      source: CONNECTING_LINE_ID,
      layout: { "line-cap": "round" },
      paint: { "line-color": "#1a2233", "line-width": 2.5, "line-dasharray": [2, 2] },
    });
  }, [isReady, connectingLineKey]);

  const fitKey = fitPins.map((pin) => `${pin.lat},${pin.lng}`).join("|");
  useEffect(() => {
    const map = mapRef.current;
    const mapLibre = mapLibreRef.current;
    if (!isReady || !map || !mapLibre || !fitKey) return;

    const bounds = new mapLibre.LngLatBounds();
    for (const point of fitKey.split("|")) {
      const [lat, lng] = point.split(",").map(Number);
      bounds.extend([lng!, lat!]);
    }
    map.fitBounds(bounds, { padding: 64, maxZoom: 9, duration: 900 });
  }, [isReady, fitKey]);

  return { containerRef, hasFailed };
}
