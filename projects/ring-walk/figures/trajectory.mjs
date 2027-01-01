import * as Plot from '@observablehq/plot';
import { N, SIGMA, T, SEED, simulateWalk } from './lib.mjs';

export default function trajectory() {
  const walk = simulateWalk(N, SIGMA, T, SEED);
  return Plot.plot({
    title: `Walker position over time (n = ${N}, σ = ${SIGMA})`,
    width: 640,
    height: 260,
    y: { domain: [0, N - 1], label: 'state x_t' },
    x: { label: 't', ticks: 10 },
    grid: true,
    marks: [
      Plot.lineY(Array.from(walk, (x, t) => ({ t, x })), {
        x: 't', y: 'x', stroke: '#2b6cb0', strokeWidth: 1
      })
    ]
  });
}
