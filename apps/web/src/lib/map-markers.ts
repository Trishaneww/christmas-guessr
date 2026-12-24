import type { Pin } from "@which-christmas/shared";
import { MAP_COLORS } from "@/constants/map";

export type MapMarker = {
  id: string;
  pin: Pin;
  type: "guess" | "answer" | "team" | "suggestion";
  label?: string;
  color?: string;
};

const PIN_PATH = "M0 0 C-3 -8 -11 -14 -11 -22 A11 11 0 0 1 11 -22 C11 -14 3 -8 0 0 Z";

export function buildMarkerElement(marker: MapMarker) {
  const element = document.createElement("div");
  element.setAttribute("aria-hidden", "true");
  element.style.pointerEvents = "none";

  if (marker.type === "suggestion" || (marker.type === "team" && marker.color)) {
    const dotColor = marker.type === "suggestion" ? MAP_COLORS.suggestionPin : marker.color!;
    element.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;gap:2px">
        ${marker.label ? `<span style="font:600 11px/1.2 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1a2233;background:#fff;border-radius:6px;padding:1px 5px;box-shadow:0 1px 2px rgba(16,24,40,.18);white-space:nowrap">${escapeHtml(marker.label)}</span>` : ""}
        <span style="width:12px;height:12px;border-radius:50%;background:${dotColor};border:2px solid #fff;box-shadow:0 1px 3px rgba(16,24,40,.3)"></span>
      </div>`;
    return element;
  }

  const fill = marker.type === "answer" || marker.type === "guess" ? MAP_COLORS.answerPin : MAP_COLORS.teamPin;
  element.innerHTML = `
    <svg width="30" height="34" viewBox="-15 -32 30 34" style="display:block;overflow:visible">
      <ellipse cx="0" cy="0" rx="7" ry="3" fill="#0b1e3c" opacity=".25"/>
      <path d="${PIN_PATH}" fill="${fill}" stroke="#fff" stroke-width="2"/>
      <circle cx="0" cy="-22" r="4" fill="#fff"/>
    </svg>`;
  return element;
}

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);
}
