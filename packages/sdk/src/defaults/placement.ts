/**
 * The placement table of the round-1 composition (SD-182; ADR-297; REQ-SEC-521; S3 §3.5 invariant 2):
 * where each authority-bearing component REQ-SEC-521 names runs. Every row names the orchestrator's
 * own process or the custody and broker sidecar the starter forks, never a sandboxed placement, with
 * its basis. It is definition data: the package's tests check it, and the composed REQ-SEC-521 check
 * (T94e) checks it again over the running composition.
 */

/** One authority-bearing component and the process it runs in. */
export interface AuthorityPlacement {
  /** The component, as REQ-SEC-521 lists it. */
  readonly component:
    "decision-point" | "ledger" | "budget-guard" | "broker" | "keystore" | "spawner";
  /** What fills it in the composition. */
  readonly implementation: string;
  /** The orchestrator's own process, or the sidecar child of `startCustodySidecar`; never a sandbox. */
  readonly process: "orchestrator" | "sidecar";
  readonly basis: string;
}

const REQ_SEC_521 =
  "REQ-SEC-521 (S2:1126: authority-bearing components never run inside a sandbox)";
const OUTSIDE_PROFILES =
  "S3:543–550 (invariant 2: the ledger store, the keystore and every policy file are outside every compiled sandbox profile)";

const ROWS: readonly AuthorityPlacement[] = [
  {
    component: "decision-point",
    implementation: "authority: createAuthority's run authority, its admission and its decisions",
    process: "orchestrator",
    basis: REQ_SEC_521,
  },
  {
    component: "ledger",
    implementation: "ledger: createLedger's store and its run writers",
    process: "orchestrator",
    basis: `${REQ_SEC_521}; ${OUTSIDE_PROFILES}`,
  },
  {
    component: "budget-guard",
    implementation: "budget: the execution guard over the run's execution envelope",
    process: "orchestrator",
    basis: REQ_SEC_521,
  },
  {
    component: "broker",
    implementation: "egress: serveBroker in child/sidecar.mjs",
    process: "sidecar",
    basis: `${REQ_SEC_521}; S4:314 (the broker is a component of the sidecar process); REQ-SEC-418 (a forked child, never in-process)`,
  },
  {
    component: "keystore",
    implementation: "keystore: serveCustody in child/sidecar.mjs",
    process: "sidecar",
    basis: `${REQ_SEC_521}; S4:890 (the keystore is served by the broker's custody process); ${OUTSIDE_PROFILES}`,
  },
  {
    component: "spawner",
    implementation:
      "none at C0: spawns are 0, and budget's guard refuses a spawn (spawn_refused; the safety defaults)",
    process: "orchestrator",
    basis: REQ_SEC_521,
  },
];
/** The table, one row per component REQ-SEC-521 names, in its order. */
export const AUTHORITY_PLACEMENTS: readonly AuthorityPlacement[] = Object.freeze(
  ROWS.map((row) => Object.freeze({ ...row })),
);
