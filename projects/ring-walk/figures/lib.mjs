// Shared simulation for the ring-walk figures. Deterministic: seeded PRNG
// only, no Math.random() or Date.now().

export const N = 60; // ring size
export const SIGMA = 3.0; // increment scale
export const T = 4000; // steps
export const BURN = 200; // discarded transient
export const SEED = 20261230;

// mulberry32: tiny seeded PRNG
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Box-Muller Gaussian from the seeded uniforms
export function randn(rng) {
  const u = Math.max(rng(), 1e-12), v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function simulateWalk(n, sigma, T, seed) {
  const rng = mulberry32(seed);
  const w = new Float64Array(T);
  w[0] = Math.floor(rng() * n);
  for (let t = 1; t < T; t++) {
    w[t] = (((w[t - 1] + Math.round(sigma * randn(rng))) % n) + n) % n;
  }
  return w;
}

export function visitCounts(w, from, n) {
  const c = new Array(n).fill(0);
  for (let t = from; t < w.length; t++) c[w[t]]++;
  return c;
}
