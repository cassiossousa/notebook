// Pure simulation helpers for the ring-walk figures. No DOM needed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  N, SIGMA, T, BURN, SEED,
  mulberry32, randn, simulateWalk, visitCounts
} from './lib.mjs';

test('mulberry32 is deterministic per seed', () => {
  const a = mulberry32(42), b = mulberry32(42), c = mulberry32(43);
  for (let i = 0; i < 10; i++) {
    const va = a(), vb = b(), vc = c();
    assert.equal(va, vb);
    assert.notEqual(va, vc);
  }
});

test('mulberry32 outputs stay in [0, 1)', () => {
  const rng = mulberry32(SEED);
  for (let i = 0; i < 1000; i++) {
    const v = rng();
    assert.ok(v >= 0 && v < 1);
  }
});

test('randn produces finite values from a seeded rng', () => {
  const rng = mulberry32(SEED);
  for (let i = 0; i < 100; i++) {
    assert.ok(Number.isFinite(randn(rng)));
  }
});

test('simulateWalk is deterministic and stays on the ring', () => {
  const walkA = simulateWalk(N, SIGMA, T, SEED);
  const walkB = simulateWalk(N, SIGMA, T, SEED);
  assert.equal(walkA.length, T);
  assert.deepEqual(Array.from(walkA), Array.from(walkB));
  for (const x of walkA) {
    assert.ok(Number.isInteger(x) && x >= 0 && x < N);
  }
});

test('visitCounts sums to the post-burn-in length', () => {
  const w = simulateWalk(N, SIGMA, T, SEED);
  const counts = visitCounts(w, BURN, N);
  assert.equal(counts.length, N);
  assert.equal(counts.reduce((a, b) => a + b, 0), T - BURN);
});
