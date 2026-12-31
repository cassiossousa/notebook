// End-to-end: the renderer regenerates committed SVGs deterministically.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const script = join(root, 'scripts', 'render-figures.mjs');
const svgDir = join(root, 'research', 'ring-walk', 'figures');

function run() {
  return execFileSync(process.execPath, [script], { cwd: root, encoding: 'utf8' });
}

test('render-figures writes svg files for every figure module', () => {
  const out = run();
  assert.match(out, /rendered 2 figure\(s\)/);
  for (const name of ['trajectory', 'histogram']) {
    const svg = readFileSync(join(svgDir, `${name}.svg`), 'utf8');
    assert.ok(svg.startsWith('<svg xmlns='), `${name}.svg is an svg`);
  }
});

test('render-figures is deterministic', () => {
  const before = readFileSync(join(svgDir, 'trajectory.svg'));
  run();
  const after = readFileSync(join(svgDir, 'trajectory.svg'));
  assert.deepEqual(after, before);
});
