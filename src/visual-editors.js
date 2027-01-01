// ---------------------------------------------------------------------------
// Visual editors (ha-form)
// ---------------------------------------------------------------------------
import { LANGUAGES } from "./core.js";
import {
  DEFAULT_CRIT_RATE,
  DEFAULT_HISTORY_DAYS,
  DEFAULT_MIN_DELTA_T,
  DEFAULT_MIN_SEGMENT_HOURS,
  DEFAULT_WARN_RATE,
  MIN_HISTORY_DAYS,
} from "./efficiency-math.js";
import { lang, t } from "./helpers.js";

export class HomeEfficiencyEditorBase extends HTMLElement {
  static defaults() {
    return {
      min_delta_t: DEFAULT_MIN_DELTA_T,
      min_segment_hours: DEFAULT_MIN_SEGMENT_HOURS,
      history_days: DEFAULT_HISTORY_DAYS,
      min_rooms: 0,
      min_days: 0,
      warning_rate: DEFAULT_WARN_RATE,
      critical_rate: DEFAULT_CRIT_RATE,
      show_history: true,
      animations: true,
      compact: false,
      illustration_theme: "auto",
      language: "",
    };
  }

  setConfig(config) {
    this._config = { ...config };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  _tr(k) {
    return t(this._hass, this._config, k);
  }

  _flatten(config) {
    return { ...this.constructor.defaults(), ...config };
  }

  _unflatten(raw) {
    const defaults = this.constructor.defaults();
    const out = { ...raw };
    for (const [k, v] of Object.entries(out)) {
      if (v === "" || v === undefined || v === null || (k in defaults && v === defaults[k])) delete out[k];
    }
    return out;
  }

  _schema() {
    const tr = (k) => this._tr(k);
    return [
      { name: "name", selector: { text: {} } },
      { name: "outdoor_temperature", selector: { entity: { domain: "sensor" } } },
      { name: "weather_entity", selector: { entity: { domain: "weather" } } },
      { name: "heating_active", selector: { entity: { domain: ["binary_sensor", "switch", "climate"] } } },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "min_delta_t", selector: { number: { min: 1, max: 20, step: 0.5, mode: "box" } } },
          { name: "min_segment_hours", selector: { number: { min: 0.5, max: 12, step: 0.5, mode: "box" } } },
          { name: "history_days", selector: { number: { min: MIN_HISTORY_DAYS, max: DEFAULT_HISTORY_DAYS, step: 1, mode: "box" } } },
          { name: "min_rooms", selector: { number: { min: 0, max: 30, step: 1, mode: "box" } } },
          { name: "min_days", selector: { number: { min: 0, max: DEFAULT_HISTORY_DAYS, step: 1, mode: "box" } } },
          { name: "warning_rate", selector: { number: { min: 0.05, max: 2, step: 0.05, mode: "box" } } },
          { name: "critical_rate", selector: { number: { min: 0.1, max: 3, step: 0.05, mode: "box" } } },
        ],
      },
      {
        type: "expandable",
        name: "",
        flatten: true,
        title: tr("ed_appearance"),
        icon: "mdi:palette",
        schema: [
          { name: "icon", selector: { icon: {} } },
          ...this._extraAppearance(),
          { name: "illustration_theme", selector: { select: { mode: "dropdown", options: ["auto", "day", "night"].map((v) => ({ value: v, label: tr(`theme_${v}`) })) } } },
          {
            name: "language",
            selector: { select: { mode: "dropdown", options: [{ value: "", label: tr("lang_auto") }, ...LANGUAGES.map(([value, label]) => ({ value, label }))] } },
          },
        ],
      },
    ];
  }

  _extraAppearance() {
    return [
      {
        type: "grid",
        name: "",
        schema: ["show_history", "animations", "compact"].map((name) => ({ name, selector: { boolean: {} } })),
      },
    ];
  }

  _render() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.addEventListener("value-changed", (ev) => {
        ev.stopPropagation();
        const config = this._unflatten(ev.detail.value || {});
        this._config = config;
        this._dataFor = config;
        this._form.data = this._flatten(config);
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
      });
      this.appendChild(this._form);
    }
    this._form.hass = this._hass;
    if (this._dataFor !== this._config) {
      this._dataFor = this._config;
      this._form.data = this._flatten(this._config);
    }
    const schema = this._schema();
    const key = JSON.stringify([lang(this._hass, this._config), schema]);
    if (this._schemaKey !== key) {
      this._schemaKey = key;
      this._form.computeLabel = (s) => (this._tr(`ed_${s.name}`) !== `ed_${s.name}` ? this._tr(`ed_${s.name}`) : this._tr(s.name));
      this._form.computeHelper = (s) => {
        const hk = `ed_${s.name}_helper`;
        const v = this._tr(hk);
        return v !== hk ? v : undefined;
      };
      this._form.schema = schema;
    }
  }
}

export class HomeEfficiencyCardEditor extends HomeEfficiencyEditorBase {}

export class HomeEfficiencyMiniCardEditor extends HomeEfficiencyEditorBase {
  static defaults() {
    return { ...HomeEfficiencyEditorBase.defaults(), zoom: true };
  }

  _extraAppearance() {
    return [
      {
        type: "grid",
        name: "",
        schema: ["zoom", "show_history", "animations"].map((name) => ({ name, selector: { boolean: {} } })),
      },
    ];
  }
}
