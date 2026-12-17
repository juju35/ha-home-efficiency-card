import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./load.mjs";

const {
  STRINGS,
  LANGUAGES,
  computeEfficiencyModel,
  discoverEfficiencyRooms,
  houseThermalArtSvg,
  ringGaugeSvg,
  HomeEfficiencyCard,
  HomeEfficiencyMiniCard,
  HomeEfficiencyCardEditor,
  HomeEfficiencyMiniCardEditor,
} = load();

const HOUR = 3600000;
const DAY = 86400000;
const NOW = Date.UTC(2026, 1, 18, 8, 0, 0);
const st = (state, attrs = {}) => ({ state: String(state), attributes: attrs, last_updated: new Date(NOW).toISOString() });
const hassOf = (states = {}, extra = {}) => ({
  states,
  language: "en",
  locale: { language: "en" },
  config: { currency: "€" },
  themes: { darkMode: false },
  ...extra,
});
const plain = (v) => JSON.parse(JSON.stringify(v));
const placeholders = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

test("all 22 languages are present with identical keys and placeholders", () => {
  const langs = LANGUAGES.map(([code]) => code);
  assert.equal(langs.length, 22);
  const enKeys = Object.keys(STRINGS.en).sort();
  for (const code of langs) {
    assert.ok(STRINGS[code], `missing language ${code}`);
    assert.deepEqual(Object.keys(STRINGS[code]).sort(), enKeys, `key mismatch in ${code}`);
    for (const k of enKeys) {
      assert.deepEqual(placeholders(STRINGS[code][k]), placeholders(STRINGS.en[k]), `placeholder mismatch in ${code}.${k}`);
    }
  }
});

test("computes normalized cooling rate across heating-off segments and ranks rooms", () => {
  const t0 = NOW - 2 * DAY;
  const rows = {
    "sensor.out": [{ s: "5.0", lu: Math.floor(t0 / 1000) }], // deltaT ~ 15°C -> scale 10/15
    "binary_sensor.boiler": [{ s: "off", lu: Math.floor(t0 / 1000) }],
    "binary_sensor.win_living": [{ s: "off", lu: Math.floor(t0 / 1000) }],
    "sensor.t_living": [
      { s: "20.5", lu: Math.floor(t0 / 1000) },
      { s: "19.9", lu: Math.floor((t0 + 3 * HOUR) / 1000) }, // 0.20°C/h raw -> ~0.13°C/h @ 10°C
    ],
    "sensor.t_loft": [
      { s: "20.5", lu: Math.floor(t0 / 1000) },
      { s: "17.8", lu: Math.floor((t0 + 3 * HOUR) / 1000) }, // 0.90°C/h raw -> ~0.64°C/h @ 10°C
    ],
  };
  const hass = hassOf({
    "sensor.out": st(5.0, { unit_of_measurement: "°C" }),
    "binary_sensor.boiler": st("off"),
    "binary_sensor.win_living": st("off"),
    "sensor.t_living": st(19.9, { unit_of_measurement: "°C" }),
    "sensor.t_loft": st(17.8, { unit_of_measurement: "°C" }),
  });

  const model = computeEfficiencyModel(
    hass,
    {
      outdoor_temperature: "sensor.out",
      heating_active: "binary_sensor.boiler",
      rooms: [
        { name: "Loft", temperature: "sensor.t_loft" },
        { name: "Living", temperature: "sensor.t_living", window: "binary_sensor.win_living" },
      ],
    },
    rows,
    NOW,
  );

  assert.deepEqual(
    model.rooms.map((r) => r.name),
    ["Living", "Loft"],
  );
  assert.equal(model.bestRoom.name, "Living");
  assert.equal(model.weakestRoom.name, "Loft");
  assert.ok(model.bestRoom.normRate < model.weakestRoom.normRate);
  assert.equal(model.status, "crit");
  assert.equal(model.validDayCount, 1);
});

test("ignores cooling periods when window is open or heating is active", () => {
  const t0 = NOW - DAY;
  const rows = {
    "sensor.out": [{ s: "4.0", lu: Math.floor(t0 / 1000) }],
    "binary_sensor.win": [{ s: "on", lu: Math.floor(t0 / 1000) }],
    "sensor.t_room": [
      { s: "20.0", lu: Math.floor(t0 / 1000) },
      { s: "16.0", lu: Math.floor((t0 + 2 * HOUR) / 1000) },
    ],
  };
  const model = computeEfficiencyModel(
    hassOf({ "sensor.out": st(4), "binary_sensor.win": st("on"), "sensor.t_room": st(16) }),
    { outdoor_temperature: "sensor.out", rooms: [{ name: "Bedroom", temperature: "sensor.t_room", window: "binary_sensor.win" }] },
    rows,
    NOW,
  );
  assert.equal(model.rooms[0].normRate, null);
});

test("discovers climate and indoor temperature sensors automatically", () => {
  const hass = hassOf({
    "climate.kitchen": st("heat", { current_temperature: 21 }),
    "sensor.kitchen_temperature": st(21, { device_class: "temperature", unit_of_measurement: "°C" }),
    "sensor.outdoor_temperature": st(6, { device_class: "temperature", unit_of_measurement: "°C" }),
  });
  const rooms = discoverEfficiencyRooms(hass);
  assert.equal(rooms.length, 1);
  assert.equal(rooms[0].climate, "climate.kitchen");
  assert.equal(rooms[0].temperature, "sensor.kitchen_temperature");
});

test("renders artwork, full card, mini zoom overlay and visual editors", () => {
  const model = computeEfficiencyModel(
    hassOf({ "sensor.out": st(5) }),
    { outdoor_temperature: "sensor.out", rooms: [{ name: "Living", cooling_rate: 0.2 }, { name: "Loft", cooling_rate: 0.7 }] },
    null,
    NOW,
  );
  const svg = houseThermalArtSvg(model);
  assert.match(svg, /^<svg class="art-svg"/);
  assert.match(ringGaugeSvg(model.score), /stroke-dasharray="/);

  const card = new HomeEfficiencyCard();
  card.setConfig({ outdoor_temperature: "sensor.out", rooms: [{ name: "Living", cooling_rate: 0.2 }] });
  card.hass = hassOf({ "sensor.out": st(5) });
  assert.match(card.shadowRoot.innerHTML, /Living/);

  const mini = new HomeEfficiencyMiniCard();
  mini.setConfig({ outdoor_temperature: "sensor.out", rooms: [{ name: "Living", cooling_rate: 0.2 }] });
  mini.hass = hassOf({ "sensor.out": st(5) });
  mini._handleAct({ getAttribute: (k) => (k === "data-act" ? "zoom" : null) });
  assert.match(mini.shadowRoot.innerHTML, /class="popup"/);

  const ed = new HomeEfficiencyCardEditor();
  ed.setConfig({ name: "Envelope", min_delta_t: 4, warning_rate: 0.4 });
  assert.deepEqual(plain(ed._unflatten(ed._flatten(ed._config))), { name: "Envelope", warning_rate: 0.4 });
  assert.equal(HomeEfficiencyMiniCardEditor.defaults().zoom, true);
});
