// ---------------------------------------------------------------------------
// SVG illustrations: house thermal envelope cross-section + ring gauge
// ---------------------------------------------------------------------------
import { clamp } from "./helpers.js";

const roomFill = (status) =>
  status === "crit" ? "var(--ef-crit)" : status === "warn" ? "var(--ef-warn)" : status === "ok" ? "var(--ef-ok)" : "var(--ef-room)";

export const houseThermalArtSvg = (model, { width = 114, height = 68, animate = true } = {}) => {
  const slots = model.rooms.slice(0, 4);
  const rects = [
    { x: 24, y: 28, w: 30, h: 16 },
    { x: 58, y: 28, w: 30, h: 16 },
    { x: 24, y: 46, w: 30, h: 16 },
    { x: 58, y: 46, w: 30, h: 16 },
  ];
  const roomsSvg = rects
    .map((r, i) => {
      const rm = slots[i];
      const fill = rm ? roomFill(rm.status) : "var(--ef-room)";
      const op = rm ? "0.42" : "0.25";
      return `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="2" fill="${fill}" opacity="${op}" stroke="var(--ef-stroke)" stroke-width="0.9"/>`;
    })
    .join("");

  const waves =
    animate && (model.measuringNow || model.status === "crit" || model.status === "warn")
      ? `
      <g class="ef-waves">
        <path d="M 94 34 Q 98 30 94 26" fill="none" stroke="var(--ef-heat)" stroke-width="1.6" stroke-linecap="round" class="ef-w1"/>
        <path d="M 101 38 Q 105 34 101 30" fill="none" stroke="var(--ef-heat)" stroke-width="1.6" stroke-linecap="round" class="ef-w2"/>
      </g>
    `
      : "";

  return `<svg class="art-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true">
    <!-- Roof and walls -->
    <polygon points="14,26 56,5 98,26" fill="var(--ef-roof)" stroke="var(--ef-stroke)" stroke-width="1.6" stroke-linejoin="round"/>
    <rect x="20" y="25" width="72" height="40" rx="2" fill="var(--ef-house)" stroke="var(--ef-stroke)" stroke-width="1.5"/>
    ${roomsSvg}
    ${waves}
  </svg>`;
};

export const ringGaugeSvg = (pct) => {
  const r = 15;
  const circ = 2 * Math.PI * r;
  const val = pct === null ? 0 : clamp(pct, 0, 100);
  const dash = (val / 100) * circ;
  return `<svg width="40" height="40" viewBox="0 0 40 40" class="ring-svg" aria-hidden="true">
    <circle cx="20" cy="20" r="${r}" class="ring-track"/>
    <circle cx="20" cy="20" r="${r}" class="ring-val" stroke-dasharray="${dash.toFixed(1)} ${circ.toFixed(1)}"/>
  </svg>`;
};
