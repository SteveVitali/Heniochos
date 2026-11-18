/**
 * The ledger-event envelope's reserved attributes (SD-027; ADR-034; REQ-ARCH-107). A producer may
 * omit any of `resource`, `provenance` and `profile`; the stored envelope records each omitted one
 * as `unknown`, never as zero, an empty value or `not-applicable` (which a producer states
 * explicitly). The envelope shape is `heniochos/event-envelope@1`.
 */
import type { ReservedAttributes } from "./generated/types.js";

/** The reserved attribute names, in envelope order. */
export const RESERVED_ATTRIBUTES = ["resource", "provenance", "profile"] as const;

/** The stored form of a producer's reserved attributes: each one it omitted is `unknown`. */
export function reserveAttributes(given: Partial<ReservedAttributes> = {}): ReservedAttributes {
  return {
    resource: given.resource ?? "unknown",
    provenance: given.provenance ?? "unknown",
    profile: given.profile ?? "unknown",
  };
}
