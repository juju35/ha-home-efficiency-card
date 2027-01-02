# Changelog

## 1.6.0 - 2027-01-02

### Features
- **Every room**: a button under the list shows the rooms past the 8 listed (4 with `compact`). A click outside the card folds them back.

### Fixes
- While the grade waits for `min_rooms` or `min_days`, the rooms stay in the order of the configuration, without colours, and none is told the best nor the weakest.

## 1.5.1 - 2027-01-02

### Fixes
- The icon of the header is now the one of the project: a house and its thermometer, instead of a house with a bulb.

## 1.5.0 - 2027-01-01

### Features
- **`min_rooms` and `min_days`**: the grade of the whole home waits for that many rooms with a result and days measured. Until then, the card says *Still measuring* and how far it is, and keeps the results of the rooms. Off by default, in YAML and in the visual editor (#17).

## 1.4.1 - 2027-01-01

### Fixes
- **`animations: false`** stops everything that moves in the card: its transitions too, and what still moved outside the illustrated header. Its states and its buttons stay.

## 1.4.0 - 2027-01-01

### Features
- **`history_days`**: the days of history the results come from, 3 to 30 (30 by default, as before). The strip shows as many days. Also in the visual editor (#17).
- **`last_report`** of a room and **`max_report_gap`** (YAML): a sensor without a report for longer than that ends the cooling period, and **Why?** says so. A steady temperature that is still reported does not. Off by default (#17).

### Performance
- The results of many rooms over a month are worked out far faster, and only when something changed: unfolding **Why?** no longer does it again.
- The history is asked for every 5 minutes at most, no longer at each new reading.
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.

## 1.3.0 - 2026-12-26

### Features
- The days a room's result comes from are shown after its hours, and the number of cooling periods in the tooltip (#12).
- **Why?** also tells when the window's state or the indoor temperature is not known (#12).

### Fixes
- A thermostat that is unavailable but keeps its last action (`idle`) is no longer taken as at rest (#12).
- A `window` without a known state (no history, or before its first state) is no longer taken as closed. One closed for longer than the recorder keeps is still read, from its current state (#12).
- An indoor or outdoor temperature unavailable for more than 15 minutes ends the measurement, instead of being read through (#12).

## 1.2.0 - 2026-12-24

### Features
- **Heating of each room**: `heating_active` on a room of `rooms`, before its thermostat and the global one (#12).
- **Thermostats**: their action (`hvac_action`: idle, heating) is read from the history, so a room left in `auto` or `heat` is measured while it rests (#12).
- **Why?** on a room without a result: the hours lost to each cause — heating on, window open, indoor-outdoor gap too small, rest too short, history missing (#12).
- The hours measured in a room are shown next to its name (#12).

### Fixes
- A heating entity whose state is not known, or that has no history, is no longer taken for heating off.
- A heating cycle, an unknown heating state or an open window between two temperature readings ends the cooling segment. Before, only the state at each reading counted, so these hours were measured as a rest (#12).
- Narrow card: the rates of the rooms no longer run out of their tile.

## 1.1.1 - 2026-12-22

### Fixes

- Rooms whose sensor reports every 0.1 °C step (Netatmo, for example) get a cooling rate: a room warming up slowly now ends the cooling segment, measured from its coldest point. Before, only a jump of more than 0.25 °C between two readings did, so days of heating and cooling were merged into one segment, which was dropped or gave a rate far too low (#5).
- A cooling segment runs from its warmest to its coldest point, so the hours spent warming up no longer lower the rate of the other sensors either. Rates measured by earlier versions can go up.
- The hours a room is held at a steady temperature before it cools, which Home Assistant records as a single reading, are left out of the segment.

## 1.1.0 - 2026-12-19

### Features

- Illustrated header moved outdoors: sky, hills, round trees and drifting clouds behind the house; frosty weather (outdoor ≤ 2 °C) turns the hills white with falling snowflakes; stars in the dark theme.
- Header animations loop seamlessly over 4 s (negative delays, periods dividing 4 s); README GIFs now cover the full loop.

## 1.0.1 - 2026-12-17

### Fixes

- Replace the README header icon with the official tinted MDI badge (`mdi:home-thermometer`) matching the card family.
- Document all animated envelope cooling states under **Screenshots -> Animations** in `README.md`.

## 1.0.0 - 2026-12-17

### Features

- First release: the **Home Efficiency Card** (`custom:home-efficiency-card`) and **Home Efficiency Mini Card** (`custom:home-efficiency-mini-card`)
- Illustrated 90 px house envelope header showing thermal retention per room and animated heat-loss waves when cooling is actively measured
- Normalized room cooling comparison: extracts heating-off, window-closed periods from 30-day Home Assistant history, normalizes cooling rate (`°C/h` at `10 °C ΔT`) for fair comparison across similar weather, and ranks rooms from best insulated to fastest heat loss
- Envelope score (`0–100`), thermal grade (`A–F`), best/weakest room highlight, outdoor ΔT and 30-day measurement strip
- Auto-discovery of `climate.*` and room temperature sensors when `rooms` is omitted
- Visual editor for both cards, compact mode, 22 languages, zero external runtime dependencies
