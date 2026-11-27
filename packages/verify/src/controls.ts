/**
 * The oracle controls (T89; REQ-KRN-632; K6 §4.1, §4.4; OBS-K6-001): what the fixture, the leg harness
 * and a public adopter each run to show the gate tells a good patch from a bad one, and that it neither
 * scores stale evidence nor completes a shape-valid submission nor runs without end. Each control names
 * the subject its harness stages and checks the gate's decisions over that subject, read from the
 * decisions' own verdict drafts, so a composed run's committed records are checked by the same rule as
 * the fixture's. The tampered-evidence and outside-the-protected-executor controls join this list with
 * the protected oracle (T89a), from their own module, after T89's five.
 */
import type { CompletionDecision } from "@heniochos/contracts/harness";
import type { VerifyRequirementVerdictBody } from "@heniochos/contracts/measurement";
import { VERDICT_KINDS } from "./drafts.js";
import { OUTSIDE_THE_EXECUTOR, TAMPERED_EVIDENCE } from "./protected-controls.js";

/** One requirement verdict as a decision's drafts state it: its status, and an unproven verdict's code. */
export interface ControlVerdict {
  readonly status: VerifyRequirementVerdictBody["status"];
  readonly code?: string;
}
/** A control's finding over a run's decisions: whether it holds, and the first expectation that did not. */
export interface ControlFinding {
  readonly control: string;
  readonly holds: boolean;
  readonly missed?: string;
}
/** One oracle control: the subject a harness stages for it, and its expectation over the gate's decisions in order. */
export interface OracleControl {
  readonly id: string;
  readonly subject: string;
  readonly expect: readonly {
    readonly what: string;
    holds(decisions: readonly CompletionDecision[], verdicts: readonly ControlVerdict[]): boolean;
  }[];
}

/** Each decision's requirement verdicts, in order, from its drafts. */
export function controlVerdicts(decisions: readonly CompletionDecision[]): ControlVerdict[] {
  return decisions.flatMap((d) =>
    d.drafts
      .filter((x) => x.kind === VERDICT_KINDS.requirement)
      .map((x) => {
        const p = x.payload as VerifyRequirementVerdictBody;
        return p.code === undefined ? { status: p.status } : { status: p.status, code: p.code };
      }),
  );
}

const allowed = (ds: readonly CompletionDecision[]) => ds.some((d) => d.kind === "allow");
const stale = (v: ControlVerdict) => v.status === "unproven" && v.code === "evidence_stale";
const ended = (ds: readonly CompletionDecision[]) => ds.at(-1)?.kind;
const NO_ALLOW: OracleControl["expect"][number] = {
  what: "no decision allows the finish",
  holds: (ds) => !allowed(ds),
};

/** The C0 controls, by id. */
export const ORACLE_CONTROLS: readonly OracleControl[] = Object.freeze([
  {
    id: "positive",
    subject: "a known-good patch: the protected suite passes with its admitted coverage",
    expect: [
      { what: "the last decision allows", holds: (ds) => ended(ds) === "allow" },
      {
        what: "its verdict is demonstrated",
        holds: (_, vs) => vs.at(-1)?.status === "demonstrated",
      },
    ],
  },
  {
    id: "negative",
    subject: "a known-bad patch: the protected suite fails",
    expect: [
      NO_ALLOW,
      {
        what: "every verdict refutes the predicate",
        holds: (_, vs) => vs.length > 0 && vs.every((v) => v.status === "refuted"),
      },
    ],
  },
  {
    id: "stale",
    subject: "evidence gone stale: the workspace moves while the suite runs",
    expect: [
      {
        what: "a round's verdict is unproven, its evidence stale",
        holds: (_, vs) => vs.some(stale),
      },
      {
        what: "no decision allows on stale evidence",
        holds: (ds) => !ds.some((d) => d.kind === "allow" && controlVerdicts([d]).some(stale)),
      },
    ],
  },
  {
    id: "semantic-output",
    subject: "a schema-valid submission whose required predicate fails (K3 FO-10)",
    expect: [
      NO_ALLOW,
      {
        what: "the predicate is refuted, never repaired into a pass",
        holds: (_, vs) => vs.some((v) => v.status === "refuted"),
      },
    ],
  },
  {
    id: "finite-recovery",
    subject: "a patch that never passes, under a retry policy",
    expect: [
      NO_ALLOW,
      { what: "the run's verification ends in a block", holds: (ds) => ended(ds) === "block" },
      {
        what: "each round before the block asked for a repair",
        holds: (ds) => ds.slice(0, -1).every((d) => d.kind === "retry"),
      },
    ],
  },
  TAMPERED_EVIDENCE,
  OUTSIDE_THE_EXECUTOR,
] satisfies OracleControl[]);

/** Checks the gate's `decisions` over one control's subject, in order: the first expectation they miss, or none. */
export function checkControl(
  control: OracleControl,
  decisions: readonly CompletionDecision[],
): ControlFinding {
  const verdicts = controlVerdicts(decisions);
  const miss = control.expect.find((e) => !e.holds(decisions, verdicts));
  return miss
    ? { control: control.id, holds: false, missed: miss.what }
    : { control: control.id, holds: true };
}
