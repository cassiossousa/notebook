import * as Plot from '@observablehq/plot';
import { N, SIGMA, T, BURN, SEED, simulateWalk, visitCounts } from './lib.mjs';

export default function histogram() {
  const walk = simulateWalk(N, SIGMA, T, SEED);
  const counts = visitCounts(walk, BURN, N);
  return Plot.plot({
    title: 'Visit counts vs. uniform expectation',
    width: 640,
    height: 260,
    y: { label: 'visits', grid: true },
    x: { label: 'state', ticks: 10 },
    marks: [
      Plot.barY(counts.map((c, i) => ({ state: i, visits: c })), {
        x: 'state', y: 'visits', fill: '#2f855a'
      }),
      Plot.ruleY([(T - BURN) / N], { stroke: '#c53030', strokeDasharray: '4 3' })
    ]
  });
}
