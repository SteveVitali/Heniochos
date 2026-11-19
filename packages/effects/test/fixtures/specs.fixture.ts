// Shared spec fixtures for T28's cases. Synthetic values only.
import type { EffectSpec } from "@heniochos/contracts/run";

export const spec = (over: Partial<EffectSpec> = {}): EffectSpec =>
  ({ class: "idempotent", idempotency: "key", boundary: "external", ...over }) as EffectSpec;
export const code = (r: { readonly ok: boolean; readonly error?: { readonly code: string } }) =>
  r.ok ? "ok" : r.error?.code;
export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export const RUN = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a60";
export const PROBE = {
  tool: "acme-lookup",
  by: "key",
  consistency: "read-your-writes",
} as unknown as NonNullable<EffectSpec["probe"]>;
export const UNDO = {
  tool: "acme-undo",
  from: "preimage",
  absenceSafe: true,
} as unknown as NonNullable<EffectSpec["compensation"]>;
/** A keyed argument digest. */
export const ARGS = (c: string) => `hmac-sha256:${c.repeat(64)}` as const;
