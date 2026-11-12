// Shared fixture values for the T5 suites: a seeded PRNG and well-formed identity values.

/** A seeded PRNG (mulberry32), so every property run is reproducible. */
export function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const H = (c: string) => `sha256:${c.repeat(64)}` as const;
export const scope = { deployment: "dep-1", tenant: "ten-1", store: "store-1", storeEpoch: 0 };
export const runRef = { scope, run: "run-1" };
export const recordRef = { stream: { kind: "run", ref: runRef }, seq: 3, hash: H("b") };
export const immutableRef = { schema: { id: "heniochos/case@1", digest: H("c") }, digest: H("d") };
