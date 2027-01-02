// ---------------------------------------------------------------------------
// Thermal cooling-rate & insulation efficiency math
// ---------------------------------------------------------------------------
import { clamp, domainOf, num, t, toNum, valid } from "./helpers.js";

export const DAY_MS = 86400000;
export const HOUR_MS = 3600000;
export const DEFAULT_HISTORY_DAYS = 30;
export const MIN_HISTORY_DAYS = 3;
/** The days of history read (`history_days`): 3 to 30, 30 when it is not a number. */
export const historyDays = (config) => {
  const n = toNum(config?.history_days);
  return n === null ? DEFAULT_HISTORY_DAYS : clamp(Math.round(n), MIN_HISTORY_DAYS, DEFAULT_HISTORY_DAYS);
};
export const DEFAULT_MIN_DELTA_T = 4;
export const DEFAULT_MIN_SEGMENT_HOURS = 2;
export const MAX_REBOUND = 0.25; // °C above the coldest point of a segment before it counts as warming up
export const STEADY_FACTOR = 3; // times slower than the steps after it: the room was held at its temperature
export const DEFAULT_WARN_RATE = 0.35; // °C/h normalized at 10°C indoor-outdoor delta
export const DEFAULT_CRIT_RATE = 0.6;

export const isEntityId = (v) => typeof v === "string" && /^[a-z0-9_]+\.[a-z0-9_]+$/.test(v.trim());

const rowMs = (r) => {
  if (typeof r?.lu === "number") return r.lu * 1000;
  if (typeof r?.last_updated === "string") return Date.parse(r.last_updated);
  if (typeof r?.last_changed === "string") return Date.parse(r.last_changed);
  return NaN;
};

const parseSeries = (rows) => {
  if (!Array.isArray(rows)) return [];
  const out = [];
  for (const r of rows) {
    const ms = rowMs(r);
    if (!Number.isFinite(ms)) continue;
    const raw = r?.s ?? r?.state;
    const n = toNum(raw);
    out.push({ ms, s: String(raw ?? ""), n });
  }
  out.sort((a, b) => a.ms - b.ms);
  return out;
};

const isUnread = (value) => ["", "unknown", "unavailable", "none"].includes(String(value ?? "").toLowerCase());

// A sensor away for longer than this ends the measurement (#12). Shorter (a restart of Home Assistant, a radio that
// drops for a moment), it is read through.
const MAX_GAP_MS = 15 * 60000;
/** The readings of a temperature sensor, with the times it was explicitly unavailable: a silent sensor is a steady one. */
const parseReadings = (rows) => {
  const all = parseSeries(rows);
  const gaps = [];
  let from = null;
  for (const p of all) {
    if (p.n === null) from ??= p.ms;
    else if (from !== null) {
      if (p.ms - from > MAX_GAP_MS) gaps.push({ from, to: p.ms });
      from = null;
    }
  }
  if (from !== null) gaps.push({ from, to: Infinity });
  return { series: all.filter((p) => p.n !== null), gaps };
};

/** What the overall grade waits for (`min_rooms`, `min_days`; #17), each at most what the card looks at; 0: nothing. */
const gradeNeeds = (config, rooms, days) => {
  const need = (v, most) => Math.min(Math.max(0, Math.round(toNum(v) ?? 0)), most);
  return { rooms: need(config?.min_rooms, rooms), days: need(config?.min_days, days) };
};

/** The longest time, in ms, a room's sensor may stay without a report (`max_report_gap`, minutes); null: not watched. */
export const reportLimit = (roomCfg, config) => {
  const minutes = isEntityId(roomCfg?.last_report) ? toNum(roomCfg.max_report_gap ?? config?.max_report_gap) : null;
  return minutes > 0 ? minutes * 60000 : null;
};
// The times `last_report` did not move for longer than that (#17). Each of its changes is a report, the temperature the
// same or not, and so is a new temperature, often written a moment later. Nothing is said of the time before the first one.
const reportGaps = (rows, tempSeries, limit, nowMs) => {
  const own = limit ? parseSeries(rows).filter((p) => !isUnread(p.s)) : [];
  if (!own.length) return [];
  const reports = [...own, ...tempSeries.filter((p) => p.ms > own[0].ms)].sort((a, b) => a.ms - b.ms);
  return reports.flatMap((p, i) => {
    const next = reports[i + 1]?.ms;
    return (next ?? nowMs) - p.ms > limit ? [{ from: p.ms + 1, to: next ?? Infinity }] : [];
  });
};
const inGap = (gaps, ms) => gaps.some((g) => ms >= g.from && ms < g.to);

// The current state, since when it holds: the history no longer has a contact closed for longer than the recorder keeps.
const withLiveState = (series, state, value, since) => {
  const ms = Date.parse(since ?? "");
  return state && Number.isFinite(ms) ? [...series, { ms, s: String(value ?? ""), n: null }].sort((a, b) => a.ms - b.ms) : series;
};
const heatSeriesOf = (rows, state) => withLiveState(parseSeries(rows), state, heatingValue(state), state?.last_updated);

const valueAt = (series, ms, fallback = null) => {
  if (!series.length) return fallback;
  // A month of readings is thousands of them, asked for at each one: halved, never read through
  let lo = 0;
  let hi = series.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (series[mid].ms <= ms) lo = mid + 1;
    else hi = mid;
  }
  return series[Math.max(0, lo - 1)];
};

const HEATING_OFF = new Set(["off", "idle", "standby", "false", "0"]);
// What does not tell whether it heats: no value, or the mode of a thermostat that reports no action.
const HEATING_UNKNOWN = new Set(["", "unknown", "unavailable", "none", "auto", "heat", "heat_cool"]);
/** Whether a heating entity's value (a thermostat's action first, else its state) says "off", "on" or nothing sure. */
const heatingOf = (value) => {
  const s = String(value ?? "").toLowerCase();
  return HEATING_OFF.has(s) ? "off" : HEATING_UNKNOWN.has(s) ? "unknown" : "on";
};

// `configured`: a heating entity is set. Without one, the heating is taken as off, as the user chose; with one, a time
// its history does not cover is not taken for a rest.
const heatingAt = (series, ms, configured) => {
  if (!configured) return "off";
  if (!series.length || series[0].ms > ms) return "unknown";
  return heatingOf(valueAt(series, ms).s);
};

const isWindowClosed = (value) => ["off", "closed", "false", "0"].includes(value.toLowerCase());

// Without a contact, the window is taken as closed, as the user chose; with one, a time it does not cover is not (#12).
const windowAt = (series, ms, configured) => {
  if (!configured) return "closed";
  if (!series.length || series[0].ms > ms) return "unknown";
  const { s } = valueAt(series, ms);
  return isUnread(s) ? "unknown" : isWindowClosed(s) ? "closed" : "open";
};

// A thermostat that is away can keep its last action in its attributes: its state then comes first (#12).
const actionOf = (state, attributes) => (isUnread(state) ? state : attributes?.hvac_action || state);
const heatingValue = (s) => actionOf(s?.state, s?.attributes);
const isHeatingStateOff = (s) => heatingOf(heatingValue(s)) === "off";

/** A history answer with a thermostat's action in place of its mode ("auto" does not say whether it heats). */
export const withActions = (rows) => (rows || []).map((r) => ({ ...r, s: actionOf(r.s ?? r.state, r.a ?? r.attributes) }));

// Why a room has no result: the hours of the period lost to each cause, from its first reading on, the longest
// first. `short`: the rest was there, but never long enough (or the room did not cool).
const WHY_STEP = 15 * 60000;
const whyNoResult = ({ tempSeries, tempGaps, silences, outdoorAt, heatSeries, heatId, winSeries, winId, minDeltaT, days, nowMs }) => {
  if (!tempSeries.length) return [{ cause: "history", hours: null }];
  const lost = { indoor: 0, silent: 0, heating: 0, unknown: 0, window: 0, window_unknown: 0, delta: 0, outdoor: 0, short: 0 };
  let i = 0;
  for (let ms = Math.max(tempSeries[0].ms, nowMs - days * DAY_MS); ms < nowMs; ms += WHY_STEP) {
    while (i + 1 < tempSeries.length && tempSeries[i + 1].ms <= ms) i++;
    const out = outdoorAt(ms);
    const heat = heatingAt(heatSeries, ms, !!heatId);
    const win = windowAt(winSeries, ms, !!winId);
    let cause = "short";
    if (inGap(tempGaps, ms)) cause = "indoor";
    else if (inGap(silences, ms)) cause = "silent";
    else if (heat !== "off") cause = heat === "on" ? "heating" : "unknown";
    else if (win !== "closed") cause = win === "open" ? "window" : "window_unknown";
    else if (out === null) cause = "outdoor";
    else if (tempSeries[i].n - out < minDeltaT) cause = "delta";
    lost[cause] += WHY_STEP / HOUR_MS;
  }
  return Object.entries(lost)
    .map(([cause, hours]) => ({ cause, hours: Math.round(hours) }))
    .filter((x) => x.hours > 0)
    .sort((a, b) => b.hours - a.hours);
};

export const discoverEfficiencyRooms = (hass) => {
  const states = hass?.states || {};
  const rooms = [];
  const seenTemp = new Set();
  for (const [id, s] of Object.entries(states)) {
    if (domainOf(id) === "climate" && valid(s)) {
      const tempId = Object.keys(states).find(
        (k) =>
          domainOf(k) === "sensor" &&
          states[k]?.attributes?.device_class === "temperature" &&
          k.includes(id.split(".")[1].replace(/_thermostat|_climate/, "")),
      );
      if (tempId) seenTemp.add(tempId);
      rooms.push({
        name: s.attributes?.friendly_name || id.split(".")[1].replace(/_/g, " "),
        climate: id,
        ...(tempId ? { temperature: tempId } : {}),
      });
    }
  }
  for (const [id, s] of Object.entries(states)) {
    if (domainOf(id) !== "sensor" || seenTemp.has(id) || !valid(s)) continue;
    const isTemp = s.attributes?.device_class === "temperature" || /°C|°F/.test(String(s.attributes?.unit_of_measurement || ""));
    if (!isTemp || /(outdoor|outside|ext|weather|cpu|disk|battery)/.test(id.toLowerCase())) continue;
    rooms.push({
      name: s.attributes?.friendly_name || id.split(".")[1].replace(/_/g, " "),
      temperature: id,
    });
  }
  return rooms.slice(0, 8);
};

// Where the cooling of a segment really starts. Home Assistant only records changes: a room held at 18.2 °C all day has
// one reading in the morning and the next in the evening, once the heating is off. A step far slower than the ones after
// it (a room cools fastest at first) is that steady time, left out; an evenly slow room keeps its whole segment.
export const coolingStart = (readings) => {
  const lows = readings.filter((p, i) => i === 0 || readings.slice(0, i).every((q) => p.n < q.n));
  const pace = lows.slice(1).map((p, i) => (p.ms - lows[i].ms) / (lows[i].n - p.n));
  let from = 0;
  for (let i = 0; i < pace.length - 2; i++) {
    const rest = pace.slice(i + 1).sort((x, y) => x - y);
    if (pace[i] > STEADY_FACTOR * rest[Math.floor(rest.length / 2)]) from = i + 1;
  }
  return lows[from];
};

export const analyzeRoomCooling = (roomCfg, hass, rowsByEntity, globalOpts) => {
  const { outdoorSeries, outdoorGaps, globalHeatSeries, globalHeatId, outdoorTempNow, minDeltaT, minSegHours, days, config, nowMs } = globalOpts;
  const states = hass?.states || {};
  const tempId = isEntityId(roomCfg.temperature) ? roomCfg.temperature.trim() : null;
  const climId = isEntityId(roomCfg.climate) ? roomCfg.climate.trim() : null;
  const winId = isEntityId(roomCfg.window) ? roomCfg.window.trim() : null;

  const tempState = tempId ? states[tempId] : null;
  const climState = climId ? states[climId] : null;
  const currentTemp = num(tempState) ?? toNum(climState?.attributes?.current_temperature);

  const { series: tempSeries, gaps: tempGaps } = parseReadings(tempId ? rowsByEntity?.[tempId] : []);
  const silences = reportGaps(rowsByEntity?.[String(roomCfg.last_report ?? "").trim()], tempSeries, reportLimit(roomCfg, config), nowMs);
  const outdoorAt = (ms) => (inGap(outdoorGaps, ms) ? null : (valueAt(outdoorSeries, ms)?.n ?? outdoorTempNow));
  // What tells the room heats: its own sensor, else its thermostat, else the home's
  const ownHeatId = isEntityId(roomCfg.heating_active) ? roomCfg.heating_active.trim() : climId;
  const heatId = ownHeatId || globalHeatId;
  const heatSeries = ownHeatId ? heatSeriesOf(rowsByEntity?.[ownHeatId], states[ownHeatId]) : globalHeatSeries;
  const winSeries = winId ? withLiveState(parseSeries(rowsByEntity?.[winId]), states[winId], states[winId]?.state, states[winId]?.last_changed) : [];

  const validDayStarts = new Set();
  const segments = [];
  // A cooling segment runs from its warmest point to its coldest one. The rebound is measured from the coldest
  // point, not from the previous reading: a 0.1 °C resolution sensor never jumps, however long it warms up.
  let readings = [];
  let peak = null;
  let low = null;

  const startAt = (pt) => {
    readings = [pt];
    peak = pt;
    low = pt;
  };

  const flushSegment = () => {
    if (!peak) return;
    const start = coolingStart(readings);
    const hrs = (low.ms - start.ms) / HOUR_MS;
    const drop = start.n - low.n;
    if (drop > 0 && hrs >= minSegHours) {
      const within = readings.filter((p) => p.ms >= start.ms && p.ms <= low.ms);
      const meanDelta = within.reduce((sum, p) => sum + p.deltaT, 0) / within.length;
      const rawRate = drop / hrs;
      const normRate = meanDelta > 0 ? rawRate * (10 / meanDelta) : rawRate;
      segments.push({ startMs: start.ms, endMs: low.ms, hrs, drop, rawRate, normRate, meanDelta });
      const d0 = new Date(start.ms);
      validDayStarts.add(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth(), d0.getUTCDate()));
    }
    readings = [];
    peak = null;
    low = null;
  };

  // A heating cycle, an open window or a sensor away between two readings ends the rest too: a sensor that only reports
  // changes can stay silent for hours.
  const breaks = [
    ...(heatId ? heatSeries.filter((p) => heatingOf(p.s) !== "off") : []),
    ...winSeries.filter((p) => !isWindowClosed(p.s)),
    ...[...tempGaps, ...silences].map((g) => ({ ms: g.from })),
    ...outdoorGaps.map((g) => ({ ms: g.from })),
  ]
    .map((p) => p.ms)
    .sort((a, b) => a - b);
  let nextBreak = 0;

  for (const pt of tempSeries) {
    const passed = nextBreak;
    while (nextBreak < breaks.length && breaks[nextBreak] <= pt.ms) nextBreak++;
    if (nextBreak > passed) flushSegment();
    const outTemp = outdoorAt(pt.ms);
    const deltaT = outTemp !== null ? pt.n - outTemp : null;
    const coolingAllowed =
      !inGap(silences, pt.ms) &&
      heatingAt(heatSeries, pt.ms, !!heatId) === "off" &&
      windowAt(winSeries, pt.ms, !!winId) === "closed" &&
      deltaT !== null &&
      deltaT >= minDeltaT;

    if (!coolingAllowed) {
      flushSegment();
      continue;
    }
    if (low && pt.n - low.n > MAX_REBOUND) flushSegment();
    if (!peak || pt.n >= peak.n) {
      startAt({ ...pt, deltaT });
      continue;
    }
    readings.push({ ...pt, deltaT });
    if (pt.n < low.n) low = readings.at(-1);
  }
  flushSegment();

  let rawRate = null;
  let normRate = null;
  let sampleHours = 0;
  let meanDelta = null;

  if (segments.length) {
    sampleHours = segments.reduce((s, g) => s + g.hrs, 0);
    rawRate = segments.reduce((s, g) => s + g.rawRate * g.hrs, 0) / sampleHours;
    normRate = segments.reduce((s, g) => s + g.normRate * g.hrs, 0) / sampleHours;
    meanDelta = segments.reduce((s, g) => s + g.meanDelta * g.hrs, 0) / sampleHours;
  } else if (roomCfg.cooling_rate !== undefined) {
    const explicit = toNum(roomCfg.cooling_rate);
    if (explicit !== null) {
      rawRate = Math.max(0, explicit);
      normRate = rawRate;
      sampleHours = toNum(roomCfg.sample_hours) ?? 4;
    }
  }

  const heatingOffNow = ownHeatId ? isHeatingStateOff(states[ownHeatId]) : globalOpts.globalHeatingOffNow;
  const deltaNow = currentTemp !== null && outdoorTempNow !== null ? Math.round((currentTemp - outdoorTempNow) * 10) / 10 : null;
  const measuringNow = heatingOffNow && deltaNow !== null && deltaNow >= minDeltaT;

  return {
    name: roomCfg.name || tempState?.attributes?.friendly_name || climState?.attributes?.friendly_name || "Room",
    currentTemp,
    deltaNow,
    rawRate: rawRate !== null ? Math.round(rawRate * 100) / 100 : null,
    normRate: normRate !== null ? Math.round(normRate * 100) / 100 : null,
    tauHours: rawRate && meanDelta ? Math.round(meanDelta / rawRate) : normRate > 0 ? Math.round(10 / normRate) : null,
    sampleHours: Math.round(sampleHours * 10) / 10,
    measuredHours: segments.length ? Math.round(sampleHours) : null,
    measuredPeriods: segments.length,
    measuredDays: validDayStarts.size,
    measuringNow,
    why: normRate === null && rowsByEntity ? whyNoResult({ tempSeries, tempGaps, silences, outdoorAt, heatSeries, heatId, winSeries, winId, minDeltaT, days, nowMs }) : [],
    validDayStarts,
    moreInfoEntity: tempId || climId || null,
  };
};

export const gradeFromRate = (normRate, warnRate, critRate) => {
  if (normRate === null) return { status: "no_data", grade: "—", score: null };
  const score = clamp(Math.round(100 - (normRate / (critRate * 1.25)) * 100), 10, 99);
  const grade = normRate <= warnRate * 0.55 ? "A" : normRate <= warnRate * 0.85 ? "B" : normRate <= warnRate ? "C" : normRate <= critRate ? "D" : "E";
  const status = normRate >= critRate ? "crit" : normRate >= warnRate ? "warn" : "ok";
  return { status, grade, score };
};

export const computeEfficiencyModel = (hass, config = {}, rowsByEntity = null, nowMs = Date.now()) => {
  const c = config || {};
  const states = hass?.states || {};
  const minDeltaT = toNum(c.min_delta_t) ?? DEFAULT_MIN_DELTA_T;
  const minSegHours = toNum(c.min_segment_hours) ?? DEFAULT_MIN_SEGMENT_HOURS;
  const days = historyDays(c);
  const warnRate = toNum(c.warning_rate) ?? DEFAULT_WARN_RATE;
  const critRate = toNum(c.critical_rate) ?? DEFAULT_CRIT_RATE;

  const outId = isEntityId(c.outdoor_temperature) ? c.outdoor_temperature.trim() : null;
  const weatherId = isEntityId(c.weather_entity) ? c.weather_entity.trim() : null;
  const heatId = isEntityId(c.heating_active) ? c.heating_active.trim() : null;

  const outdoorTempNow = num(outId ? states[outId] : null) ?? toNum(weatherId ? states[weatherId]?.attributes?.temperature : null);
  const { series: outdoorSeries, gaps: outdoorGaps } = parseReadings(outId ? rowsByEntity?.[outId] : []);
  const globalHeatSeries = heatId ? heatSeriesOf(rowsByEntity?.[heatId], states[heatId]) : [];
  const globalHeatingOffNow = heatId ? isHeatingStateOff(states[heatId]) : true;

  const rawRooms = Array.isArray(c.rooms) && c.rooms.length ? c.rooms : discoverEfficiencyRooms(hass);
  const analyzed = rawRooms.map((r) => {
    const res = analyzeRoomCooling(r, hass, rowsByEntity, {
      outdoorSeries,
      outdoorGaps,
      globalHeatSeries,
      globalHeatId: heatId,
      nowMs,
      outdoorTempNow,
      minDeltaT,
      minSegHours,
      days,
      config: c,
      globalHeatingOffNow,
    });
    const g = gradeFromRate(res.normRate, warnRate, critRate);
    return { ...res, ...g };
  });

  const inOrder = [...analyzed];
  analyzed.sort((a, b) => {
    if (a.normRate === null && b.normRate === null) return 0;
    if (a.normRate === null) return 1;
    if (b.normRate === null) return -1;
    return a.normRate - b.normRate;
  });

  const rated = analyzed.filter((r) => r.normRate !== null);
  const avgNormRate = rated.length ? Math.round((rated.reduce((s, r) => s + r.normRate, 0) / rated.length) * 100) / 100 : null;
  const houseGrade = gradeFromRate(avgNormRate, warnRate, critRate);
  const bestRoom = rated[0] || null;
  const weakestRoom = rated.length > 1 ? rated[rated.length - 1] : rated[0] || null;
  const measuringNow = analyzed.some((r) => r.measuringNow);

  let status = houseGrade.status;
  if (rated.some((r) => r.status === "crit")) status = "crit";
  else if (rated.some((r) => r.status === "warn")) status = "warn";
  else if (measuringNow && status === "no_data") status = "measuring";

  const needs = gradeNeeds(c, analyzed.length, days);
  const measured = new Set(rated.flatMap((r) => [...r.validDayStarts])).size;
  const collecting = rated.length < needs.rooms || measured < needs.days;
  // Too little measured for the whole home: no grade nor verdict yet, the rooms keep their results.
  if (collecting) status = "measuring";
  const missing = collecting
    ? [rated.length < needs.rooms && t(hass, c, "need_rooms", { n: rated.length, min: needs.rooms }), measured < needs.days && t(hass, c, "need_days", { n: measured, min: needs.days })].filter(Boolean).join(" · ")
    : "";

  const statusText = collecting
    ? t(hass, c, "st_collecting")
    : status === "crit"
      ? t(hass, c, "st_heat_loss")
      : status === "warn"
        ? t(hass, c, "st_fair")
        : measuringNow
          ? t(hass, c, "st_measuring")
          : status === "ok"
            ? t(hass, c, "st_efficient")
            : t(hass, c, "st_no_data");

  const todayUtc = Date.UTC(new Date(nowMs).getUTCFullYear(), new Date(nowMs).getUTCMonth(), new Date(nowMs).getUTCDate());
  const allDays = new Set();
  for (const r of analyzed) for (const d of r.validDayStarts) allDays.add(d);
  const timeline30d = [];
  for (let i = days - 1; i >= 0; i--) {
    const dayStartMs = todayUtc - i * DAY_MS;
    timeline30d.push({ dayStartMs, active: allDays.has(dayStartMs), isToday: i === 0, measuring: i === 0 && measuringNow });
  }

  return {
    title: c.name || t(hass, c, "default_title"),
    customIcon: c.icon || "",
    // Too little measured: the rooms in the order of the configuration, none told the best nor the weakest (#23).
    rooms: collecting ? inOrder : analyzed,
    collecting,
    ratedCount: rated.length,
    avgNormRate: collecting ? null : avgNormRate,
    missing,
    score: collecting ? null : houseGrade.score,
    grade: collecting ? "—" : houseGrade.grade,
    bestRoom: collecting ? null : bestRoom,
    weakestRoom: collecting ? null : weakestRoom,
    outdoorTempNow,
    deltaNow: analyzed.find((r) => r.deltaNow !== null)?.deltaNow ?? null,
    measuringNow,
    status,
    statusText,
    timeline30d,
    validDayCount: timeline30d.filter((d) => d.active).length,
    moreInfoEntity: (!collecting && weakestRoom?.moreInfoEntity) || outId || weatherId || null,
  };
};
