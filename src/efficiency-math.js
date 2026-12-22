// ---------------------------------------------------------------------------
// Thermal cooling-rate & insulation efficiency math
// ---------------------------------------------------------------------------
import { clamp, domainOf, num, t, toNum, valid } from "./helpers.js";

export const DAY_MS = 86400000;
export const HOUR_MS = 3600000;
export const HISTORY_DAYS = 30;
export const DEFAULT_MIN_DELTA_T = 4;
export const DEFAULT_MIN_SEGMENT_HOURS = 2;
export const MAX_REBOUND = 0.25; // °C above the coldest point of a segment before it counts as warming up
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

const valueAt = (series, ms, fallback = null) => {
  if (!series.length) return fallback;
  let cur = series[0];
  for (const p of series) {
    if (p.ms <= ms) cur = p;
    else break;
  }
  return cur;
};

const isHeatingOffAt = (heatSeries, ms, defaultOff = true) => {
  if (!heatSeries.length) return defaultOff;
  const p = valueAt(heatSeries, ms);
  if (!p) return defaultOff;
  return ["off", "idle", "standby", "false", "0"].includes(p.s.toLowerCase());
};

const isWindowClosedAt = (winSeries, ms) => {
  if (!winSeries.length) return true;
  const p = valueAt(winSeries, ms);
  if (!p) return true;
  return ["off", "closed", "false", "0"].includes(p.s.toLowerCase());
};

const isHeatingStateOff = (s) => {
  if (!valid(s)) return true;
  const hvacAction = String(s.attributes?.hvac_action || "").toLowerCase();
  if (hvacAction) return hvacAction === "idle" || hvacAction === "off";
  return ["off", "idle", "standby", "false", "0"].includes(String(s.state).toLowerCase());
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

export const analyzeRoomCooling = (roomCfg, hass, rowsByEntity, globalOpts) => {
  const { outdoorSeries, globalHeatSeries, outdoorTempNow, minDeltaT, minSegHours } = globalOpts;
  const states = hass?.states || {};
  const tempId = isEntityId(roomCfg.temperature) ? roomCfg.temperature.trim() : null;
  const climId = isEntityId(roomCfg.climate) ? roomCfg.climate.trim() : null;
  const winId = isEntityId(roomCfg.window) ? roomCfg.window.trim() : null;

  const tempState = tempId ? states[tempId] : null;
  const climState = climId ? states[climId] : null;
  const currentTemp = num(tempState) ?? toNum(climState?.attributes?.current_temperature);

  const tempSeries = tempId
    ? parseSeries(rowsByEntity?.[tempId]).filter((p) => p.n !== null)
    : [];
  const heatSeries = climId ? parseSeries(rowsByEntity?.[climId]) : globalHeatSeries;
  const winSeries = winId ? parseSeries(rowsByEntity?.[winId]) : [];

  const validDayStarts = new Set();
  const segments = [];
  // A cooling segment runs from its warmest point to its coldest one. The rebound is measured from the coldest
  // point, not from the previous reading: a 0.1 °C resolution sensor never jumps, however long it warms up.
  let peak = null;
  let low = null;
  let deltaSum = 0;
  let deltaN = 0;

  const startAt = (pt, deltaT) => {
    peak = pt;
    low = { ...pt, meanDelta: deltaT };
    deltaSum = deltaT;
    deltaN = 1;
  };

  const flushSegment = () => {
    if (!peak) return;
    const hrs = (low.ms - peak.ms) / HOUR_MS;
    const drop = peak.n - low.n;
    if (drop > 0 && hrs >= minSegHours) {
      const { meanDelta } = low;
      const rawRate = drop / hrs;
      const normRate = meanDelta > 0 ? rawRate * (10 / meanDelta) : rawRate;
      segments.push({ startMs: peak.ms, endMs: low.ms, hrs, drop, rawRate, normRate, meanDelta });
      const d0 = new Date(peak.ms);
      validDayStarts.add(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth(), d0.getUTCDate()));
    }
    peak = null;
    low = null;
  };

  for (const pt of tempSeries) {
    const outPt = valueAt(outdoorSeries, pt.ms);
    const outTemp = outPt?.n ?? outdoorTempNow;
    const deltaT = outTemp !== null ? pt.n - outTemp : null;
    const coolingAllowed =
      isHeatingOffAt(heatSeries, pt.ms, true) &&
      isWindowClosedAt(winSeries, pt.ms) &&
      deltaT !== null &&
      deltaT >= minDeltaT;

    if (!coolingAllowed) {
      flushSegment();
      continue;
    }
    if (low && pt.n - low.n > MAX_REBOUND) flushSegment();
    if (!peak || pt.n >= peak.n) {
      startAt(pt, deltaT);
      continue;
    }
    deltaSum += deltaT;
    deltaN += 1;
    if (pt.n < low.n) low = { ...pt, meanDelta: deltaSum / deltaN };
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

  const heatingOffNow = climState ? isHeatingStateOff(climState) : globalOpts.globalHeatingOffNow;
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
    measuringNow,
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
  const warnRate = toNum(c.warning_rate) ?? DEFAULT_WARN_RATE;
  const critRate = toNum(c.critical_rate) ?? DEFAULT_CRIT_RATE;

  const outId = isEntityId(c.outdoor_temperature) ? c.outdoor_temperature.trim() : null;
  const weatherId = isEntityId(c.weather_entity) ? c.weather_entity.trim() : null;
  const heatId = isEntityId(c.heating_active) ? c.heating_active.trim() : null;

  const outdoorTempNow = num(outId ? states[outId] : null) ?? toNum(weatherId ? states[weatherId]?.attributes?.temperature : null);
  const outdoorSeries = outId ? parseSeries(rowsByEntity?.[outId]).filter((p) => p.n !== null) : [];
  const globalHeatSeries = heatId ? parseSeries(rowsByEntity?.[heatId]) : [];
  const globalHeatingOffNow = heatId ? isHeatingStateOff(states[heatId]) : true;

  const rawRooms = Array.isArray(c.rooms) && c.rooms.length ? c.rooms : discoverEfficiencyRooms(hass);
  const analyzed = rawRooms.map((r) => {
    const res = analyzeRoomCooling(r, hass, rowsByEntity, {
      outdoorSeries,
      globalHeatSeries,
      outdoorTempNow,
      minDeltaT,
      minSegHours,
      globalHeatingOffNow,
    });
    const g = gradeFromRate(res.normRate, warnRate, critRate);
    return { ...res, ...g };
  });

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

  const statusText =
    status === "crit"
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
  for (let i = HISTORY_DAYS - 1; i >= 0; i--) {
    const dayStartMs = todayUtc - i * DAY_MS;
    timeline30d.push({ dayStartMs, active: allDays.has(dayStartMs), isToday: i === 0, measuring: i === 0 && measuringNow });
  }

  return {
    title: c.name || t(hass, c, "default_title"),
    customIcon: c.icon || "",
    rooms: analyzed,
    ratedCount: rated.length,
    avgNormRate,
    score: houseGrade.score,
    grade: houseGrade.grade,
    bestRoom,
    weakestRoom,
    outdoorTempNow,
    deltaNow: analyzed.find((r) => r.deltaNow !== null)?.deltaNow ?? null,
    measuringNow,
    status,
    statusText,
    timeline30d,
    validDayCount: timeline30d.filter((d) => d.active).length,
    moreInfoEntity: weakestRoom?.moreInfoEntity || outId || weatherId || null,
  };
};
