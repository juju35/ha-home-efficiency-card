// ---------------------------------------------------------------------------
// SVG illustrations: architectural house thermal envelope cutaway + ring gauge
// ---------------------------------------------------------------------------
import { clamp } from "./helpers.js";

const roomFill = (status) =>
  status === "crit" ? "var(--ef-crit)" : status === "warn" ? "var(--ef-warn)" : status === "ok" ? "var(--ef-ok)" : "var(--ef-room)";

export const houseThermalArtSvg = (model, { width = 128, height = 74, animate = true } = {}) => {
  const slots = model.rooms.slice(0, 4);
  const rects = [
    { x: 22, y: 29, w: 34, h: 18, winX: 25, kind: "bed" },
    { x: 58, y: 29, w: 34, h: 18, winX: 79, kind: "desk" },
    { x: 22, y: 49, w: 34, h: 19, winX: 25, kind: "sofa" },
    { x: 58, y: 49, w: 34, h: 19, winX: 79, kind: "rad" },
  ];

  const roomsSvg = rects
    .map((r, i) => {
      const rm = slots[i];
      const fill = rm ? roomFill(rm.status) : "var(--ef-room)";
      const op = rm ? "0.42" : "0.2";
      const isWeak = rm && (rm.status === "crit" || rm.status === "warn");

      let silhouette = "";
      if (r.kind === "sofa") {
        silhouette = `<rect x="${r.x + 14}" y="${r.y + 12}" width="15" height="5" rx="1.5" fill="var(--ef-stroke)" opacity="0.28"/>`;
      } else if (r.kind === "bed") {
        silhouette = `<rect x="${r.x + 14}" y="${r.y + 11}" width="16" height="5" rx="1.2" fill="var(--ef-stroke)" opacity="0.28"/>`;
      } else if (r.kind === "desk") {
        silhouette = `<path d="M${r.x + 5} ${r.y + 17} v-6 h12 v6" fill="none" stroke="var(--ef-stroke)" stroke-width="1.2" opacity="0.32"/>`;
      } else {
        silhouette = `<rect x="${r.x + 6}" y="${r.y + 11}" width="10" height="5.5" rx="1" fill="var(--ef-stroke)" opacity="0.3"/>`;
      }

      return `
        <rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="1.5" fill="${fill}" opacity="${op}" stroke="var(--ef-stroke)" stroke-width="0.9"/>
        ${silhouette}
        <!-- Double-glazed window with glass reflection -->
        <rect x="${r.winX}" y="${r.y + 3.5}" width="9" height="8" rx="1" fill="var(--ef-house)" stroke="var(--ef-stroke)" stroke-width="0.9"/>
        <rect x="${r.winX + 1}" y="${r.y + 4.5}" width="7" height="6" fill="#bae6fd" opacity="0.55"/>
        <line x1="${r.winX + 4.5}" y1="${r.y + 3.5}" x2="${r.winX + 4.5}" y2="${r.y + 11.5}" stroke="var(--ef-stroke)" stroke-width="0.7"/>
        ${isWeak ? `<circle cx="${r.x + r.w - 4.5}" cy="${r.y + 4.5}" r="2.2" fill="${fill}" opacity="0.95"/>` : ""}
      `;
    })
    .join("");

  const waves =
    animate && (model.measuringNow || model.status === "crit" || model.status === "warn")
      ? `
      <g class="ef-waves">
        <path d="M 102 38 Q 108 33 103 28" fill="none" stroke="var(--ef-heat)" stroke-width="1.8" stroke-linecap="round" class="ef-w1"/>
        <path d="M 110 41 Q 116 36 111 31" fill="none" stroke="var(--ef-heat)" stroke-width="1.7" stroke-linecap="round" class="ef-w2"/>
        <path d="M 102 58 Q 109 53 104 48" fill="none" stroke="var(--ef-heat)" stroke-width="1.8" stroke-linecap="round" class="ef-w1"/>
        <path d="M 111 61 Q 117 56 112 51" fill="none" stroke="var(--ef-heat)" stroke-width="1.6" stroke-linecap="round" class="ef-w2"/>
      </g>
    `
      : "";

  return `<svg class="art-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true">
    <defs>
      <linearGradient id="ef-roof-g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--ef-roof)"/>
        <stop offset="100%" stop-color="var(--ef-stroke)"/>
      </linearGradient>
    </defs>
    <!-- Brick chimney -->
    <rect x="27" y="7" width="9" height="14" rx="1" fill="var(--ef-roof)" stroke="var(--ef-stroke)" stroke-width="1.1"/>
    <rect x="25.5" y="6" width="12" height="2.8" rx="1" fill="var(--ef-stroke)"/>
    <!-- Roof slope + attic rafters + wool insulation blanket -->
    <polygon points="15,27 57,6 99,27" fill="url(#ef-roof-g)" stroke="var(--ef-stroke)" stroke-width="1.4" stroke-linejoin="round"/>
    <polygon points="23,25 57,10 91,25" fill="var(--ef-house)" opacity="0.25"/>
    <path d="M 24 25 Q 29 20.5 34 25 Q 39 20.5 44 25 Q 49 20.5 54 25 Q 59 20.5 64 25 Q 69 20.5 74 25 Q 79 20.5 84 25 Q 88 22 90 25" fill="none" stroke="#fbbf24" stroke-width="2" stroke-linecap="round" opacity="0.85"/>
    <!-- Overhanging eaves -->
    <path d="M 10 28 L 57 5 L 104 28" fill="none" stroke="var(--ef-stroke)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Exterior envelope & floor slab -->
    <rect x="19" y="27" width="76" height="43" rx="1.5" fill="var(--ef-house)" stroke="var(--ef-stroke)" stroke-width="1.5"/>
    <rect x="20" y="47" width="74" height="2" fill="var(--ef-stroke)" opacity="0.45"/>
    ${roomsSvg}
    <!-- Foundation plinth resting flush on ground -->
    <rect x="15" y="70" width="84" height="4" rx="1" fill="var(--ef-stroke)"/>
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
