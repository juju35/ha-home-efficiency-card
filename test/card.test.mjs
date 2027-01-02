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

test("splits the heating cycles of a 0.1 °C resolution sensor that never jumps (#5)", () => {
  const t0 = NOW - 2 * DAY;
  const row = (tenths, ms) => ({ s: (tenths / 10).toFixed(1), lu: Math.floor(ms / 1000) });
  const rows = [];
  // Each day: 5 h from 18.2 to 16.0 °C (0.44 °C/h), then the heating slowly brings it back, 0.1 °C at a time; the last climb ends above the first reading.
  for (let day = 0; day < 2; day++) {
    const start = t0 + day * DAY;
    for (let i = 0; i <= 22; i++) rows.push(row(182 - i, start + (i * 5 * HOUR) / 22));
    for (let i = 1; i <= 21 + day * 3; i++) rows.push(row(160 + i, start + 5 * HOUR + i * 0.75 * HOUR));
  }
  const model = computeEfficiencyModel(
    hassOf({ "weather.home": st("cloudy", { temperature: 7.1 }), "sensor.netatmo": st(18.4) }),
    { weather_entity: "weather.home", min_delta_t: 2, min_segment_hours: 1, rooms: [{ name: "Living", temperature: "sensor.netatmo" }] },
    { "sensor.netatmo": rows },
    NOW,
  );
  assert.equal(model.rooms[0].rawRate, 0.44);
  assert.equal(model.rooms[0].normRate, 0.44); // mean delta T is 10 °C
  assert.equal(model.rooms[0].sampleHours, 10);
  assert.equal(model.validDayCount, 2);
});

test("the hours held at a steady temperature before the cooling are left out", () => {
  const t0 = NOW - 2 * DAY;
  const rate = (readings) => {
    const model = computeEfficiencyModel(
      hassOf({ "weather.home": st("cloudy", { temperature: 7 }), "sensor.t": st(18) }),
      { weather_entity: "weather.home", min_delta_t: 2, min_segment_hours: 1, rooms: [{ name: "Living", temperature: "sensor.t" }] },
      { "sensor.t": readings.map(([h, v]) => ({ s: v.toFixed(1), lu: Math.floor((t0 + h * HOUR) / 1000) })) },
      NOW,
    );
    return model.rooms[0];
  };
  // 18.2 °C from 9:00 to 22:00 is one reading, then 0.1 °C every quarter of an hour (0.4 °C/h).
  const evening = Array.from({ length: 20 }, (_, i) => [22 + i / 4, 18.1 - i / 10]);
  assert.equal(rate([[9, 18.2], ...evening]).rawRate, 0.4);
  // A last flicker of the thermostat in the afternoon does not bring the steady hours back.
  assert.equal(rate([[9, 18.3], [14, 18.2], ...evening]).rawRate, 0.4);
  // A well insulated room, evenly slow, keeps all its hours.
  const slow = rate([[0, 20], [3, 19.9], [6, 19.8], [10, 19.7], [14, 19.6]]);
  assert.deepEqual([slow.sampleHours, slow.rawRate], [14, 0.03]);
});

test("a small rebound does not cut a cooling segment, and its tail is not counted", () => {
  const t0 = NOW - DAY;
  const at = (s, h) => ({ s, lu: Math.floor((t0 + h * HOUR) / 1000) });
  const model = computeEfficiencyModel(
    hassOf({ "weather.home": st("cloudy", { temperature: 5 }), "sensor.t": st(18.2) }),
    { weather_entity: "weather.home", rooms: [{ name: "Living", temperature: "sensor.t" }] },
    { "sensor.t": [at("20.0", 0), at("19.0", 2), at("19.2", 2.5), at("18.0", 4), at("18.1", 7), at("18.2", 9)] },
    NOW,
  );
  assert.equal(model.rooms[0].rawRate, 0.5);
  assert.equal(model.rooms[0].sampleHours, 4);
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

// A room cooling from 20 to 18 °C over 6 h, two days ago
const COOLING = (() => {
  const at = (h) => Math.floor((NOW - 2 * DAY + h * HOUR) / 1000);
  return { at, temp: [[0, 20], [2, 19.3], [4, 18.6], [6, 18]].map(([h, v]) => ({ s: String(v), lu: at(h) })) };
})();
const roomOf = (room, rows, config = {}, states = {}) =>
  computeEfficiencyModel(
    hassOf({ "weather.home": st("cloudy", { temperature: 5 }), "sensor.t": st(18), ...states }),
    { weather_entity: "weather.home", ...config, rooms: [{ name: "Room", temperature: "sensor.t", ...room }] },
    { "sensor.t": COOLING.temp, ...rows },
    NOW,
  ).rooms[0];

test("history_days: the period read, the strip and the hours of Why? follow it (#17)", () => {
  for (const [given, days] of [[undefined, 30], [10, 10], ["7", 7], [1, 3], [90, 30], [9.6, 10], ["", 30], ["often", 30]]) {
    const config = { history_days: given, outdoor_temperature: "sensor.out", rooms: [{ name: "Room", temperature: "sensor.t" }] };
    assert.equal(computeEfficiencyModel(hassOf({}), config, null, NOW).timeline30d.length, days, String(given));
    const card = new HomeEfficiencyCard();
    const asked = [];
    card.setConfig(config);
    card.hass = hassOf({ "sensor.out": st(5), "sensor.t": st(18) }, { callWS: async (msg) => (asked.push(msg), {}) });
    assert.equal(Math.round((Date.parse(asked[0].end_time) - Date.parse(asked[0].start_time)) / DAY), days, String(given));
    const html = card.shadowRoot.innerHTML;
    assert.match(html, new RegExp(`--days:${days}"`));
    assert.match(html, new RegExp(`${days}-day measurements`));
    assert.equal((html.match(/class="day-dot/g) || []).length, days);
  }
  // A heating on for 20 days: only the hours of the period are told
  const heated = { temp: [{ s: "20", lu: (NOW - 25 * DAY) / 1000 }], valve: [{ s: "on", lu: (NOW - 25 * DAY) / 1000 }] };
  const why = (history_days) => plain(roomOf({ heating_active: "binary_sensor.valve" }, { "sensor.t": heated.temp, "binary_sensor.valve": heated.valve }, { history_days }).why);
  assert.deepEqual(why(10), [{ cause: "heating", hours: 240 }]);
  assert.deepEqual(why(), [{ cause: "heating", hours: 600 }]);
});

test("heating_active of a room comes before its thermostat and the global one (#12)", () => {
  const row = (s) => [{ s, lu: COOLING.at(-1) }];
  const rows = { "binary_sensor.valve": row("off"), "climate.room": row("heating"), "binary_sensor.boiler": row("on") };
  const global = { heating_active: "binary_sensor.boiler" };
  assert.equal(roomOf({ climate: "climate.room", heating_active: "binary_sensor.valve" }, rows, global).sampleHours, 6);
  assert.equal(roomOf({ climate: "climate.room" }, rows, global).normRate, null);
  assert.equal(roomOf({}, rows, global).normRate, null);
  const on = roomOf({ heating_active: "binary_sensor.valve" }, rows, {}, { "binary_sensor.valve": st("on") });
  assert.equal(on.measuringNow, false);
});

test("a thermostat's mode, a missing history or an unknown state is no confirmed rest (#12)", () => {
  const room = { climate: "climate.room" };
  for (const rows of [{}, { "climate.room": [{ s: "auto", lu: COOLING.at(-1) }] }, { "climate.room": [{ s: "unavailable", lu: COOLING.at(-1) }] }]) {
    const r = roomOf(room, rows);
    assert.equal(r.normRate, null);
    assert.deepEqual(plain(r.why), [{ cause: "unknown", hours: 48 }]);
  }
  assert.equal(roomOf(room, { "climate.room": [{ s: "idle", lu: COOLING.at(-1) }] }).sampleHours, 6);
  // No heating entity at all: taken as off, as before
  assert.equal(roomOf({}, {}).sampleHours, 6);
});

test("why a room has no result: the hours lost to each cause, the longest first (#12)", () => {
  const { at } = COOLING;
  const r = roomOf(
    { heating_active: "binary_sensor.valve", window: "binary_sensor.window" },
    {
      "binary_sensor.valve": [{ s: "on", lu: at(-1) }, { s: "off", lu: at(30) }],
      "binary_sensor.window": [{ s: "off", lu: at(-1) }, { s: "on", lu: at(40) }],
    },
  );
  assert.deepEqual(plain(r.why), [{ cause: "heating", hours: 30 }, { cause: "short", hours: 10 }, { cause: "window", hours: 8 }]);
  assert.deepEqual(plain(roomOf({}, {}, { min_delta_t: 16 }).why), [{ cause: "delta", hours: 48 }]);
  assert.deepEqual(plain(roomOf({ temperature: "sensor.none" }, {}).why), [{ cause: "history", hours: null }]);
  assert.deepEqual(plain(roomOf({}, {}).why), [], "a room with a result needs no reason");
});

test("the card reads the action of its thermostats and unfolds Why? (#12)", async () => {
  const calls = [];
  const card = new HomeEfficiencyCard();
  card.setConfig({ weather_entity: "weather.home", rooms: [{ name: "<b>Room", temperature: "sensor.t", climate: "climate.room" }] });
  card.hass = hassOf(
    { "weather.home": st("cloudy", { temperature: 5 }), "sensor.t": st(18), "climate.room": st("auto", { hvac_action: "heating" }) },
    {
      callWS: async (msg) => {
        calls.push(msg);
        const lu = Math.floor(Date.now() / 1000) - 7200;
        return msg.entity_ids[0] === "climate.room" ? { "climate.room": [{ s: "auto", a: { hvac_action: "heating" }, lu }] } : { "sensor.t": [{ s: "18", lu }] };
      },
    },
  );
  assert.doesNotMatch(card.shadowRoot.innerHTML, /data-act="why"/, "nothing asked while the history loads");
  await new Promise((done) => setTimeout(done));
  assert.deepEqual(plain(calls.map((c) => [c.entity_ids, c.no_attributes])), [[["sensor.t"], true], [["climate.room"], false]]);
  assert.equal(card._history.rowsByEntity["climate.room"][0].s, "heating");
  assert.match(card.shadowRoot.innerHTML, /data-act="why"[^>]*aria-expanded="false"/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /<b>Room/);
  const button = { getAttribute: (k) => ({ "data-act": "why", "data-room": "<b>Room" })[k] };
  card._handleAct(button);
  assert.match(card.shadowRoot.innerHTML, /aria-expanded="true"[\s\S]*Heating on[\s\S]*2 h/);
  card._onOutside();
  assert.doesNotMatch(card.shadowRoot.innerHTML, /class="why-box"/);
});

test("a heating cycle, an unknown state or an open window between two readings ends the rest (#12)", () => {
  const { at } = COOLING;
  const room = { heating_active: "binary_sensor.valve", window: "binary_sensor.window" };
  const off = [{ s: "off", lu: at(-1) }];
  const cut = (s) => [...off, { s, lu: at(2.5) }, { s: "off", lu: at(3.5) }];
  const hours = (valve, window) => roomOf(room, { "binary_sensor.valve": valve, "binary_sensor.window": window }, { min_segment_hours: 1 }).measuredHours;
  assert.equal(hours(off, off), 6);
  // 0-2 h and 4-6 h are kept, the two hours around the cut are not
  assert.equal(hours(cut("on"), off), 4);
  assert.equal(hours(cut("unavailable"), off), 4);
  assert.equal(hours(off, cut("on")), 4);
  // The same state reported again is no cut
  assert.equal(hours(cut("off"), cut("off")), 6);
});

test("the hours measured are on the row of a room, not those of a static cooling_rate (#12)", () => {
  const card = new HomeEfficiencyCard();
  card.setConfig({ weather_entity: "weather.home", rooms: [{ name: "Room", temperature: "sensor.t" }, { name: "Static", cooling_rate: 0.2 }] });
  card._history.rowsByEntity = { "sensor.t": COOLING.temp };
  card.hass = hassOf({ "weather.home": st("cloudy", { temperature: 5 }), "sensor.t": st(18) });
  assert.match(card.shadowRoot.innerHTML, /<span>Room<\/span><small>6 h · 1 d<\/small>/);
  assert.match(card.shadowRoot.innerHTML, /title="6 h of cooling measured · Periods: 1, days: 1"/);
  assert.match(card.shadowRoot.innerHTML, /<span>Static<\/span><\/span>/);
});

test("a thermostat away that keeps its last action is no confirmed rest (#12)", () => {
  const withAction = load().withActions;
  assert.deepEqual(plain(withAction([{ s: "unavailable", a: { hvac_action: "idle" }, lu: 1 }, { s: "auto", a: { hvac_action: "idle" }, lu: 2 }]).map((r) => r.s)), ["unavailable", "idle"]);
  const now = (state) => roomOf({ climate: "climate.room" }, {}, {}, { "climate.room": st(state, { hvac_action: "idle" }) }).measuringNow;
  assert.equal(now("auto"), true);
  assert.equal(now("unavailable"), false);
});

test("a window whose state is not known is not taken as closed (#12)", () => {
  const { at } = COOLING;
  const room = { window: "binary_sensor.window" };
  const unknown = [{ cause: "window_unknown", hours: 48 }];
  assert.deepEqual(plain(roomOf(room, {}).why), unknown);
  assert.deepEqual(plain(roomOf(room, { "binary_sensor.window": [{ s: "unavailable", lu: at(-1) }] }).why), unknown);
  // Its first state comes after 5 h 30: only what follows could be measured
  assert.equal(roomOf(room, { "binary_sensor.window": [{ s: "off", lu: at(5.5) }] }).measuredHours, null);
  // Closed for longer than the recorder keeps: its current state tells since when
  const since = (h) => ({ "binary_sensor.window": { ...st("off"), last_changed: new Date(at(h) * 1000).toISOString() } });
  assert.equal(roomOf(room, {}, {}, since(-1)).measuredHours, 6);
  assert.equal(roomOf(room, {}, {}, since(5.5)).measuredHours, null);
});

test("a temperature sensor away ends the measurement, a silent one or a short cut does not (#12)", () => {
  const { at, temp } = COOLING;
  const away = (from, to) => [{ s: "unavailable", lu: at(from) }, { s: "19", lu: at(to) }];
  const sorted = (rows) => rows.sort((a, b) => a.lu - b.lu);
  const one = { min_segment_hours: 1 };
  const indoor = (from, to) => roomOf({}, { "sensor.t": sorted([...temp, ...away(from, to)]) }, one);
  assert.equal(roomOf({}, {}, one).measuredPeriods, 1);
  assert.equal(indoor(2.5, 3).measuredPeriods, 2);
  assert.equal(indoor(2.5, 2.6).measuredPeriods, 1);
  const outdoor = (...gap) => roomOf({}, { "sensor.out": [{ s: "5", lu: at(-1) }, ...gap] }, { ...one, outdoor_temperature: "sensor.out" }, { "sensor.out": st(5) });
  assert.equal(outdoor().measuredHours, 6);
  assert.equal(outdoor({ s: "unknown", lu: at(2.5) }, { s: "5", lu: at(3.5) }).measuredPeriods, 2);
  // Away until now: the current temperature does not stand in for it
  assert.equal(outdoor({ s: "unavailable", lu: at(2.5) }).measuredHours, 2);
});

test("last_report: a sensor without a report for too long ends the measurement, a steady one does not (#17)", () => {
  const { at, temp } = COOLING;
  // A report every five minutes from -1 h to 7 h, but for the hours left out
  const reports = (from = 0, to = 0) => Array.from({ length: 97 }, (_, i) => -1 + i / 12).filter((h) => h <= from || h >= to).map((h) => ({ s: `t${h}`, lu: at(h) }));
  const room = (rows, own = {}, config = {}) =>
    roomOf({ last_report: "sensor.seen", ...own }, { "sensor.seen": rows, "sensor.t": [...temp, { s: "17.9", lu: at(7) }] }, { min_segment_hours: 1, max_report_gap: 60, ...config });
  const whole = room([], {}, { max_report_gap: undefined }).measuredPeriods;
  assert.equal(whole, 1);
  assert.equal(room(reports()).measuredPeriods, whole, "the same temperature, still reported");
  assert.equal(room(reports(2, 4)).measuredPeriods, 2, "silent from 2 h to 4 h");
  assert.equal(room(reports(2, 2.9)).measuredPeriods, whole, "shorter than the limit");
  assert.equal(room(reports(2, 4), { max_report_gap: 180 }).measuredPeriods, whole, "the room's own limit");
  assert.equal(room(reports(2, 4), {}, { max_report_gap: undefined }).measuredPeriods, whole, "off by default");
  assert.equal(room([]).measuredPeriods, whole, "no history of the reports says nothing");
  const why = room([{ s: "t", lu: at(0) }], {}, { min_segment_hours: 100 }).why;
  assert.equal(why[0].cause, "silent");
});

test("last_report: its history is asked for, but a report alone redraws nothing (#17)", () => {
  const asked = [];
  const card = new HomeEfficiencyCard();
  const rooms = [{ name: "Room", temperature: "sensor.t", last_report: "sensor.seen" }, { name: "Other", temperature: "sensor.u" }];
  const config = { outdoor_temperature: "sensor.out", rooms };
  const hass = hassOf({ "sensor.out": st(5), "sensor.t": st(18), "sensor.u": st(19), "sensor.seen": st("2026-01-01T00:00:00") }, { callWS: async (msg) => (asked.push(msg), {}) });
  card.setConfig({ ...config, max_report_gap: 60 });
  card.hass = hass;
  assert.ok(asked[0].entity_ids.includes("sensor.seen"));
  assert.ok(!card._signature().includes("sensor.seen"));
  const off = new HomeEfficiencyCard();
  off.setConfig(config);
  off.hass = hass;
  assert.ok(!asked.at(-1).entity_ids.includes("sensor.seen"), "not read while the limit is off");
});

test("the history is asked for every five minutes, not at each reading, and Why? works nothing out again", async () => {
  let asked = 0;
  const card = new HomeEfficiencyCard();
  card.setConfig({ outdoor_temperature: "sensor.out", rooms: [{ name: "Room", temperature: "sensor.t" }] });
  const at = (n) => hassOf({ "sensor.out": st(5), "sensor.t": { ...st(18 + n / 10), last_updated: new Date(NOW + n * 1000).toISOString() } }, { callWS: async () => (asked++, {}) });
  card.hass = at(0);
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(asked, 1);
  card.hass = at(1);
  card.hass = at(2);
  assert.equal(asked, 1);
  const model = card._model();
  card._why = "Room";
  card._render();
  assert.equal(card._model(), model);
  card.hass = at(3);
  assert.notEqual(card._model(), model);
  card._history.fetchedAt -= 6 * 60000;
  card.hass = at(4);
  assert.equal(asked, 2);
});

test("min_rooms and min_days: no grade for the whole home before, the rooms keep their results (#17)", () => {
  const rooms = [{ name: "One", temperature: "sensor.t" }, { name: "Two", temperature: "sensor.none" }];
  const model = (config) => computeEfficiencyModel(hassOf({ "sensor.out": st(5), "sensor.t": st(18) }), { outdoor_temperature: "sensor.out", rooms, ...config }, { "sensor.t": COOLING.temp, "sensor.out": [{ s: "5", lu: (NOW - 3 * DAY) / 1000 }] }, NOW);
  const free = model({});
  assert.notEqual(free.grade, "—");
  assert.equal(free.missing, "");
  for (const [config, missing] of [
    [{ min_rooms: 2 }, "Rooms: 1/2"],
    [{ min_days: 3 }, "Days: 1/3"],
    [{ min_rooms: "2", min_days: 2 }, "Rooms: 1/2 · Days: 1/2"],
    [{ min_rooms: 9 }, "Rooms: 1/2"],
  ]) {
    const m = model(config);
    assert.deepEqual([m.grade, m.score, m.avgNormRate, m.status, m.statusText, m.missing], ["—", null, null, "measuring", "Still measuring", missing]);
    assert.equal(m.rooms[0].normRate, free.bestRoom.normRate, "the room keeps its result");
    assert.deepEqual([m.bestRoom, m.weakestRoom], [null, null], "none is told the best nor the weakest yet (#23)");
  }
  for (const config of [{ min_rooms: 1, min_days: 1 }, { min_rooms: 0 }, { min_rooms: -2 }, { min_days: "often" }]) assert.equal(model(config).grade, free.grade);
});

test("while the grade waits, the rooms are not ranked (#23)", () => {
  const rooms = [{ name: "Fast", cooling_rate: 0.7 }, { name: "Slow", cooling_rate: 0.2 }, { name: "Mid", cooling_rate: 0.4 }];
  const model = (config) => computeEfficiencyModel(hassOf({ "sensor.out": st(5) }), { outdoor_temperature: "sensor.out", rooms, ...config }, {}, NOW);
  const names = (m) => m.rooms.map((r) => r.name);
  assert.deepEqual([...names(model({}))], ["Slow", "Mid", "Fast"]);
  assert.equal(model({}).bestRoom.name, "Slow");
  const waiting = model({ min_days: 2 });
  assert.deepEqual([...names(waiting)], ["Fast", "Slow", "Mid"]);
  assert.deepEqual([waiting.bestRoom, waiting.weakestRoom], [null, null]);
});

test("a button shows the rooms past the list's length, and folds them back (#23)", () => {
  const rooms = Array.from({ length: 11 }, (_, i) => ({ name: `Room ${i + 1}`, cooling_rate: 0.2 + i / 100 }));
  const card = new HomeEfficiencyCard();
  const shown = () => (card.shadowRoot.innerHTML.match(/class="rm-name"/g) || []).length;
  const press = () => card._handleAct({ getAttribute: (k) => ({ "data-act": "all" })[k] });
  card.setConfig({ outdoor_temperature: "sensor.out", rooms, language: "en" });
  card.hass = hassOf({ "sensor.out": st(5) });
  assert.equal(shown(), 8);
  assert.match(card.shadowRoot.innerHTML, /aria-expanded="false">See the 11 rooms</);
  press();
  assert.equal(shown(), 11);
  card._onOutside();
  assert.equal(shown(), 8);
  card.setConfig({ outdoor_temperature: "sensor.out", rooms: rooms.slice(0, 8), language: "en" });
  assert.doesNotMatch(card.shadowRoot.innerHTML, /data-act="all"/);
});
