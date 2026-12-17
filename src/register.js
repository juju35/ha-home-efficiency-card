// ---------------------------------------------------------------------------
// Registration
// ---------------------------------------------------------------------------
import { pickerDefine } from "./card-picker.js";
import { HomeEfficiencyCard, HomeEfficiencyMiniCard } from "./cards.js";
import { VERSION } from "./core.js";
import { HomeEfficiencyCardEditor, HomeEfficiencyMiniCardEditor } from "./visual-editors.js";

export const define = (name, cls) => {
  if (!customElements.get(name)) pickerDefine(name, cls);
};

define("home-efficiency-card", HomeEfficiencyCard);
define("home-efficiency-mini-card", HomeEfficiencyMiniCard);
define("home-efficiency-card-editor", HomeEfficiencyCardEditor);
define("home-efficiency-mini-card-editor", HomeEfficiencyMiniCardEditor);

window.customCards = window.customCards || [];
for (const card of [
  {
    type: "home-efficiency-card",
    name: "Home Efficiency Card",
    description: "Compares room cooling rates with heating off under similar weather to rank insulation performance.",
  },
  {
    type: "home-efficiency-mini-card",
    name: "Home Efficiency Mini Card",
    description: "Compact thermal grade ring, average cooling rate, best/weakest room and zoom to the full card.",
  },
]) {
  if (!window.customCards.some((c) => c.type === card.type)) {
    window.customCards.push({ ...card, preview: true, documentationURL: "https://github.com/juju35/ha-home-efficiency-card" });
  }
}

console.info(`%c HOME-EFFICIENCY-CARD %c v${VERSION} `, "color: white; background: #0284c7; font-weight: 700;", "color: #0284c7; background: white; font-weight: 700;");
