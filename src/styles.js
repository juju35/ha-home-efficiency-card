// ---------------------------------------------------------------------------
// Styles (ha-* family charter: 90px illustrated header, tinted tiles, room comparison bars)
// ---------------------------------------------------------------------------

export const STYLE = `
  :host {
    --ef-accent: #0284c7;
    --ef-ok: var(--success-color, #2e9e5b);
    --ef-warn: var(--warning-color, #d97706);
    --ef-crit: var(--error-color, #dc2626);
    --ef-measuring: #0ea5e9;
    --ef-idle: var(--secondary-text-color, #9e9e9e);
    --ef-tile: var(--secondary-background-color, rgba(127,127,127,.08));
    --ef-track: color-mix(in srgb, var(--primary-text-color) 12%, transparent);
    --ef-wall: #cfe6f6;
    --ef-wall-b: #f1f5ee;
    --ef-floor: #93a77f;
    --ef-hill1: #d5e5c6;
    --ef-hill2: #bcd6a4;
    --ef-tree: #9cc08f;
    --ef-trunk: #9c7b5c;
    --ef-cloud: #ffffff;
    --ef-snow: #f4f8fb;
    --ef-snow2: #e6eef4;
    --ef-house: #ffffff;
    --ef-roof: #64748b;
    --ef-room: #cbd5e1;
    --ef-stroke: #475569;
    --ef-heat: #f97316;
    display: block;
    min-width: 0;
  }
  ha-card { overflow: hidden; container-type: inline-size; container-name: ef-card; position: relative; }
  .icon { width: 18px; height: 18px; fill: currentColor; flex: none; }
  button:focus-visible, [role="button"]:focus-visible { outline: 2px solid var(--primary-color, var(--ef-accent)); outline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) { *, *::before, *::after { transition: none !important; animation: none !important; } }

  .ok { --c: var(--ef-ok); }
  .warn { --c: var(--ef-warn); }
  .crit { --c: var(--ef-crit); }
  .measuring { --c: var(--ef-measuring); }
  .no_data { --c: var(--ef-idle); }
  .ink { color: color-mix(in srgb, var(--c) 68%, var(--primary-text-color)); }

  .hdr { position: relative; height: 90px; overflow: hidden; background: linear-gradient(180deg, var(--ef-wall) 0%, var(--ef-wall-b) 100%); }
  .hdr::before {
    content: ""; position: absolute; inset: 0 0 8px 42%; pointer-events: none;
    background: radial-gradient(ellipse at 90% 18%, rgba(251,191,36,.16) 0%, transparent 65%);
  }
  .hdr.night::before { background: radial-gradient(ellipse at 90% 18%, rgba(148,163,184,.12) 0%, transparent 65%); }
  .hdr.night {
    --ef-wall: #131c2b;
    --ef-wall-b: #222a33;
    --ef-floor: #2f3a33;
    --ef-hill1: #24312d;
    --ef-hill2: #1e2a24;
    --ef-tree: #1b2722;
    --ef-trunk: #2c2620;
    --ef-cloud: #3c4a5a;
    --ef-snow: #3d4a56;
    --ef-snow2: #34404b;
    --ef-house: #212c38;
    --ef-roof: #334155;
    --ef-room: #475569;
    --ef-stroke: #64748b;
    --ef-halo: rgba(0,0,0,.65);
  }
  .hdr .bg { position: absolute; left: 0; top: 0; width: 100%; height: 82px; }
  .hdr .ef-stars { display: none; }
  .hdr.night .ef-stars { display: inline; }
  .ef-cloud { animation: ef-cloud 4s ease-in-out infinite; }
  .ef-cloud.d2 { animation-delay: -2s; }
  .ef-star { animation: ef-twinkle-star 2s ease-in-out infinite; }
  .ef-star.d2 { animation-delay: -1s; }
  .ef-flake { animation: ef-snow 4s linear infinite; }
  .ef-flake.f1 { animation-delay: -1.33s; }
  .ef-flake.f2 { animation-delay: -2.67s; }
  @keyframes ef-cloud { 0%, 100% { transform: translateX(-12px); } 50% { transform: translateX(12px); } }
  @keyframes ef-twinkle-star { 0%, 100% { opacity: .25; } 50% { opacity: 1; } }
  @keyframes ef-snow { 0% { opacity: 0; transform: translate(0, -4px); } 15% { opacity: .95; } 100% { opacity: 0; transform: translate(-8px, 60px); } }
  .hdr .ground {
    position: absolute; left: 0; right: 0; bottom: 0; height: 8px;
    background: repeating-linear-gradient(90deg, var(--ef-floor) 0 26px, color-mix(in srgb, var(--ef-stroke) 22%, var(--ef-floor)) 26px 27px);
    box-shadow: inset 0 1.5px 0 rgba(255,255,255,.3);
  }
  .hdr .scene { position: absolute; right: 8px; bottom: 8px; filter: drop-shadow(0 2px 3px rgba(0,0,0,.18)); }
  .hdr .scene.clickable { cursor: pointer; }
  .hdr .art-svg { display: block; }
  .hdr .head { position: absolute; left: 14px; top: 10px; right: 144px; display: flex; align-items: flex-start; gap: 12px; min-width: 0; pointer-events: none; }
  .hdr.has-btn .scene { right: 48px; }
  .hdr.has-btn .head { right: 184px; }
  .hdr .head > .badge-icon { margin-top: 4px; pointer-events: auto; }
  .hdr .titles { flex: 1 1 auto; padding-top: 4px; }
  @container ef-card (max-width: 280px) {
    .hdr .scene { opacity: .35; right: -16px; }
    .hdr .head { right: 14px; }
  }

  .badge-icon {
    width: 40px; height: 40px; border-radius: 50%; flex: none; display: grid; place-items: center;
    background: color-mix(in srgb, var(--c) 18%, var(--card-background-color, #fff));
  }
  .badge-icon.clickable { cursor: pointer; }
  .badge-icon .icon { width: 22px; height: 22px; fill: color-mix(in srgb, var(--c) 75%, var(--primary-text-color)); }
  .badge-icon ha-icon { --mdc-icon-size: 22px; color: color-mix(in srgb, var(--c) 75%, var(--primary-text-color)); }
  .titles { min-width: 0; display: flex; flex-direction: column; }
  .name { font-size: 16px; font-weight: 700; line-height: 20px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: 0 0 6px var(--ef-halo, rgba(255,255,255,.75)); }
  .sub { font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: 0 0 6px var(--ef-halo, rgba(255,255,255,.75)); }

  .pill {
    flex: none; margin-left: auto; display: inline-flex; align-items: center; gap: 6px;
    padding: 3px 9px; border-radius: 999px; font-size: 12px; font-weight: 600; line-height: 16px;
    background: color-mix(in srgb, var(--c) 15%, var(--card-background-color, #fff));
    border: 1px solid color-mix(in srgb, var(--c) 28%, transparent); white-space: nowrap;
  }
  .pill .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--c); flex: none; }
  .crit .pill .dot, .measuring .pill .dot { animation: ef-blink 1.4s ease-in-out infinite; }
  .trow { display: flex; align-items: flex-start; gap: 10px; min-width: 0; }
  .trow > .name { flex: 0 1 auto; min-width: 0; }
  .trow > .pill { margin-top: -2px; }
  .pill .ink { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  [data-wrap] .trow { display: contents; }
  [data-wrap] .trow > .pill { order: 9; align-self: flex-start; max-width: 100%; box-sizing: border-box; margin: 3px 0 0; }
  [data-dot] .pill .ink { display: none; }
  [data-dot] .pill { padding: 4px 6px; }
  @container ef-card (max-width: 200px) { .pill .ink { display: none; } .pill { padding: 4px 6px; } }

  .rbtn {
    position: absolute; top: 8px; right: 10px; width: 34px; height: 34px; border-radius: 50%;
    border: 1px solid var(--divider-color, rgba(127,127,127,.3));
    background: color-mix(in srgb, var(--card-background-color, #fff) 72%, transparent);
    color: var(--secondary-text-color); display: grid; place-items: center; cursor: pointer; padding: 0;
  }
  .rbtn .icon { width: 17px; height: 17px; }
  .rbtn:hover { color: var(--primary-text-color); }

  .ef-w1 { animation: ef-drift 2s ease-out infinite; }
  .ef-w2 { animation: ef-drift 2s ease-out -.65s infinite; }
  .ef-w3 { animation: ef-drift 2s ease-out -1.3s infinite; }
  .ef-fan { transform-box: fill-box; transform-origin: center; animation: ef-spin 2s linear infinite; }
  .ef-smoke { animation: ef-smoke 2s ease-out infinite; }
  .ef-smoke.d2 { animation-delay: -1s; }
  .ef-rad-heat { animation: ef-rise 2s ease-out infinite; }
  .ef-therm { animation: ef-glow 2s ease-in-out infinite; }
  .ef-leak-ping { transform-box: fill-box; transform-origin: center; animation: ef-ping 2s ease-out infinite; }
  @keyframes ef-drift { 0% { opacity: 0; transform: translate(0, 3px); } 35% { opacity: .95; } 100% { opacity: 0; transform: translate(7px, -6px); } }
  @keyframes ef-spin { to { transform: rotate(360deg); } }
  @keyframes ef-smoke { 0% { opacity: 0; transform: translate(0, 3px) scale(.65); } 35% { opacity: .78; } 100% { opacity: 0; transform: translate(6px, -9px) scale(1.35); } }
  @keyframes ef-rise { 0% { opacity: 0; transform: translateY(3px); } 40% { opacity: .88; } 100% { opacity: 0; transform: translateY(-6px); } }
  @keyframes ef-glow { 0%, 100% { opacity: .45; } 50% { opacity: 1; } }
  @keyframes ef-ping { 0% { opacity: .85; transform: scale(.8); } 80%, 100% { opacity: 0; transform: scale(2.6); } }
  @keyframes ef-blink { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }

  .body { padding: 12px 14px 14px; display: flex; flex-direction: column; gap: 10px; }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  @container ef-card (max-width: 300px) { .grid { grid-template-columns: 1fr; } }

  .tile { padding: 10px 12px; border-radius: 10px; background: var(--ef-tile); min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .tile.clickable { cursor: pointer; }
  .tile.hl { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c) 45%, transparent); }
  .tile .lbl { font-size: 11px; font-weight: 600; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tile.hl .lbl { color: var(--ink, color-mix(in srgb, var(--c) 72%, var(--primary-text-color))); }
  .tile .val { font-size: 18px; font-weight: 700; line-height: 22px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tile .note { font-size: 11px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  .list-box { padding: 10px 12px; border-radius: 10px; background: var(--ef-tile); display: flex; flex-direction: column; gap: 8px; }
  .sec-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 11px; font-weight: 600; color: var(--secondary-text-color); }
  .sec-head strong { color: var(--primary-text-color); }
  .rm-row { display: grid; grid-template-columns: minmax(80px, 1.1fr) minmax(60px, 1.3fr) auto; align-items: center; gap: 8px; font-size: 12px; }
  .rm-row.clickable { cursor: pointer; }
  .rm-name { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .rm-row:not(.why) > .rm-name { display: flex; align-items: baseline; gap: 6px; }
  .rm-name > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .rm-name > small { flex: none; font-size: 11px; font-weight: 400; color: var(--secondary-text-color); }
  .rm-bar { height: 7px; border-radius: 999px; background: var(--ef-track); overflow: hidden; }
  .rm-fill { height: 100%; border-radius: 999px; transition: width .25s ease; }
  .rm-fill.ok { background: var(--ef-ok); }
  .rm-fill.warn { background: var(--ef-warn); }
  .rm-fill.crit { background: var(--ef-crit); }
  .rm-fill.no_data, .rm-fill.idle { background: var(--ef-idle); }
  .rm-rate { font-weight: 700; font-size: 12px; text-align: right; white-space: nowrap; }

  /* Why a room has no result: its row is a button, its causes unfold under it. */
  .rm-row.why { all: unset; box-sizing: border-box; cursor: pointer; display: grid; grid-template-columns: minmax(80px, 1.1fr) minmax(60px, 1.3fr) auto; align-items: center; gap: 8px; font-size: 12px; min-height: 28px; margin: -6px 0; border-radius: 6px; }
  .all { font: inherit; font-size: 12px; font-weight: 600; min-height: 44px; border: 1px solid color-mix(in srgb, var(--primary-text-color, #212121) 20%, transparent); border-radius: 22px; background: none; color: var(--primary-text-color); cursor: pointer; }
  .all:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
  .rm-row.why:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
  .why .rm-rate { display: inline-flex; align-items: center; gap: 2px; }
  .why .icon { width: 16px; height: 16px; fill: currentColor; transition: transform .2s ease; }
  .why[aria-expanded="true"] .icon { transform: rotate(90deg); }
  .why-box { padding: 8px 10px; border-radius: 8px; background: var(--card-background-color, #fff); display: flex; flex-direction: column; gap: 6px; }
  .why-row { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(40px, 1fr) minmax(44px, auto); align-items: center; gap: 8px; font-size: 12px; }
  .why-row > span:only-child { grid-column: 1 / -1; }
  .why-row b { text-align: right; white-space: nowrap; }
  .why-bar { height: 5px; border-radius: 999px; background: var(--ef-track); overflow: hidden; }
  .why-bar > div { height: 100%; border-radius: 999px; background: var(--ef-idle); }
  @container ef-card (max-width: 300px) { .rm-row, .rm-row.why { grid-template-columns: minmax(0, 1fr) 28px auto; gap: 6px; } }
  @container ef-card (max-width: 300px) { .why-row { grid-template-columns: minmax(0, 1fr) auto; } .why-bar { display: none; } }

  .strip { padding: 10px 12px; border-radius: 10px; background: var(--ef-tile); }
  .strip-head { display: flex; justify-content: space-between; gap: 8px; font-size: 11px; font-weight: 600; color: var(--secondary-text-color); margin-bottom: 8px; }
  .strip-head strong { color: var(--primary-text-color); }
  .dots { display: grid; grid-template-columns: repeat(var(--days, 30), minmax(0, 1fr)); gap: 3px; align-items: center; justify-items: center; height: 16px; }
  .day-dot { width: 100%; max-width: 9px; aspect-ratio: 1; border-radius: 50%; background: var(--ef-track); }
  .day-dot.hit { background: var(--ef-accent); transform: scale(1.25); }
  .day-dot.now { box-shadow: 0 0 0 2px color-mix(in srgb, var(--ef-measuring) 40%, transparent); background: var(--ef-measuring); transform: scale(1.35); }
  .day-dot.today:not(.hit):not(.now) { background: color-mix(in srgb, var(--primary-text-color) 28%, transparent); }
  .strip-ax { display: flex; justify-content: space-between; font-size: 10px; color: var(--secondary-text-color); margin-top: 6px; }

  .mini-row { display: flex; align-items: center; gap: 10px; padding: 10px 12px; min-width: 0; }
  .ring-wrap { position: relative; width: 40px; height: 40px; flex: none; display: grid; place-items: center; }
  .ring-wrap.clickable { cursor: pointer; }
  .ring-svg { transform: rotate(-90deg); display: block; }
  .ring-track { fill: none; stroke: var(--ef-track); stroke-width: 4; }
  .ring-val { fill: none; stroke: var(--c); stroke-width: 4; stroke-linecap: round; transition: stroke-dasharray .3s ease; }
  .ring-pct { position: absolute; font-size: 11px; font-weight: 700; }
  .mini-info { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .mini-top { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .mini-name { font-size: 14px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .mini-sub { font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .mini-acts { display: flex; align-items: center; gap: 6px; flex: none; }
  .mini-acts .rbtn { position: static; width: 32px; height: 32px; flex: none; }

  .stack { display: grid; grid-template-rows: minmax(0, 1fr); }
  .stack > * { grid-area: 1 / 1; min-width: 0; }
  .veil { position: relative; background: color-mix(in srgb, var(--card-background-color, #fff) 55%, transparent); z-index: 2; }
  .popup { position: relative; align-self: start; z-index: 3; background: var(--card-background-color, #fff); border-radius: 12px; box-shadow: 0 8px 28px rgba(0,0,0,.18); overflow: hidden; }
`;
