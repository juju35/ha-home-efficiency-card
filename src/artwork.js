// ---------------------------------------------------------------------------
// SVG illustrations: architectural house thermal cutaway with tiled roof, wool insulation & interiors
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
      const op = rm ? "0.36" : "0.18";
      const isWeak = rm && (rm.status === "crit" || rm.status === "warn");

      let furn = "";
      if (r.kind === "sofa") {
        furn = `<rect x="${r.x + 15}" y="${r.y + 12}" width="15" height="5" rx="1.5" fill="var(--ef-stroke)" opacity="0.32"/>
                <rect x="${r.x + 16}" y="${r.y + 10}" width="13" height="3" rx="1" fill="var(--ef-stroke)" opacity="0.22"/>
                <circle cx="${r.x + 12}" cy="${r.y + 8}" r="2.2" fill="#fbbf24" opacity="0.45"/>`;
      } else if (r.kind === "bed") {
        furn = `<rect x="${r.x + 14}" y="${r.y + 11.5}" width="17" height="5" rx="1.2" fill="var(--ef-stroke)" opacity="0.32"/>
                <rect x="${r.x + 15}" y="${r.y + 10}" width="4.5" height="2.2" rx="0.8" fill="#ffffff" opacity="0.65"/>`;
      } else if (r.kind === "desk") {
        furn = `<path d="M${r.x + 4} ${r.y + 17} v-6 h13 v6" fill="none" stroke="var(--ef-stroke)" stroke-width="1.2" opacity="0.35"/>
                <rect x="${r.x + 7}" y="${r.y + 6.5}" width="7" height="4.2" rx="0.7" fill="#38bdf8" opacity="0.5"/>`;
      } else {
        furn = `<rect x="${r.x + 5}" y="${r.y + 10.5}" width="12" height="6.5" rx="1" fill="var(--ef-stroke)" opacity="0.32"/>
                <path d="M${r.x + 7} ${r.y + 11.5} v4.5 M${r.x + 10} ${r.y + 11.5} v4.5 M${r.x + 13} ${r.y + 11.5} v4.5 M${r.x + 15.5} ${r.y + 11.5} v4.5" stroke="#ffffff" stroke-width="0.6" opacity="0.45"/>`;
      }

      return `
        <rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="1.2" fill="var(--ef-house)"/>
        <rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="1.2" fill="${fill}" opacity="${op}"/>
        ${furn}
        <!-- Glazed window with sill and glass diagonal -->
        <rect x="${r.winX}" y="${r.y + 3}" width="9.5" height="8.5" rx="1" fill="#e0f2fe" stroke="var(--ef-stroke)" stroke-width="0.85"/>
        <polygon points="${r.winX + 1},${r.y + 4} ${r.winX + 6},${r.y + 4} ${r.winX + 2},${r.y + 10.5} ${r.winX + 1},${r.y + 10.5}" fill="#ffffff" opacity="0.65"/>
        <line x1="${r.winX + 4.75}" y1="${r.y + 3}" x2="${r.winX + 4.75}" y2="${r.y + 11.5}" stroke="var(--ef-stroke)" stroke-width="0.7"/>
        <line x1="${r.winX - 1}" y1="${r.y + 12}" x2="${r.winX + 10.5}" y2="${r.y + 12}" stroke="var(--ef-stroke)" stroke-width="1"/>
        ${isWeak ? `<circle cx="${r.x + r.w - 4}" cy="${r.y + 4.2}" r="2.1" fill="${fill}"/>` : ""}
      `;
    })
    .join("");

  const waves =
    animate && (model.measuringNow || model.status === "crit" || model.status === "warn")
      ? `
      <g class="ef-waves">
        <path d="M 102 39 Q 108 33 103 27" fill="none" stroke="url(#ef-heat-fade)" stroke-width="2" stroke-linecap="round" class="ef-w1"/>
        <path d="M 110 42 Q 116 36 111 30" fill="none" stroke="url(#ef-heat-fade)" stroke-width="1.8" stroke-linecap="round" class="ef-w2"/>
        <path d="M 102 58 Q 109 52 104 46" fill="none" stroke="url(#ef-heat-fade)" stroke-width="2" stroke-linecap="round" class="ef-w1"/>
        <path d="M 110 61 Q 117 55 112 49" fill="none" stroke="url(#ef-heat-fade)" stroke-width="1.7" stroke-linecap="round" class="ef-w2"/>
      </g>
    `
      : "";

  return `<svg class="art-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true">
    <defs>
      <linearGradient id="ef-roof-g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#64748b"/>
        <stop offset="100%" stop-color="#334155"/>
      </linearGradient>
      <linearGradient id="ef-facade-g" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="var(--ef-house)"/>
        <stop offset="100%" stop-color="var(--ef-wall-b)"/>
      </linearGradient>
      <linearGradient id="ef-heat-fade" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0%" stop-color="var(--ef-heat)" stop-opacity="0.95"/>
        <stop offset="100%" stop-color="var(--ef-heat)" stop-opacity="0.18"/>
      </linearGradient>
    </defs>
    <!-- Brick chimney with stone cap -->
    <rect x="27" y="7" width="9" height="14" rx="1" fill="#9a3412" stroke="var(--ef-stroke)" stroke-width="0.9"/>
    <line x1="27" y1="11" x2="36" y2="11" stroke="#fed7aa" stroke-width="0.5" opacity="0.45"/>
    <line x1="27" y1="15" x2="36" y2="15" stroke="#fed7aa" stroke-width="0.5" opacity="0.45"/>
    <rect x="25.5" y="5.5" width="12" height="2.6" rx="0.8" fill="var(--ef-stroke)"/>
    <!-- Slate roof with tile courses, truss & mineral wool insulation -->
    <polygon points="14,27 57,5.5 100,27" fill="url(#ef-roof-g)" stroke="var(--ef-stroke)" stroke-width="1.1" stroke-linejoin="round"/>
    <line x1="34" y1="17" x2="80" y2="17" stroke="#94a3b8" stroke-width="0.6" opacity="0.45"/>
    <line x1="24" y1="22" x2="90" y2="22" stroke="#94a3b8" stroke-width="0.6" opacity="0.45"/>
    <!-- Cutaway attic triangle + wooden rafters + golden wool blanket -->
    <polygon points="22,26 57,10.5 92,26" fill="var(--ef-wall)" opacity="0.88"/>
    <line x1="57" y1="10.5" x2="57" y2="26" stroke="#92400e" stroke-width="1.4" opacity="0.65"/>
    <path d="M 23 25.5 Q 28 20.5 33 25.5 Q 38 20.5 43 25.5 Q 48 20.5 53 25.5 Q 58 20.5 63 25.5 Q 68 20.5 73 25.5 Q 78 20.5 83 25.5 Q 88 21.5 91 25.5" fill="#fde68a" stroke="#d97706" stroke-width="1.1" opacity="0.9"/>
    <!-- Eaves & rainwater gutter -->
    <path d="M 10 28 L 57 4.5 L 104 28" fill="none" stroke="var(--ef-stroke)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="96" y="28" width="2.2" height="42" fill="var(--ef-stroke)" opacity="0.6"/>
    <!-- Exterior insulated walls & inter-floor timber slab -->
    <rect x="19" y="27" width="76" height="43" rx="1.2" fill="url(#ef-facade-g)" stroke="var(--ef-stroke)" stroke-width="1.2"/>
    ${roomsSvg}
    <rect x="20" y="47" width="74" height="2" fill="#92400e" opacity="0.55"/>
    <rect x="56" y="28" width="2" height="41" fill="var(--ef-stroke)" opacity="0.45"/>
    <!-- Stone foundation plinth flush on ground -->
    <rect x="14" y="70" width="86" height="4" rx="1" fill="var(--ef-stroke)"/>
    <line x1="15" y1="71" x2="99" y2="71" stroke="#ffffff" stroke-width="0.6" opacity="0.25"/>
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
