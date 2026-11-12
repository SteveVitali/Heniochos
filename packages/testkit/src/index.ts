/**
 * `testkit` (spec §4.4): EvidenceCell execution evidence and the per-part conformance kits, staged
 * S0–S6, that every part runs against the shared bare loop. This is the package's scaffold (T7):
 * its public surface lands with the evidence model (T17), the bare loop and seam fakes (T18), the
 * stage runner (T19) and the fixtures and oracles (T20), so it exports nothing yet.
 *
 * Its one graph dependency is `contracts` (a peer at the caret major). `contracts` never depends on
 * `testkit`, so its S0 stage runs from the testkit and CI side (ADR-045). Module evaluation stays
 * free of side effects (spec §2.4 invariant 5).
 */
export {};
