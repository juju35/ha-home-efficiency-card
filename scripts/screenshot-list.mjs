// README screenshots (PNG) and animations (GIF) rendered by scripts/screenshots.mjs into screenshots/.
import { baseConfig, efficientConfig, whyConfig } from "./mock-states.mjs";

const pair = (base, other = "dark") => [
  { ...base, theme: other === "dark" ? "light" : "dark" },
  { ...base, file: `${base.file}-${other}`, theme: other === "dark" ? "dark" : "light" },
];

export const shots = [
  ...pair({ file: "card", type: "home-efficiency-card", width: 460, config: baseConfig }),
  ...pair({ file: "card-ok", type: "home-efficiency-card", width: 460, config: efficientConfig }),
  ...pair({ file: "card-why", type: "home-efficiency-card", width: 460, config: whyConfig, clicks: ['[data-act="why"]'] }),
  ...pair({ file: "card-narrow", type: "home-efficiency-card", width: 238, config: baseConfig }),
  ...pair({ file: "mini-card", type: "home-efficiency-mini-card", width: 380, config: baseConfig }),
  ...pair({ file: "mini-card-zoom", type: "home-efficiency-mini-card", width: 460, config: baseConfig, clicks: ["[data-zoom]"] }),
];

export const gifs = [
  ...pair({ file: "measuring", type: "home-efficiency-card", width: 460, config: baseConfig, scene: true }),
];
