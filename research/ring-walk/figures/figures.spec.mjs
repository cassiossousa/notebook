// Figure modules must return a Plot figure element containing an <svg>.
// dom-setup must be imported before the figure modules so Plot has a DOM.
import '../../../scripts/dom-setup.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('trajectory figure renders an svg', async () => {
  const { default: trajectory } = await import('./trajectory.mjs');
  const fig = trajectory();
  assert.equal(fig.tagName, 'FIGURE');
  const svg = fig.querySelector('svg');
  assert.ok(svg, 'figure contains an svg element');
  assert.match(fig.outerHTML, /Walker position over time/);
});

test('histogram figure renders an svg', async () => {
  const { default: histogram } = await import('./histogram.mjs');
  const fig = histogram();
  assert.equal(fig.tagName, 'FIGURE');
  assert.ok(fig.querySelector('svg'), 'figure contains an svg element');
  assert.match(fig.outerHTML, /Visit counts/);
});
