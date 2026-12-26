// Evaluates the bundled card source in a sandbox with minimal DOM stand-ins.
import vm from "node:vm";
import { source } from "./source.mjs";

const fakeRoot = () => ({
  innerHTML: "",
  listeners: {},
  addEventListener(type, fn) {
    this.listeners[type] = fn;
  },
  querySelector() {
    return null;
  },
  querySelectorAll() {
    return [];
  },
});

export const load = () => {
  const registry = new Map();
  class HTMLElement {
    attachShadow() {
      this.shadowRoot = fakeRoot();
      return this.shadowRoot;
    }
    dispatchEvent(ev) {
      (this.events ||= []).push(ev);
    }
    appendChild(child) {
      (this.children ||= []).push(child);
    }
  }
  class CustomEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.detail = init.detail;
    }
  }
  const docListeners = {};
  const sandbox = {
    HTMLElement,
    CustomEvent,
    Intl,
    console: { info() {}, warn() {} },
    customElements: { get: (t) => registry.get(t), define: (t, c) => registry.set(t, c) },
    document: {
      createElement: (t) => (registry.has(t) ? new (registry.get(t))() : { tagName: t.toUpperCase(), addEventListener() {} }),
      addEventListener: (type, fn) => (docListeners[type] ||= new Set()).add(fn),
      removeEventListener: (type, fn) => docListeners[type]?.delete(fn),
    },
    setTimeout,
    clearTimeout,
    setInterval: () => 0,
    clearInterval() {},
    addEventListener() {},
    removeEventListener() {},
    fireDocument: (type, ev) => {
      for (const fn of [...(docListeners[type] || [])]) fn(ev);
    },
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  return vm.runInContext(
    `${source}
    ({ STRINGS, LANGUAGES, computeEfficiencyModel, withActions, analyzeRoomCooling, discoverEfficiencyRooms,
       houseThermalArtSvg, ringGaugeSvg,
       HomeEfficiencyCard: customElements.get("home-efficiency-card"),
       HomeEfficiencyMiniCard: customElements.get("home-efficiency-mini-card"),
       HomeEfficiencyCardEditor: customElements.get("home-efficiency-card-editor"),
       HomeEfficiencyMiniCardEditor: customElements.get("home-efficiency-mini-card-editor"),
       fireDocument, window })`,
    sandbox,
    { filename: new URL("../src/index.js", import.meta.url).pathname },
  );
};
