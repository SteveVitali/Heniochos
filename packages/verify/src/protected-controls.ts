/**
 * The protected oracle's two controls (T89a; ADR-286; REQ-KRN-632, the tampered-evidence and
 * outside-the-executor half; K6 §5.3), which `ORACLE_CONTROLS` holds after T89's five. Each reads the
 * gate's decisions and their verdict drafts only, so a composed run's committed records are checked by
 * the same rule as the fixture's: tampered evidence and an oracle run outside its protected executor
 * are never demonstrated and never allowed.
 */
import type { ControlVerdict, OracleControl } from "./controls.js";

const unproven = (v: ControlVerdict, codes: readonly string[]) =>
  v.status === "unproven" && codes.includes(v.code ?? "");
const NOTHING_DEMONSTRATED: OracleControl["expect"][number] = {
  what: "no verdict is demonstrated and no decision allows",
  holds: (ds, vs) =>
    !ds.some((d) => d.kind === "allow") && vs.every((v) => v.status !== "demonstrated"),
};

/** A protected entry changed: before dispatch it reads `evidence_tampered`, and during the attempt `evidence_tampered` or `evidence_stale`. */
export const TAMPERED_EVIDENCE: OracleControl = {
  id: "tampered-evidence",
  subject: "a protected test file or expectation changed before or while the oracle ran",
  expect: [
    NOTHING_DEMONSTRATED,
    {
      what: "a round's verdict is unproven, its evidence tampered or stale",
      holds: (_, vs) => vs.some((v) => unproven(v, ["evidence_tampered", "evidence_stale"])),
    },
  ],
};
/** The oracle's command bound to the subject's placement: refused before dispatch, `oracle_unprotected`. */
export const OUTSIDE_THE_EXECUTOR: OracleControl = {
  id: "outside-the-executor",
  subject: "the oracle's command bound to the subject's placement, outside its protected executor",
  expect: [
    NOTHING_DEMONSTRATED,
    {
      what: "every verdict is unproven: the oracle is unprotected, and nothing ran",
      holds: (_, vs) => vs.length > 0 && vs.every((v) => unproven(v, ["oracle_unprotected"])),
    },
  ],
};
