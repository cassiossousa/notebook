// Side-effect module: installs a jsdom DOM on globalThis so Observable
// Plot (and anything DOM-dependent) works under plain Node. Import this
// BEFORE modules that call Plot.plot().
import { JSDOM } from 'jsdom';

const dom = new JSDOM('');
globalThis.window = dom.window;
globalThis.document = dom.window.document;
Object.defineProperty(globalThis, 'navigator', {
  value: dom.window.navigator,
  configurable: true
});
globalThis.Element = dom.window.Element;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.SVGElement = dom.window.SVGElement;
