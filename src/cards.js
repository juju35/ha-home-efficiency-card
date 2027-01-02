// ---------------------------------------------------------------------------
// Cards: HomeEfficiencyCard and HomeEfficiencyMiniCard
// ---------------------------------------------------------------------------
import { houseThermalArtSvg, outdoorBackdropSvg, ringGaugeSvg } from "./artwork.js";
import { efPlacePill, ICONS } from "./core.js";
import {
  computeEfficiencyModel,
  DAY_MS,
  discoverEfficiencyRooms,
  historyDays,
  isEntityId,
  reportLimit,
  withActions,
} from "./efficiency-math.js";
import { esc, fmtDateShort, fmtNum, intlLocale, lang, svgIcon, t } from "./helpers.js";
import { rcMorph } from "./in-place-redraw.js";
import { STYLE } from "./styles.js";

const DIALOG_TAGS = new Set(["HA-MORE-INFO-DIALOG", "HA-DIALOG", "DIALOG"]);
const HISTORY_TTL = 5 * 60 * 1000;

const watchOutside = (card, handler) => {
  let downOutside = false;
  const outside = (ev) => {
    const path = ev.composedPath();
    return !path.includes(card) && !path.some((n) => DIALOG_TAGS.has(n.tagName));
  };
  const onDown = (ev) => {
    downOutside = outside(ev);
  };
  const onUp = (ev) => {
    if (downOutside && outside(ev)) handler(ev);
    downOutside = false;
  };
  const onClick = (ev) => {
    if (ev.detail === 0 && outside(ev)) handler(ev);
  };
  const onKey = (ev) => {
    if (ev.key === "Escape") handler(ev);
  };
  return {
    on() {
      document.addEventListener("pointerdown", onDown, true);
      document.addEventListener("pointerup", onUp, true);
      document.addEventListener("click", onClick, true);
      document.addEventListener("keydown", onKey, true);
    },
    off() {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("pointerup", onUp, true);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("keydown", onKey, true);
    },
  };
};

export class HomeEfficiencyBase extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._outside = watchOutside(this, () => this._onOutside());
    this.shadowRoot.addEventListener("click", (ev) => this._onClick(ev));
    this.shadowRoot.addEventListener("keydown", (ev) => this._onKeydown(ev));
    this._history = { rowsByEntity: null, fetchedAt: 0, key: null, pending: false };
    this._expanded = false;
  }

  setConfig(config) {
    this._config = { ...(config || {}) };
    this._sig = undefined;
    this._history.key = null;
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    const sig = this._signature();
    if (sig === this._sig) return;
    this._sig = sig;
    this._render();
  }

  get hass() {
    return this._hass;
  }

  connectedCallback() {
    if (this._hass) this._render();
    if (typeof ResizeObserver !== "function") return;
    this._resize ??= new ResizeObserver((entries) => {
      const w = entries[entries.length - 1].contentRect.width;
      if (w === this._fitWidth) return;
      this._fitWidth = w;
      cancelAnimationFrame(this._fitFrame);
      this._fitFrame = requestAnimationFrame(() => this._fitPill());
    });
    this._resize.observe(this);
    document.fonts?.ready?.then(() => this.isConnected && this._fitPill());
  }

  disconnectedCallback() {
    this._outside.off();
    this._expanded = false;
    this._why = null;
    this._all = false;
    this._resize?.disconnect();
    this._fitWidth = undefined;
    if (this._fitFrame) cancelAnimationFrame(this._fitFrame);
  }

  _tr(k, vars) {
    return t(this._hass, this._config, k, vars);
  }

  _watchedIds() {
    const c = this._config || {};
    const rooms = Array.isArray(c.rooms) && c.rooms.length ? c.rooms : this._hass ? discoverEfficiencyRooms(this._hass) : [];
    const ids = [c.outdoor_temperature, c.weather_entity, c.heating_active].filter(isEntityId);
    for (const r of rooms) {
      for (const k of ["temperature", "climate", "window", "heating_active"]) {
        if (isEntityId(r?.[k])) ids.push(r[k].trim());
      }
    }
    return [...new Set(ids)];
  }

  _signature() {
    const h = this._hass;
    const c = this._config || {};
    const states = this._watchedIds()
      .map((id) => {
        const s = h?.states?.[id];
        return s ? `${id}=${s.state}:${s.last_updated}` : `${id}=`;
      })
      .join("|");
    return `${lang(h, c)}|${h?.themes?.darkMode ? 1 : 0}|${states}`;
  }

  _maybeFetchHistory() {
    const entities = this._watchedIds().filter((id) => !id.startsWith("weather."));
    // The last reports are history only: they change at each report, which redraws nothing and asks for nothing by itself
    const rooms = Array.isArray(this._config?.rooms) ? this._config.rooms : [];
    const reports = rooms.filter((r) => reportLimit(r, this._config)).map((r) => r.last_report.trim());
    if (!entities.length || typeof this._hass?.callWS !== "function") return;
    const days = historyDays(this._config);
    const key = `${days}|${[...entities, ...reports].join(",")}`;
    const stale = Date.now() - this._history.fetchedAt > HISTORY_TTL;
    // A new reading waits for the next one: a month of history is not asked for at each of them
    const changed = this._history.key !== key;
    if (this._history.pending || (!stale && !changed && this._history.rowsByEntity !== null)) return;

    this._history.pending = true;
    const now = Date.now();
    const start = new Date(now - days * DAY_MS).toISOString();
    const end = new Date(now).toISOString();
    // The thermostats are read with their attributes: their action (idle, heating) is one of them
    const read = (ids, attributes) =>
      ids.length
        ? this._hass.callWS({
            type: "history/history_during_period",
            start_time: start,
            end_time: end,
            entity_ids: ids,
            minimal_response: !attributes,
            no_attributes: !attributes,
            significant_changes_only: false,
          })
        : {};
    const climates = entities.filter((id) => id.startsWith("climate."));
    Promise.all([read([...new Set([...entities.filter((id) => !id.startsWith("climate.")), ...reports])], false), read(climates, true)])
      .then(([res, acts]) => {
        const rows = { ...res };
        for (const id of climates) rows[id] = withActions(acts?.[id]);
        this._history = { rowsByEntity: rows, fetchedAt: Date.now(), key, pending: false };
        this._render();
      })
      .catch(() => {
        this._history = { rowsByEntity: this._history.rowsByEntity || {}, fetchedAt: Date.now(), key, pending: false };
      });
  }

  _isDark() {
    const mode = this._config?.illustration_theme || "auto";
    if (mode === "night") return true;
    if (mode === "day") return false;
    return !!this._hass?.themes?.darkMode;
  }

  _fitPill() {
    const heads = this.shadowRoot?.querySelectorAll(".hdr");
    if (!heads) return;
    for (const hdr of heads) {
      const head = hdr.querySelector(".head");
      const row = hdr.querySelector(".trow");
      const ground = hdr.querySelector(".ground");
      if (head && row) efPlacePill(head, row, ground);
    }
  }

  _onOutside() {
    if (this._expanded || this._why || this._all) {
      this._expanded = false;
      this._why = null;
      this._all = false;
      this._outside.off();
      this._render();
    }
  }

  _openMoreInfo(entityId) {
    if (!isEntityId(entityId)) return;
    this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
  }

  _onKeydown(ev) {
    if (ev.key !== "Enter" && ev.key !== " ") return;
    const btn = ev.target?.closest?.("[data-act]");
    if (!btn || btn.tagName === "BUTTON") return;
    ev.preventDefault();
    this._handleAct(btn);
  }

  _onClick(ev) {
    const btn = ev.target?.closest?.("[data-act]");
    if (!btn) return;
    this._handleAct(btn);
  }

  _handleAct(btn) {
    const act = btn.getAttribute("data-act");
    if (act === "more-info") {
      this._openMoreInfo(btn.getAttribute("data-entity"));
    } else if (act === "zoom") {
      this._expanded = true;
      this._outside.on();
      this._render();
    } else if (act === "why") {
      // One room at a time; the same button, or a click elsewhere, folds it back
      const room = btn.getAttribute("data-room");
      this._why = this._why === room ? null : room;
      this._outside.off();
      if (this._why || this._expanded || this._all) this._outside.on();
      this._render();
    } else if (act === "all") {
      // Every room, those past the list's length included; the same button, or a click elsewhere, folds them back
      this._all = !this._all;
      this._outside.off();
      if (this._why || this._expanded || this._all) this._outside.on();
      this._render();
    } else if (act === "close") {
      this._expanded = false;
      this._why = null;
      this._all = false;
      this._outside.off();
      this._render();
    }
  }

  _badgeIconHtml(model) {
    if (model.customIcon) return `<ha-icon icon="${esc(model.customIcon)}"></ha-icon>`;
    return svgIcon(ICONS.efficiency);
  }

  _renderHeader(model, locale, closeBtn = false) {
    const night = this._isDark() ? " night" : "";
    const parts = [];
    if (model.avgNormRate !== null) parts.push(`${fmtNum(model.avgNormRate, 2, locale)} °C/h`);
    if (model.outdoorTempNow !== null) parts.push(`${this._tr("out_short")} ${fmtNum(model.outdoorTempNow, 1, locale)} °C`);
    if (model.missing) parts.unshift(model.missing);
    const sub = parts.length ? parts.join(" · ") : this._tr("st_no_data");
    const entityAttr = model.moreInfoEntity ? ` data-act="more-info" data-entity="${esc(model.moreInfoEntity)}" role="button" tabindex="0"` : "";
    const animate = this._config?.animations !== false;

    return `
      <div class="hdr${night}${closeBtn ? " has-btn" : ""}">
        ${outdoorBackdropSvg(model, { animate })}
        <div class="scene${model.moreInfoEntity ? " clickable" : ""}"${entityAttr}>${houseThermalArtSvg(model, { animate })}</div>
        <div class="ground"></div>
        <div class="head">
          <div class="badge-icon${model.moreInfoEntity ? " clickable" : ""}"${entityAttr}>${this._badgeIconHtml(model)}</div>
          <div class="titles">
            <div class="trow">
              <div class="name">${esc(model.title)}</div>
              <div class="pill" data-rc-keep="data-wrap data-dot">
                <span class="dot"></span>
                <span class="ink">${esc(model.statusText)}</span>
              </div>
            </div>
            <div class="sub">${esc(sub)}</div>
          </div>
        </div>
        ${closeBtn ? `<button class="rbtn" data-act="close" aria-label="${esc(this._tr("close"))}">${svgIcon(ICONS.close)}</button>` : ""}
      </div>
    `;
  }

  _renderTiles(model, locale) {
    const scoreVal = model.score !== null ? `${model.grade} (${model.score})` : "—";
    const scoreNote = model.avgNormRate !== null ? `${fmtNum(model.avgNormRate, 2, locale)} °C/h @ 10° ΔT` : model.missing || "—";

    const best = model.bestRoom;
    const bestVal = best ? best.name : "—";
    const bestNote = best?.normRate !== null && best?.normRate !== undefined ? `${fmtNum(best.normRate, 2, locale)} °C/h · τ ${best.tauHours ?? "—"}h` : "—";

    const weak = model.weakestRoom;
    const weakVal = weak ? weak.name : "—";
    const weakNote = weak?.normRate !== null && weak?.normRate !== undefined ? `${fmtNum(weak.normRate, 2, locale)} °C/h · ${weak.sampleHours}h` : "—";

    const deltaVal = model.deltaNow !== null ? `${fmtNum(model.deltaNow, 1, locale)} °C` : "—";
    const deltaNote = model.outdoorTempNow !== null ? `${this._tr("outdoor")}: ${fmtNum(model.outdoorTempNow, 1, locale)} °C` : "—";

    const hlWeak = model.status === "warn" || model.status === "crit" ? " hl" : "";

    return `
      <div class="grid">
        <div class="tile">
          <div class="lbl">${esc(this._tr("envelope_grade"))}</div>
          <div class="val">${esc(scoreVal)}</div>
          <div class="note">${esc(scoreNote)}</div>
        </div>
        <div class="tile">
          <div class="lbl">${esc(this._tr("outdoor_delta"))}</div>
          <div class="val">${esc(deltaVal)}</div>
          <div class="note">${esc(deltaNote)}</div>
        </div>
        <div class="tile">
          <div class="lbl">${esc(this._tr("best_room"))}</div>
          <div class="val">${esc(bestVal)}</div>
          <div class="note">${esc(bestNote)}</div>
        </div>
        <div class="tile${hlWeak}">
          <div class="lbl">${esc(this._tr("weakest_room"))}</div>
          <div class="val">${esc(weakVal)}</div>
          <div class="note">${esc(weakNote)}</div>
        </div>
      </div>
    `;
  }

  _renderRooms(model, locale) {
    if (!model.rooms.length) return "";
    const maxRate = Math.max(0.8, ...model.rooms.map((r) => r.normRate || 0));
    const limit = this._config?.compact ? 4 : 8;
    const more = model.rooms.length > limit;
    const rows = model.rooms.slice(0, this._all ? undefined : limit).map((rm) => {
      const pct = rm.normRate !== null ? Math.min(100, Math.max(10, Math.round((rm.normRate / maxRate) * 100))) : 0;
      const rateTxt = rm.normRate !== null ? `${fmtNum(rm.normRate, 2, locale)} °C/h` : "—";
      const click = rm.moreInfoEntity ? ` data-act="more-info" data-entity="${esc(rm.moreInfoEntity)}" role="button" tabindex="0"` : "";
      const n = rm.measuredHours !== null ? fmtNum(rm.measuredHours, 0, locale) : "";
      const kept = n ? ` title="${esc(`${this._tr("kept_hours", { n })} · ${this._tr("kept_periods", { p: rm.measuredPeriods, d: rm.measuredDays })}`)}"` : "";
      const hours = n ? `<small>${esc(`${this._tr("hours", { n })} · ${this._tr("days", { n: rm.measuredDays })}`)}</small>` : "";
      if (rm.why.length) return this._renderWhy(rm, locale);
      return `
        <div class="rm-row${rm.moreInfoEntity ? " clickable" : ""}"${click}${kept}>
          <span class="rm-name"><span>${esc(rm.name)}</span>${hours}</span>
          <div class="rm-bar"><div class="rm-fill ${model.collecting ? "idle" : rm.status}" style="width:${pct}%"></div></div>
          <span class="rm-rate">${esc(rateTxt)}</span>
        </div>
      `;
    });

    return `
      <div class="list-box">
        <div class="sec-head"><span>${esc(this._tr("room_ranking"))}</span><strong>${esc(this._tr("normalized_note"))}</strong></div>
        ${rows.join("")}
        ${more ? `<button class="all" data-act="all" aria-expanded="${!!this._all}">${esc(this._all ? this._tr("fewer_rooms") : this._tr("all_rooms", { n: model.rooms.length }))}</button>` : ""}
      </div>
    `;
  }

  // A room without a result: a button that says why, unfolding the hours lost to each cause
  _renderWhy(rm, locale) {
    const open = this._why === rm.name;
    const max = Math.max(1, ...rm.why.map((x) => x.hours || 0));
    const rows = rm.why
      .map(
        (x) => `<div class="why-row"><span>${esc(this._tr(`why_${x.cause}`))}</span>${
          x.hours === null ? "" : `<div class="why-bar"><div style="width:${Math.max(3, Math.round((x.hours / max) * 100))}%"></div></div><b>${esc(this._tr("hours", { n: fmtNum(x.hours, 0, locale) }))}</b>`
        }</div>`,
      )
      .join("");
    return `
      <button class="rm-row why" data-act="why" data-room="${esc(rm.name)}" aria-expanded="${open}">
        <span class="rm-name">${esc(rm.name)}</span>
        <span class="rm-bar"></span>
        <span class="rm-rate">${esc(this._tr("why"))}${svgIcon(ICONS.chevron)}</span>
      </button>
      ${open ? `<div class="why-box">${rows}</div>` : ""}
    `;
  }

  _renderTimeline(model, locale) {
    if (this._config?.compact || this._config?.show_history === false) return "";
    const days = model.timeline30d || [];
    if (!days.length) return "";
    const countLabel = model.validDayCount > 0 ? this._tr("days_measured", { n: model.validDayCount }) : this._tr("no_segments");
    const dots = days
      .map((d) => {
        const cls = d.measuring ? "day-dot now" : d.active ? "day-dot hit" : d.isToday ? "day-dot today" : "day-dot";
        const tip = `${fmtDateShort(d.dayStartMs, locale)}: ${d.active ? this._tr("segment_day") : "—"}`;
        return `<span class="${cls}" title="${esc(tip)}"></span>`;
      })
      .join("");

    return `
      <div class="strip">
        <div class="strip-head"><span>${esc(this._tr("history_30d", { n: days.length }))}</span><strong>${esc(countLabel)}</strong></div>
        <div class="dots" style="--days:${days.length}">${dots}</div>
        <div class="strip-ax"><span>${esc(this._tr("days_ago", { d: days.length }))}</span><span>${esc(this._tr("days_ago", { d: Math.round(days.length / 2) }))}</span><span>${esc(this._tr("today"))}</span></div>
      </div>
    `;
  }

  _renderFullCard(model, locale, { closeBtn = false } = {}) {
    return `
      <ha-card class="full ${model.status}">
        ${this._renderHeader(model, locale, closeBtn)}
        <div class="body">
          ${this._renderTiles(model, locale)}
          ${this._renderRooms(model, locale)}
          ${this._renderTimeline(model, locale)}
        </div>
      </ha-card>
    `;
  }

  _applyHtml(html) {
    rcMorph(this.shadowRoot, `<style>${STYLE}</style>${html}`);
    this._fitPill();
  }

  // The results, worked out again only when what they come from changed (unfolding Why? does not), or after a minute
  _model() {
    const { rowsByEntity } = this._history;
    const of = [rowsByEntity, this._config, this._signature(), this._tr("st_no_data"), Math.floor(Date.now() / 60000)];
    if (!this._worked || this._worked.of.some((x, i) => x !== of[i])) this._worked = { of, model: computeEfficiencyModel(this._hass, this._config, rowsByEntity) };
    return this._worked.model;
  }

  _render() {
    if (!this._config) return;
    this._maybeFetchHistory();
    const locale = intlLocale(this._hass, this._config);
    const model = this._model();
    this._applyHtml(this._view(model, locale));
  }
}

export class HomeEfficiencyCard extends HomeEfficiencyBase {
  static getConfigElement() {
    return document.createElement("home-efficiency-card-editor");
  }

  static getStubConfig(hass) {
    const rooms = discoverEfficiencyRooms(hass).slice(0, 4);
    const out = Object.keys(hass?.states || {}).find((id) => /^(sensor|weather)\..*(out|ext|home|meteo)/.test(id));
    return {
      name: "Thermal efficiency",
      ...(out?.startsWith("weather.") ? { weather_entity: out } : out ? { outdoor_temperature: out } : {}),
      ...(rooms.length ? { rooms } : {}),
    };
  }

  _view(model, locale) {
    return this._renderFullCard(model, locale);
  }
}

export class HomeEfficiencyMiniCard extends HomeEfficiencyBase {
  static getConfigElement() {
    return document.createElement("home-efficiency-mini-card-editor");
  }

  static getStubConfig(hass) {
    return HomeEfficiencyCard.getStubConfig(hass);
  }

  _view(model, locale) {
    const ringText = model.grade !== "—" ? model.grade : "—";
    const badgeText = model.avgNormRate !== null ? `${fmtNum(model.avgNormRate, 2, locale)} °C/h` : model.statusText;
    const subParts = [];
    if (model.bestRoom) subParts.push(`${this._tr("best_short")}: ${model.bestRoom.name}`);
    if (model.weakestRoom && model.weakestRoom !== model.bestRoom) subParts.push(`${this._tr("weak_short")}: ${model.weakestRoom.name}`);

    const showZoom = this._config?.zoom !== false;
    const ringAttr = model.moreInfoEntity ? ` data-act="more-info" data-entity="${esc(model.moreInfoEntity)}" role="button" tabindex="0"` : "";

    const miniCard = `
      <ha-card class="mini ${model.status}">
        <div class="mini-row">
          <div class="ring-wrap${model.moreInfoEntity ? " clickable" : ""}"${ringAttr}>
            ${ringGaugeSvg(model.score)}
            <span class="ring-pct">${esc(ringText)}</span>
          </div>
          <div class="mini-info">
            <div class="mini-top">
              <span class="mini-name">${esc(model.title)}</span>
              <span class="pill"><span class="dot"></span><span class="ink">${esc(badgeText)}</span></span>
            </div>
            <div class="mini-sub">${esc(model.missing || subParts.join(" · ") || model.statusText)}</div>
          </div>
          <div class="mini-acts">
            ${showZoom ? `<button class="rbtn" data-act="zoom" data-zoom aria-label="${esc(this._tr("expand"))}">${svgIcon(ICONS.expand)}</button>` : ""}
          </div>
        </div>
      </ha-card>
    `;

    if (!this._expanded) return miniCard;
    return `
      <div class="stack">
        ${miniCard}
        <div class="veil" data-act="close"></div>
        <div class="popup">${this._renderFullCard(model, locale, { closeBtn: true })}</div>
      </div>
    `;
  }
}
