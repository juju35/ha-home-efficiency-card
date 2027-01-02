# ha-home-efficiency-card

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-home-efficiency-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-home-efficiency-card/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-home-efficiency-card/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-home-efficiency-card/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-home-efficiency-card/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-home-efficiency-card/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-home-efficiency-card)](https://github.com/juju35/ha-home-efficiency-card/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-home-efficiency-card/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/images/icon.svg" alt="Home Efficiency Card" width="120"></p>

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-home-efficiency-card">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

Illustrated Lovelace cards for Home Assistant **thermal efficiency**: compare how fast each room cools down when heating is off (and windows are closed), normalized for indoor-outdoor temperature difference (`°C/h @ 10 °C ΔT`) so rooms measured on different nights can be compared fairly at similar weather.

The cards work **autonomously** from Home Assistant history — point them at your room temperature sensors, thermostats (`climate`) and an outdoor temperature (or `weather`) entity, and they isolate valid heating-off segments, compute each room's thermal time constant `τ`, rank rooms by heat loss, and build the 30-day measurement strip automatically.

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-home-efficiency-card&category=plugin)

| Card | Type | What it shows |
|---|---|---|
| [Home Efficiency](#home-efficiency) | `custom:home-efficiency-card` | Cross-section house envelope header, thermal grade (`A–E`), outdoor ΔT, best/weakest room, ranked cooling bars and measurement strip (30 days by default). |
| [Home Efficiency mini](#home-efficiency-mini) | `custom:home-efficiency-mini-card` | Two lines with a circular thermal grade ring, average normalized cooling rate, best vs weakest room and zoom to the full card. |

| Home Efficiency Card | Home Efficiency Mini Card |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/card.png" alt="home efficiency card" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/mini-card.png" alt="home efficiency mini card" width="380"><br><img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/mini-card-zoom.png" alt="home efficiency mini card expanded" width="400"> |

## Features

- Two cards: **Home Efficiency** (`custom:home-efficiency-card`) and **Home Efficiency mini** (`custom:home-efficiency-mini-card`), the mini card opening the full card in place
- **Illustrated 90 px header**: cross-section thermal house envelope with per-room tinting (green, amber or red by heat-loss tier) and animated heat-loss waves while actively measuring cooling; follows Home Assistant's light and dark themes (`illustration_theme` forces day or night)
- **Weather-normalized room comparison**: isolates continuous segments from the last 30 days (`history_days`) where heating is `off`/`idle`, windows are closed, and indoor-outdoor `ΔT ≥ min_delta_t` (`4 °C` by default), then normalizes cooling rate to `10 °C ΔT` and derives thermal time constant `τ`
- **Envelope score & ranking**: ranks rooms from best insulated to fastest heat loss, computes an overall `0–100` score and letter grade (`A`–`E`), and highlights rooms exceeding `warning_rate` or `critical_rate`
- **Measurement strip**: dot-matrix timeline marking every day with valid heating-off measurements
- Visual editor for both cards, `climate` / temperature auto-discovery, compact mode (`compact: true` or `home-efficiency-mini-card`), 22 languages (see [Translations](#translations)), single bundle with no external dependency

## Supported integrations

The cards work with any standard Home Assistant temperature, climate, window and weather entities:

| Integration | What the cards use |
|---|---|
| [Sensor](https://www.home-assistant.io/integrations/sensor/) / [Weather](https://www.home-assistant.io/integrations/weather/) (built in) | Room temperature sensors and `outdoor_temperature` (or `weather_entity` temperature attribute) |
| [Climate](https://www.home-assistant.io/integrations/climate/) / [Binary sensor](https://www.home-assistant.io/integrations/binary_sensor/) (built in) | Optional per-room `climate`, `window` contact sensors and global `heating_active` entity to keep only closed-window, heating-off segments |
| [History](https://www.home-assistant.io/integrations/history/) / [Recorder](https://www.home-assistant.io/integrations/recorder/) (built in) | History of the last 30 days, or `history_days` (`history/history_during_period`) to extract cooling segments and compute normalized heat-loss rates automatically |

## Prerequisites

Home Assistant 2024.8 or later, indoor temperature sensors (or `climate` entities), an outdoor temperature source (`outdoor_temperature` or `weather_entity`), and the built-in [Recorder](https://www.home-assistant.io/integrations/recorder/) / [History](https://www.home-assistant.io/integrations/history/) integration.

<!-- ha-marketplace:exclude-start -->
## Installation

### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-home-efficiency-card&category=plugin)

Then click **Install**, and reload your browser when the Marketplace asks you to.

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-home-efficiency-card` — Type: **Dashboard**
3. Open **Home Efficiency Card** and click **Install**
4. Clear your browser cache and refresh

The Marketplace registers `/local/community/ha-home-efficiency-card/home-efficiency-card.js` for you.

### Manual

1. Download `home-efficiency-card.js` and the `home-efficiency-card.i18n.*.js` translation files from the [latest release](https://github.com/juju35/ha-home-efficiency-card/releases/latest)
2. Copy them all to `/config/www/` (without the translation files, the cards show in English)
3. Go to **Settings → Dashboards → Resources** → Add resource:
   - URL: `/local/home-efficiency-card.js`
   - Type: **JavaScript Module**
4. Clear your browser cache and refresh
<!-- ha-marketplace:exclude-end -->

## Configuration

General options and thresholds are available in the visual editor; custom `rooms` lists can be configured in YAML (or left empty to auto-discover `climate.*` and indoor temperature sensors). The mini card exposes the same options because its zoom view opens the full card.

```yaml
# Minimal (auto-discovers climate and indoor temperature sensors)
type: custom:home-efficiency-card
name: Thermal efficiency
outdoor_temperature: sensor.outdoor_temperature
```

```yaml
# Full example (with per-room thermostats and window contact sensors)
type: custom:home-efficiency-card
name: Thermal efficiency
outdoor_temperature: sensor.outdoor_temperature
heating_active: binary_sensor.boiler_active
min_delta_t: 4
min_segment_hours: 2
warning_rate: 0.35
critical_rate: 0.60
rooms:
  - name: Living room
    temperature: sensor.living_room_temperature
    climate: climate.living_room
    window: binary_sensor.living_room_window
  - name: Bedroom
    temperature: sensor.bedroom_temperature
    heating_active: binary_sensor.bedroom_valve_open
  - name: Attic loft
    temperature: sensor.veranda_temperature
```

### Home Efficiency

| Option | Default | Description |
|---|---|---|
| `name` | `"Thermal efficiency"` | Both: card title |
| `rooms` | Auto-discovered | Both, YAML only: list of rooms (`name`, `temperature`, `climate`, `window`, `heating_active`, `last_report`, `max_report_gap`, optional static `cooling_rate`). `heating_active`: what tells this room heats (`binary_sensor`, `switch`, `climate`), before its `climate` and the global one |
| `outdoor_temperature` | — | Both: outdoor temperature `sensor` (°C) |
| `weather_entity` | — | Both: fallback `weather` entity when `outdoor_temperature` is omitted |
| `heating_active` | — | Both: global boiler/heating `binary_sensor`, `switch` or `climate` |
| `min_delta_t` | `4` | Both: minimum indoor-outdoor temperature difference (°C) required for a cooling segment |
| `min_segment_hours` | `2` | Both: minimum heating-off segment duration (hours) |
| `history_days` | `30` | Both: days of history read, `3` to `30`, and as many dots on the strip. Home Assistant's recorder keeps 10 days unless `purge_keep_days` says otherwise |
| `min_rooms` | `0` | Both: rooms with a result before the grade of the whole home is given; until then *Still measuring*, the rooms keeping their own results in the order of `rooms`, none told the best nor the weakest. At most the rooms of the card |
| `min_days` | `0` | Both: the same, for the days with a cooling measured, all rooms together. At most `history_days`, and better well below: a day too mild, heated throughout or with the windows open measures nothing, so the grade might never come |
| `max_report_gap` | — | Both, YAML only: longest time without a report, in minutes, for the rooms with a `last_report`. Beyond it, the cooling period ends and **Why?** says so. Off by default; a room can have its own ([silent sensors](#silent-sensors)) |
| `warning_rate` | `0.35` | Both: warning threshold (°C/h normalized at `10 °C ΔT`) |
| `critical_rate` | `0.60` | Both: critical threshold (°C/h normalized at `10 °C ΔT`) |
| `icon` | Home thermometer | Both: custom MDI icon (e.g. `mdi:home-thermometer`) |
| `show_history` | `true` | Both: show the measurement dot-strip timeline |
| `animations` | `true` | Both: animate heat-loss waves when measuring cooling. `false` stops everything that moves in this card, its transitions too |
| `compact` | `false` | Full card: list 4 rooms instead of 8 and hide the measurement strip. *See the … rooms* under the list shows them all, and a click outside the card folds them back |
| `illustration_theme` | `auto` | Both: `auto` (follow Home Assistant's theme), `day` or `night` |
| `language` | Home Assistant's | Both: override the card language (22 languages) |

### Home Efficiency mini

`custom:home-efficiency-mini-card` accepts all options above plus:

| Option | Default | Description |
|---|---|---|
| `zoom` | `true` | Show the expand button in the top right to open the full card in place |

## Screenshots

### Animations

| State | Light | Dark |
|---|---|---|
| Active cooling measurement — spinning attic fan, chimney smoke, radiator convection, heat-loss waves and drifting clouds (snowfall below 2 °C) | <img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/measuring.gif" alt="measuring animation" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/measuring-dark.gif" alt="measuring animation, dark" width="400"> |

### Home Efficiency

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/card.png" alt="home efficiency card" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/card-dark.png" alt="home efficiency card, dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/card-ok.png" alt="home efficiency card well insulated" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/card-ok-dark.png" alt="home efficiency card well insulated, dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/card-why.png" alt="why a room has no result" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/card-why-dark.png" alt="why a room has no result, dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/card-narrow.png" alt="narrow card" width="240"> | <img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/card-narrow-dark.png" alt="narrow card, dark" width="240"> |

### Home Efficiency mini

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/mini-card.png" alt="mini card" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/mini-card-dark.png" alt="mini card, dark" width="380"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/mini-card-zoom.png" alt="mini card expanded" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/mini-card-zoom-dark.png" alt="mini card expanded, dark" width="400"> |

## Silent sensors

Home Assistant's history only keeps the changes of a sensor: a steady room and a sensor that stopped look the same there. When another entity tells the time of each report, such as Zigbee2MQTT's `last_seen` (enable it in Zigbee2MQTT, then the entity in Home Assistant), give it to the room:

```yaml
type: custom:home-efficiency-card
max_report_gap: 60                        # minutes
rooms:
  - name: Bedroom
    temperature: sensor.bedroom_temperature
    climate: climate.bedroom
    last_report: sensor.bedroom_last_seen
  - name: Office
    temperature: sensor.office_temperature
    last_report: sensor.office_last_seen
    max_report_gap: 120                   # its own limit
```

More than `max_report_gap` between two reports ends the cooling period, and nothing is measured until the next one. Reports that keep coming with the same temperature are valid and never end it.

## How it works

- **Cooling segment detection**: over the last `history_days` (30 by default, `history/history_during_period`, cached 5 minutes), each room's temperature series is scanned for contiguous intervals lasting at least `min_segment_hours` where its `climate` (or `heating_active`) is `off`/`idle`, `window` is closed, the temperature has not climbed back more than `0.25 °C` above its lowest point (solar gain or heating, however slowly it rises), and `T_in - T_out ≥ min_delta_t`.
- **Heating state**: a thermostat is read by its action (`hvac_action`: `idle`, `heating`), not by its mode; without an action, only `off` counts as a rest. A time when the state of the heating is not known is never measured. A heating cycle or an open window ends the segment, even between two temperature readings.
- **Data that is missing is not a rest**: a thermostat that is unavailable is not at rest, even if it keeps its last action. A `window` whose state is not known is not taken as closed. A temperature sensor, indoor or outdoor, that says it is unavailable for more than 15 minutes ends the segment; a sensor that stays silent because the temperature is steady does not.
- **Hours measured**: shown next to the name of each room, to tell how much its rate rests on.
- **Hours and days**: next to each room, the hours of cooling measured and the number of days they come from; the number of periods is in the tooltip. A result from a single day says little.
- **Why?**: a room without a result unfolds the hours lost to each cause since its first reading: heating on, heating state unknown, window open, window state unknown, indoor or outdoor temperature unknown, gap below `min_delta_t`, rest shorter than `min_segment_hours`.
- **Start of the cooling**: the time a room is held at a steady temperature before it cools is left out, so the slope is the one of the cooling alone.
- **Weather normalization**: each segment's raw slope (`drop / hours`) is scaled to a reference `10 °C ΔT` (`rawRate * (10 / meanDeltaT)`) and weighted by segment duration. The thermal time constant `τ = meanDeltaT / rawRate` estimates how slowly the room cools.
- **Scoring & more-info**: rooms are sorted from lowest normalized loss to highest; the overall average sets the envelope score (`10–99`) and grade (`A–E`). Tapping any room row or header illustration opens Home Assistant's `more-info` dialog.

## Development

```bash
npm install
npm run build        # bundles src/ into dist/home-efficiency-card.js (+ one translation file per language)
npm run check        # builds and checks the card (run in CI)
npm test             # unit tests (node --test)
npm run screenshots  # renders the cards (and GIF animations, needs ffmpeg) with mock data into screenshots/
```

The source is split into ES modules under `src/` (entry `src/index.js`); `npm run build` assembles them (`scripts/bundle.mjs`) into the single file the Marketplace serves.

`dist/` is not committed: `npm run build` creates it locally, CI builds it on every push, and the release workflow attaches the built files to the release, which is where the Marketplace installs it from. The screenshots are rendered by the **Screenshots** workflow on pull requests and committed to the pull request's branch as `juju35-screenshots[bot]`: do not edit or commit them by hand.

### Releasing

1. Bump `version` in `package.json` (and `package-lock.json`, with `npm install`)
2. Add a `## <version>` section at the top of [CHANGELOG.md](https://github.com/juju35/ha-home-efficiency-card/blob/main/CHANGELOG.md)
3. Merge to `main`, then run the **Release** workflow by hand (`gh workflow run release.yml`): it builds the card, creates the tag and the GitHub release with the changelog sections as notes, and attaches `home-efficiency-card.js` and its translation files

## Translations

The cards auto-detect the language from your Home Assistant settings: the full locale when translated (`sr-Latn`), otherwise its base language (`fr-FR` → `fr`, `pt-BR` → `pt`, European Portuguese), otherwise English. Currently supported:

| Language | Code |
|---|---|
| English | `en` |
| Français | `fr` |
| Deutsch | `de` |
| Español | `es` |
| Српски | `sr` |
| Srpski (latinica) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (European; also used for `pt-BR`) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

To force a specific language:

```yaml
type: custom:home-efficiency-card
outdoor_temperature: sensor.outdoor_temperature
language: fr
```

Contributions for additional languages are welcome!

## Credits

Icons from [Material Design Icons](https://pictogrammers.com/library/mdi/).

## License

[MIT](https://github.com/juju35/ha-home-efficiency-card/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
