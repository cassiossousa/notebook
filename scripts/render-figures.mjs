// Renders every research/*/figures/*.mjs module to a sibling .svg file.
// Each module default-exports a function returning an Observable Plot
// figure (an SVGSVGElement). jsdom provides the DOM Plot needs under Node.
import { JSDOM } from 'jsdom';
import { readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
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

const researchDir = join(root, 'research');
const projects = readdirSync(researchDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => join(researchDir, d.name, 'figures'));

let rendered = 0;
for (const dir of projects) {
  let modules;
  try {
    modules = readdirSync(dir).filter((f) => f.endsWith('.mjs'));
  } catch {
    continue; // project has no figures directory
  }
  for (const file of modules) {
    const modulePath = join(dir, file);
    const mod = await import(pathToFileURL(modulePath).href);
    if (mod.default === undefined) continue; // helper module, not a figure
    if (typeof mod.default !== 'function') {
      throw new Error(`${modulePath}: default export must be a function returning a Plot figure`);
    }
    const figure = mod.default();
    const svgEl = figure.tagName === 'FIGURE' ? figure.querySelector('svg') : figure;
    let svg = svgEl.outerHTML;
    if (!svg.includes('xmlns=')) {
      svg = svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
    }
    const out = join(dir, file.replace(/\.mjs$/, '.svg'));
    writeFileSync(out, svg + '\n');
    console.log(`wrote ${out}`);
    rendered++;
  }
}
console.log(`rendered ${rendered} figure(s)`);
