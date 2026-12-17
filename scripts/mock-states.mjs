// Deterministic mock states for README screenshots.
export const NOW = Date.UTC(2026, 1, 18, 8, 0, 0);
const st = (state, attrs = {}) => ({ state: String(state), attributes: attrs, last_updated: new Date(NOW).toISOString() });

export const states = {
  "sensor.outdoor_temperature": st(4.5, { unit_of_measurement: "°C", device_class: "temperature", friendly_name: "Outdoor" }),
  "binary_sensor.boiler_active": st("off"),
  "sensor.living_room_temperature": st(19.6, { unit_of_measurement: "°C", device_class: "temperature", friendly_name: "Living room" }),
  "sensor.bedroom_temperature": st(18.8, { unit_of_measurement: "°C", device_class: "temperature", friendly_name: "Bedroom" }),
  "sensor.office_temperature": st(19.1, { unit_of_measurement: "°C", device_class: "temperature", friendly_name: "Office" }),
  "sensor.veranda_temperature": st(17.4, { unit_of_measurement: "°C", device_class: "temperature", friendly_name: "Attic loft" }),
  "climate.living_room": st("off", { hvac_action: "idle", current_temperature: 19.6 }),
  "climate.bedroom": st("off", { hvac_action: "idle", current_temperature: 18.8 }),
  "climate.office": st("off", { hvac_action: "idle", current_temperature: 19.1 }),
  "climate.veranda": st("off", { hvac_action: "idle", current_temperature: 17.4 }),
};

export const baseConfig = {
  name: "Thermal efficiency",
  outdoor_temperature: "sensor.outdoor_temperature",
  heating_active: "binary_sensor.boiler_active",
  rooms: [
    { name: "Living room", temperature: "sensor.living_room_temperature", climate: "climate.living_room" },
    { name: "Bedroom", temperature: "sensor.bedroom_temperature", climate: "climate.bedroom" },
    { name: "Office", temperature: "sensor.office_temperature", climate: "climate.office" },
    { name: "Attic loft", temperature: "sensor.veranda_temperature", climate: "climate.veranda" },
  ],
};

export const efficientConfig = {
  ...baseConfig,
  warning_rate: 0.75,
  critical_rate: 1.1,
};

const coolingSegment = (dayOffset, startTemp, ratePerHour) => {
  const t0 = NOW - dayOffset * 86400000 - 6 * 3600000;
  return [0, 2, 4, 6].map((h) => ({ s: (startTemp - ratePerHour * h).toFixed(2), lu: Math.floor((t0 + h * 3600000) / 1000) }));
};

export const history = () => {
  const outRows = [];
  const offRows = [];
  const r1 = [];
  const r2 = [];
  const r3 = [];
  const r4 = [];
  for (const d of [27, 21, 16, 11, 7, 3, 1]) {
    const t0 = NOW - d * 86400000 - 6 * 3600000;
    outRows.push({ s: "5.0", lu: Math.floor(t0 / 1000) });
    offRows.push({ s: "off", lu: Math.floor(t0 / 1000) });
    r1.push(...coolingSegment(d, 20.5, 0.24));
    r2.push(...coolingSegment(d, 19.8, 0.34));
    r3.push(...coolingSegment(d, 20.0, 0.46));
    r4.push(...coolingSegment(d, 19.4, 0.92));
  }
  return {
    "sensor.outdoor_temperature": outRows,
    "binary_sensor.boiler_active": offRows,
    "climate.living_room": offRows,
    "climate.bedroom": offRows,
    "climate.office": offRows,
    "climate.veranda": offRows,
    "sensor.living_room_temperature": r1,
    "sensor.bedroom_temperature": r2,
    "sensor.office_temperature": r3,
    "sensor.veranda_temperature": r4,
  };
};
