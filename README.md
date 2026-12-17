# ha-home-efficiency-card

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-home-efficiency-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-home-efficiency-card/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-home-efficiency-card/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-home-efficiency-card/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-home-efficiency-card/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-home-efficiency-card/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-home-efficiency-card)](https://github.com/juju35/ha-home-efficiency-card/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-home-efficiency-card/blob/main/LICENSE)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/images/icon.svg" alt="Home Efficiency Card" width="120"></p>

Illustrated Lovelace cards for Home Assistant **thermal efficiency**: compare how fast each room cools down when heating is off (with windows closed), normalized for indoor-outdoor temperature difference (`°C/h @ 10 °C ΔT`) so rooms measured on different nights can be compared fairly at similar weather.

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-home-efficiency-card&category=plugin)

| Card | Type | What it shows |
|---|---|---|
| [Home Efficiency](#home-efficiency) | `custom:home-efficiency-card` | Cross-section thermal house header, envelope score & grade (`A–F`), best/weakest room, normalized cooling bars and 30-day measurement strip. |
| [Home Efficiency mini](#home-efficiency-mini) | `custom:home-efficiency-mini-card` | Compact thermal grade ring, average normalized cooling rate, best vs weakest room and zoom to the full card. |

| Home Efficiency Card | Home Efficiency Mini Card |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/card.png" alt="home efficiency card" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/mini-card.png" alt="home efficiency mini card" width="380"><br><img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/mini-card-zoom.png" alt="home efficiency mini card expanded" width="400"> |

## Features

- Two cards: **Home Efficiency** (`custom:home-efficiency-card`) and **Home Efficiency mini** (`custom:home-efficiency-mini-card`) with in-place zoom
- **Fair weather-normalized comparison**: scans 30 days of Home Assistant history for periods where heating is `off`/`idle`, windows are closed and indoor-outdoor ΔT ≥ `min_delta_t` (`4 °C`), then normalizes cooling rate to `10 °C ΔT` and computes thermal time constant `τ`
- **Room ranking**: sorts rooms from best insulated to fastest heat loss, flagging weak spots
- **Illustrated 90 px header**: house thermal envelope colored by room performance with animated heat-loss waves while measuring cooling, adapting to day and night themes
- **Auto-discovery & visual editor**: detects `climate.*` and indoor temperature sensors automatically when `rooms` is omitted, 22 languages, zero external dependencies

## Configuration

```yaml
type: custom:home-efficiency-card
name: Thermal efficiency
outdoor_temperature: sensor.outdoor_temperature
heating_active: binary_sensor.boiler_active
rooms:
  - name: Living room
    temperature: sensor.living_room_temperature
    climate: climate.living_room
  - name: Bedroom
    temperature: sensor.bedroom_temperature
    climate: climate.bedroom
  - name: Attic loft
    temperature: sensor.veranda_temperature
```

## Screenshots

| Well insulated (light / dark) | Narrow | Dark card & mini | Measuring animation |
|---|---|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/card-ok.png" alt="card ok" width="300"><br><img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/card-ok-dark.png" alt="card ok dark" width="300"> | <img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/card-narrow.png" alt="card narrow" width="220"><br><img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/card-narrow-dark.png" alt="card narrow dark" width="220"> | <img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/card-dark.png" alt="card dark" width="340"><br><img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/mini-card-dark.png" alt="mini card dark" width="340"><br><img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/mini-card-zoom-dark.png" alt="mini card zoom dark" width="340"> | <img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/measuring.gif" alt="measuring animation" width="340"><br><img src="https://raw.githubusercontent.com/juju35/ha-home-efficiency-card/main/screenshots/measuring-dark.gif" alt="measuring animation dark" width="340"> |

<!-- ha-marketplace:exclude-start -->
## Installation

1. Open **Settings → Marketplace → Add from link**
2. Add `https://github.com/juju35/ha-home-efficiency-card` — Type: **Dashboard**
3. Open **Home Efficiency Card** and click **Install**
<!-- ha-marketplace:exclude-end -->

## License

MIT — see [LICENSE](LICENSE).
