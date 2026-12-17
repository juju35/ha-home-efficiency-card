// ---------------------------------------------------------------------------
// SVG illustrations: architectural house thermal cross-section + ring gauge
// ---------------------------------------------------------------------------
import { clamp } from "./helpers.js";

const roomFill = (status) =>
  status === "crit" ? "var(--ef-crit)" : status === "warn" ? "var(--ef-warn)" : status === "ok" ? "var(--ef-ok)" : "var(--ef-room)";

export const houseThermalArtSvg = (model, { width = 114, height = 68, animate = true } = {}) => {
  const slots = model.rooms.slice(0, 4);
  const rects = [
    { x: 20, y: 27, w: 32, h: 17, winX: 24 },
    { x: 54, y: 27, w: 32, h: 17, winX: 74 },
    { x: 20, y: 46, w: 32, h: 18, winX: 24 },
    { x: 54, y: 46, w: 32, h: 18, winX: 74 },
  ];

  const roomsSvg = rects
    .map((r, i) => {
      const rm = slots[i];
      const fill = rm ? roomFill(rm.status) : "var(--ef-room)";
      const op = rm ? "0.42" : "0.22";
      const isWeak = rm && (rm.status === "crit" || rm.status === "warn");
      return `
        <rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="1.5" fill="${fill}" opacity="${op}" stroke="var(--ef-stroke)" stroke-width="0.9"/>
        <rect x="${r.winX}" y="${r.y + 4}" width="8" height="7" rx="1" fill="var(--ef-house)" stroke="var(--ef-stroke)" stroke-width="0.8" opacity="0.85"/>
        <line x1="${r.winX + 4}" y1="${r.y + 4}" x2="${r.winX + 4}" y2="${r.y + 11}" stroke="var(--ef-stroke)" stroke-width="0.6" opacity="0.6"/>
        ${isWeak ? `<circle cx="${r.x + r.w - 5}" cy="${r.y + r.h - 4.5}" r="2" fill="${fill}" opacity="0.95"/>` : ""}
      `;
    })
    .join("");

  const waves =
    animate && (model.measuringNow || model.status === "crit" || model.status === "warn")
      ? `
      <g class="ef-waves">
        <path d="M 94 34 Q 98 30 94 26" fill="none" stroke="var(--ef-heat)" stroke-width="1.6" stroke-linecap="round" class="ef-w1"/>
        <path d="M 101 38 Q 105 34 101 30" fill="none" stroke="var(--ef-heat)" stroke-width="1.6" stroke-linecap="round" class="ef-w2"/>
        <path d="M 95 53 Q 99 49 95 45" fill="none" stroke="var(--ef-heat)" stroke-width="1.4" stroke-linecap="round" class="ef-w1"/>
      </g>
    `
      : "";

  return `<svg class="art-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true">
    <!-- Chimney -->
    <rect x="26" y="7" width="8" height="12" rx="1" fill="var(--ef-roof)" stroke="var(--ef-stroke)" stroke-width="1.1"/>
    <!-- House envelope -->
    <polygon points="16,25 53,6 90,25" fill="var(--ef-roof)" stroke="var(--ef-stroke)" stroke-width="1.5" stroke-linejoin="round"/>
    <!-- Attic insulation layer -->
    <path d="M 23 23 Q 28 19 33 23 Q 38 19 43 23 Q 48 19 53 23 Q 58 19 63 23 Q 68 19 73 23 Q 78 19 83 23" fill="none" stroke="#fbbf24" stroke-width="1.6" stroke-linecap="round" opacity="0.75"/>
    <!-- Eaves & main wall -->
    <path d="M 11 26 L 53 5 L 95 26" fill="none" stroke="var(--ef-stroke)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="17" y="25" width="72" height="40" rx="1.5" fill="var(--ef-house)" stroke="var(--ef-stroke)" stroke-width="1.4"/>
    ${roomsSvg}
    <!-- Foundation plinth resting flush on ground -->
    <rect x="14" y="64.5" width="78" height="3.5" rx="1" fill="var(--ef-stroke)"/>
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
