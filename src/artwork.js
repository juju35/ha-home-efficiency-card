// ---------------------------------------------------------------------------
// SVG illustrations: architectural house thermal cutaway & efficiency envelope
// ---------------------------------------------------------------------------
import { clamp } from "./helpers.js";

const roomHue = (status) =>
  status === "crit" ? "var(--ef-crit)" : status === "warn" ? "var(--ef-warn)" : status === "ok" ? "var(--ef-ok)" : "var(--ef-room)";

const ROOM_SLOTS = [
  { x: 24, y: 29.5, w: 32, h: 17.5, winX: 25.5, kind: "bed" },
  { x: 58, y: 29.5, w: 32, h: 17.5, winX: 78.5, kind: "desk" },
  { x: 24, y: 49, w: 32, h: 19.5, winX: 25.5, kind: "sofa" },
  { x: 58, y: 49, w: 32, h: 19.5, winX: 78.5, kind: "rad" },
];

const renderRoomDetails = (r, anim) => {
  if (r.kind === "bed") {
    return `
      <rect x="${r.x + 15.5}" y="${r.y + 12}" width="14.5" height="4.8" rx="1" fill="var(--ef-stroke)" opacity="0.34"/>
      <rect x="${r.x + 16.5}" y="${r.y + 10.6}" width="4" height="2" rx="0.7" fill="#ffffff" opacity="0.78"/>
      <rect x="${r.x + 21}" y="${r.y + 11.4}" width="8" height="4.5" rx="0.8" fill="#cbd5e1" opacity="0.5"/>
      <circle cx="${r.x + 13.5}" cy="${r.y + 12.2}" r="1.3" fill="#fbbf24" class="${anim ? "ef-therm" : ""}"/>`;
  }
  if (r.kind === "desk") {
    return `
      <rect x="${r.x + 3.5}" y="${r.y + 4.5}" width="11" height="2.2" rx="0.5" fill="#92400e" opacity="0.45"/>
      <path d="M${r.x + 4} ${r.y + 17} v-5.5 h12 v5.5" fill="none" stroke="var(--ef-stroke)" stroke-width="1.2" opacity="0.45"/>
      <rect x="${r.x + 6.5}" y="${r.y + 7.2}" width="6.5" height="3.8" rx="0.6" fill="#38bdf8" stroke="var(--ef-stroke)" stroke-width="0.45" class="${anim ? "ef-therm" : ""}"/>`;
  }
  if (r.kind === "sofa") {
    return `
      <rect x="${r.x + 14.5}" y="${r.y + 16.5}" width="15" height="1.8" rx="0.8" fill="#b45309" opacity="0.32"/>
      <rect x="${r.x + 15}" y="${r.y + 11.8}" width="14" height="4.8" rx="1.4" fill="var(--ef-stroke)" opacity="0.38"/>
      <rect x="${r.x + 16}" y="${r.y + 9.8}" width="12" height="2.8" rx="1" fill="var(--ef-stroke)" opacity="0.24"/>
      <line x1="${r.x + 13}" y1="${r.y + 18}" x2="${r.x + 13}" y2="${r.y + 9.5}" stroke="var(--ef-stroke)" stroke-width="0.8" opacity="0.45"/>
      <polygon points="${r.x + 11.2},${r.y + 9.5} ${r.x + 14.8},${r.y + 9.5} ${r.x + 13.8},${r.y + 7} ${r.x + 12.2},${r.y + 7}" fill="#fbbf24" class="${anim ? "ef-therm" : ""}"/>`;
  }
  return `
    <rect x="${r.x + 4.5}" y="${r.y + 11}" width="12.5" height="6.8" rx="1" fill="#e2e8f0" stroke="var(--ef-stroke)" stroke-width="0.65"/>
    <path d="M${r.x + 6.8} ${r.y + 12} v4.8 M${r.x + 9.4} ${r.y + 12} v4.8 M${r.x + 12} ${r.y + 12} v4.8 M${r.x + 14.6} ${r.y + 12} v4.8" stroke="var(--ef-stroke)" stroke-width="0.7" opacity="0.5"/>
    <path d="M${r.x + 4.5} ${r.y + 15.5} h-2 v3.5" fill="none" stroke="#d97706" stroke-width="0.85" opacity="0.75"/>
    ${anim ? `<path d="M${r.x + 7.5} ${r.y + 9.8} q1.2-2 0-3.5 M${r.x + 11} ${r.y + 9.8} q1.2-2 0-3.5 M${r.x + 14.5} ${r.y + 9.8} q1.2-2 0-3.5" fill="none" stroke="#f97316" stroke-width="0.85" stroke-linecap="round" class="ef-rad-heat"/>` : ""}`;
};

const renderRoom = (r, rm, idx, anim) => {
  const hue = rm ? roomHue(rm.status) : "var(--ef-room)";
  const glowOp = rm ? (rm.status === "crit" ? "0.42" : rm.status === "warn" ? "0.34" : "0.26") : "0.14";
  const leakCorner = rm?.status === "crit" || rm?.status === "warn";

  return `
    <rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="1" fill="var(--ef-house)"/>
    <rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="1" fill="url(#ef-rg-${idx})" opacity="${glowOp}" class="${anim && leakCorner ? "ef-therm" : ""}"/>
    <!-- Room ceiling ambient shadow & baseboard trim -->
    <rect x="${r.x}" y="${r.y}" width="${r.w}" height="2.2" fill="#000000" opacity="0.06"/>
    <line x1="${r.x}" y1="${r.y + r.h - 0.8}" x2="${r.x + r.w}" y2="${r.y + r.h - 0.8}" stroke="var(--ef-stroke)" stroke-width="0.7" opacity="0.25"/>
    ${renderRoomDetails(r, anim)}
    <!-- Double-glazed framed window with mullion, sill & glass reflection -->
    <rect x="${r.winX}" y="${r.y + 3}" width="10" height="8.5" rx="0.9" fill="#e0f2fe" stroke="var(--ef-stroke)" stroke-width="0.85"/>
    <polygon points="${r.winX + 1},${r.y + 3.8} ${r.winX + 6},${r.y + 3.8} ${r.winX + 2.2},${r.y + 10.6} ${r.winX + 1},${r.y + 10.6}" fill="#ffffff" opacity="0.68"/>
    <line x1="${r.winX + 5}" y1="${r.y + 3}" x2="${r.winX + 5}" y2="${r.y + 11.5}" stroke="var(--ef-stroke)" stroke-width="0.7"/>
    <line x1="${r.winX}" y1="${r.y + 7.2}" x2="${r.winX + 10}" y2="${r.y + 7.2}" stroke="var(--ef-stroke)" stroke-width="0.5" opacity="0.5"/>
    <line x1="${r.winX - 1.2}" y1="${r.y + 11.8}" x2="${r.winX + 11.2}" y2="${r.y + 11.8}" stroke="var(--ef-stroke)" stroke-width="1"/>
    ${leakCorner ? `${anim ? `<circle cx="${r.x + r.w - 3.6}" cy="${r.y + 3.8}" r="2.1" fill="none" stroke="${hue}" stroke-width="1.1" class="ef-leak-ping"/>` : ""}<circle cx="${r.x + r.w - 3.6}" cy="${r.y + 3.8}" r="1.9" fill="${hue}" stroke="#ffffff" stroke-width="0.6" class="${anim ? "ef-therm" : ""}"/>` : ""}
  `;
};

export const houseThermalArtSvg = (model, { width = 128, height = 74, animate = true } = {}) => {
  const slots = model.rooms.slice(0, 4);

  const roomGrads = ROOM_SLOTS.map((_, i) => {
    const rm = slots[i];
    const hue = rm ? roomHue(rm.status) : "var(--ef-room)";
    return `<linearGradient id="ef-rg-${i}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${hue}" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="${hue}" stop-opacity="0.95"/>
    </linearGradient>`;
  }).join("");

  const roomsSvg = ROOM_SLOTS.map((r, i) => renderRoom(r, slots[i], i, animate)).join("");

  const chimneySmoke = animate
    ? `<circle cx="31.5" cy="4.2" r="2.4" fill="#94a3b8" class="ef-smoke"/>
       <circle cx="33.5" cy="2.5" r="2.8" fill="#cbd5e1" class="ef-smoke d2"/>`
    : "";

  const atticFan = `
    <circle cx="71" cy="19.5" r="4.2" fill="var(--ef-house)" stroke="var(--ef-stroke)" stroke-width="0.7" opacity="0.9"/>
    <g class="${animate ? "ef-fan" : ""}" fill="var(--ef-stroke)" opacity="0.78">
      <ellipse cx="71" cy="17.3" rx="0.9" ry="1.8"/>
      <ellipse cx="71" cy="21.7" rx="0.9" ry="1.8"/>
      <ellipse cx="68.8" cy="19.5" rx="1.8" ry="0.9"/>
      <ellipse cx="73.2" cy="19.5" rx="1.8" ry="0.9"/>
    </g>
    <circle cx="71" cy="19.5" r="0.9" fill="var(--ef-accent)"/>
  `;

  const waves =
    animate && (model.measuringNow || model.status === "crit" || model.status === "warn")
      ? `
      <g class="ef-waves">
        <path d="M 100 38 Q 108 32 103 25" fill="none" stroke="url(#ef-heat-fade)" stroke-width="2.1" stroke-linecap="round" class="ef-w1"/>
        <path d="M 107 44 Q 115 38 110 31" fill="none" stroke="url(#ef-heat-fade)" stroke-width="1.8" stroke-linecap="round" class="ef-w2"/>
        <path d="M 100 58 Q 108 52 103 45" fill="none" stroke="url(#ef-heat-fade)" stroke-width="2.1" stroke-linecap="round" class="ef-w3"/>
      </g>
    `
      : "";

  return `<svg class="art-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true">
    <defs>
      <linearGradient id="ef-roof-g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#64748b"/>
        <stop offset="100%" stop-color="#334155"/>
      </linearGradient>
      <linearGradient id="ef-wool-g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#fef08a"/>
        <stop offset="100%" stop-color="#f59e0b"/>
      </linearGradient>
      <linearGradient id="ef-facade-g" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="var(--ef-house)"/>
        <stop offset="100%" stop-color="var(--ef-wall-b)"/>
      </linearGradient>
      <linearGradient id="ef-heat-fade" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0%" stop-color="var(--ef-heat)" stop-opacity="0.95"/>
        <stop offset="100%" stop-color="var(--ef-heat)" stop-opacity="0.12"/>
      </linearGradient>
      ${roomGrads}
    </defs>
    <!-- Ground contact shadow & small evergreen hedge anchoring house on left -->
    <ellipse cx="57" cy="73.2" rx="48" ry="1.8" fill="#000000" opacity="0.16"/>
    <ellipse cx="14.5" cy="68.5" rx="4.8" ry="4" fill="#15803d" opacity="0.72"/>
    <ellipse cx="11.5" cy="69.5" rx="3.5" ry="3" fill="#22c55e" opacity="0.75"/>
    <!-- Brick chimney with mortar joints, flashing, stone cap & animated smoke puffs -->
    ${chimneySmoke}
    <rect x="27" y="6.5" width="9" height="14.5" rx="0.8" fill="#9a3412" stroke="var(--ef-stroke)" stroke-width="0.85"/>
    <line x1="27" y1="10.5" x2="36" y2="10.5" stroke="#fed7aa" stroke-width="0.5" opacity="0.45"/>
    <line x1="27" y1="14.5" x2="36" y2="14.5" stroke="#fed7aa" stroke-width="0.5" opacity="0.45"/>
    <rect x="25.5" y="5" width="12" height="2.4" rx="0.7" fill="var(--ef-stroke)"/>
    <!-- Interlocking slate roof with staggered tile courses -->
    <polygon points="13,27 57,5 101,27" fill="url(#ef-roof-g)" stroke="var(--ef-stroke)" stroke-width="1.1" stroke-linejoin="round"/>
    <line x1="34" y1="16.5" x2="80" y2="16.5" stroke="#cbd5e1" stroke-width="0.65" stroke-dasharray="4 2" opacity="0.42"/>
    <line x1="23" y1="21.8" x2="91" y2="21.8" stroke="#cbd5e1" stroke-width="0.65" stroke-dasharray="4 2" opacity="0.42"/>
    <!-- Cutaway attic gable, king-post timber truss & quilted fiberglass wool insulation -->
    <polygon points="22.5,26.5 57,10.5 91.5,26.5" fill="var(--ef-wall)" opacity="0.92"/>
    <line x1="57" y1="10.5" x2="57" y2="26.5" stroke="#92400e" stroke-width="1.4" opacity="0.72"/>
    <path d="M 44 21.5 L 57 16 L 70 21.5" fill="none" stroke="#92400e" stroke-width="1" opacity="0.5"/>
    ${atticFan}
    <path d="M 23.5 26 Q 28 21.2 32.5 26 Q 37 21.2 41.5 26 Q 46 21.2 50.5 26 Q 55 21.2 59.5 26 Q 64 21.2 68.5 26 Q 73 21.2 77.5 26 Q 82 21.2 86.5 26 L 90.5 26 Z" fill="url(#ef-wool-g)" stroke="#d97706" stroke-width="0.85" opacity="0.92"/>
    <!-- Eaves fascia, copper soffit & rainwater downpipe -->
    <path d="M 9.5 28 L 57 4.2 L 104.5 28" fill="none" stroke="var(--ef-stroke)" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="95.5" y="27.5" width="2.2" height="42.5" rx="0.8" fill="var(--ef-stroke)" opacity="0.65"/>
    <!-- Double-walled insulated masonry envelope -->
    <rect x="19" y="27" width="76" height="43" rx="1.2" fill="url(#ef-facade-g)" stroke="var(--ef-stroke)" stroke-width="1.2"/>
    <rect x="21.5" y="28.5" width="71" height="40.5" fill="none" stroke="var(--ef-stroke)" stroke-width="0.6" opacity="0.35"/>
    ${roomsSvg}
    <!-- Inter-floor concrete/timber slab & central partition wall -->
    <rect x="21.5" y="47" width="71" height="2" fill="#92400e" opacity="0.6"/>
    <rect x="56" y="28.5" width="2" height="40.5" fill="var(--ef-stroke)" opacity="0.5"/>
    <!-- Stone foundation plinth flush on floor -->
    <rect x="14.5" y="70" width="85" height="4" rx="0.9" fill="var(--ef-stroke)"/>
    <line x1="16" y1="71.2" x2="98" y2="71.2" stroke="#ffffff" stroke-width="0.55" opacity="0.28"/>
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

// Full-width neighbourhood behind the title: hills, round trees and drifting clouds; in frosty
// weather (outdoor ≤ 2 °C) the hills turn white and snowflakes fall. Stars show in the dark theme.
export const outdoorBackdropSvg = (model, { animate = true } = {}) => {
  const frost = model.outdoorTempNow !== null && model.outdoorTempNow !== undefined && model.outdoorTempNow <= 2;
  const tree = (x, r) =>
    `<path d="M${x} 76v-${r + 4}" stroke="var(--ef-trunk)" stroke-width="1.6"/><circle cx="${x}" cy="${72 - r * 1.6}" r="${r}" fill="var(--ef-tree)"/>`;
  const stars = [
    [130, 5],
    [204, 9],
    [272, 3],
    [336, 8],
    [398, 4],
    [446, 10],
  ]
    .map(([x, y], i) => `<circle class="${animate ? `ef-star${i % 2 ? " d2" : ""}` : ""}" cx="${x}" cy="${y}" r="${i % 3 ? 0.8 : 1.1}"/>`)
    .join("");
  const flakes = frost
    ? `<g fill="#fff">${[
        [300, 4],
        [340, 18],
        [380, 8],
        [420, 26],
        [455, 12],
        [500, 2],
        [560, 20],
        [590, 6],
      ]
        .map(([x, y], i) => `<circle class="${animate ? `ef-flake f${i % 3}` : ""}" cx="${x}" cy="${y}" r="${i % 2 ? 1 : 1.4}"/>`)
        .join("")}</g>`
    : "";
  return `<svg class="bg" viewBox="0 0 600 82" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
    <g class="ef-stars" fill="#fff">${stars}</g>
    <g fill="var(--ef-cloud)"><g transform="translate(300 3) scale(.6)"><path class="${animate ? "ef-cloud" : ""}" d="M0 10a6 6 0 0 1 5-9 9 9 0 0 1 16 1 6 6 0 0 1 7 8Z"/></g><g transform="translate(406 2) scale(.8)"><path class="${animate ? "ef-cloud d2" : ""}" d="M0 6a4 4 0 0 1 3-6 6 6 0 0 1 11 1 4 4 0 0 1 5 5Z"/></g></g>
    <path d="M0 68q80-18 170-6t170-8 150 4 110-2v26H0Z" fill="${frost ? "var(--ef-snow)" : "var(--ef-hill1)"}"/>
    <g>${tree(220, 6)}${tree(232, 4.5)}${tree(352, 7)}${tree(420, 5)}${tree(432, 6.5)}</g>
    <path d="M0 74q100-8 200-1t200-3 200 2v10H0Z" fill="${frost ? "var(--ef-snow2)" : "var(--ef-hill2)"}"/>
    ${flakes}
  </svg>`;
};
