/**
 * The flow claim tiers (REQ-SEC-701, REQ-SEC-733, REQ-SEC-734; S5:450, :482, :483; ADR-250). C0's
 * provenance and effect authority, C1's restricted compositions and C2's stronger flow enforcement are
 * three distinct claims, kept apart in the API as they are on the docs page. Each names the evidence
 * layer it has reached and the gates still unrun, and it advances only with that layer's evidence:
 * engineered, then fixture-verified, then live-executed, then public at an operator-approved release
 * gate. Only C0 is built; nothing here enforces a label, and no stronger hosted flow claim is made.
 */

/** The evidence layers a claim advances through, in order (REQ-SEC-734; spec §3.10). */
export const CLAIM_LAYERS = ["engineered", "fixture-verified", "live-executed", "public"] as const;
export type ClaimLayer = (typeof CLAIM_LAYERS)[number];
export interface ClaimTier {
  readonly claim: string;
  readonly built: boolean;
  /** The highest layer this claim's own evidence has reached. */
  readonly layer: ClaimLayer;
  /** The execution gates it waits on, open until they run. */
  readonly open: readonly string[];
}
export const CLAIM_TIERS = Object.freeze({
  C0: Object.freeze({
    claim:
      "provenance and effect authority: every effect is decided against current grants and the floor, and flow labels are recorded, never enforced",
    built: true,
    layer: "fixture-verified",
    open: Object.freeze(["LV-01", "LV-03", "LV-04", "LV-11"]),
  }),
  C1: Object.freeze({
    claim: "restricted compositions",
    built: false,
    layer: "engineered",
    open: Object.freeze(["round 2"]),
  }),
  C2: Object.freeze({
    claim:
      "stronger flow enforcement: closed-flow admission, with no flow engine selected (OBS-S5-003)",
    built: false,
    layer: "engineered",
    open: Object.freeze(["round 3"]),
  }),
} as const satisfies Readonly<Record<"C0" | "C1" | "C2", ClaimTier>>);
