# Changelog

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
