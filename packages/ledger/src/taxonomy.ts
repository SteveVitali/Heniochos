/**
 * The C0 taxonomy (REQ-RUN-213, REQ-RUN-115; R1 §5.2; R2:971; ADR-103). R1's sixteen families,
 * mapped onto the registered kinds by owning part and noun. At C0 the ledger admits families 1–7,
 * 9, 11, 14's score kinds and a scoring run's `evals.verifier.started` (T91), 15's redaction and erasure, 16, the control family (`kernel.*`) and
 * `compose.plan.bound`. Families 8, 10, 12 and 13 and the other composition, measurement and
 * maintenance kinds start at C1, and `supply_chain.*` decisions stay out of the ledger at C0 as
 * committed audit files (OQ-07 #1). A kind outside every family, a part's kind that postdates R1
 * (`tools.*`, `trust.*`, the D.3 store records), takes the tier its owner states.
 */

/** A kind's family and whether the C0 taxonomy admits it. */
export interface Family {
  readonly family: string;
  readonly c0: boolean;
}

const FAMILIES: readonly (readonly [RegExp, string, boolean])[] = [
  [/(?:^|\.|_)delta$/u, "16 stream deltas", true],
  [/^ledger\.run\./u, "1 run lifecycle", true],
  [/^ledger\.(?:turn|step)\./u, "2 scope structure", true],
  [/^(?:ledger\.input|scheduler\.signal)\./u, "3 principal input and signals", true],
  [/^model\./u, "4 model calls", true],
  [/^effects\./u, "5 effects", true],
  [/^(?:authority|approval)\./u, "6 authority decisions", true],
  [/^budget\./u, "7 budget", true],
  [/^scheduler\.(?:timer|wait)\./u, "8 timers and waits", false],
  [/^context\./u, "9 context and transcript", true],
  [/^(?:ledger\.artifact|sandbox\.snapshot)\./u, "10 artifacts and snapshots", false],
  [/^(?:sandbox|egress)\./u, "11 compute", true],
  [/^(?:subagents|workflows)\./u, "12 coordination", false],
  [/^hosting\./u, "13 hosted-participant facts", false],
  [/^evals\.score\./u, "14 measurement: score kinds", true],
  // A scoring run's first event, by exact name (E3:484; SD-161; T91 ruling 2; ADR-290).
  [/^evals\.verifier\.started$/u, "14 measurement: a scoring run's verifier start", true],
  [/^(?:evals|experiments)\./u, "14 measurement: other kinds", false],
  [/^ledger\.(?:redaction|erasure)\./u, "15 maintenance: redaction and erasure", true],
  [/^ledger\.(?:retention|projection|position)\./u, "15 maintenance: other kinds", false],
  [/^kernel\./u, "control (K1)", true],
  [/^compose\.plan\.bound$/u, "composition: compose.plan.bound (K7)", true],
  [/^compose\./u, "composition: other kinds", false],
  [/^supply_chain\./u, "supply-chain decisions (committed audit files, OQ-07 #1)", false],
];

/** The family of `kind` and its C0 admission, or null for an extension kind or one outside R1's families. */
export function taxonomyOf(kind: string): Family | null {
  if (kind.startsWith("_")) {
    return null;
  }
  for (const [pattern, family, c0] of FAMILIES) {
    if (pattern.test(kind)) {
      return { family, c0 };
    }
  }
  return null;
}

/**
 * Authority decisions, approvals and effect outcomes (REQ-RUN-106): each is `durable` with `audit`
 * retention. Retention durations are deployment policy (R2 §7, L6), so no other class is known to
 * keep a record at least as long as `audit`.
 */
export const mustAudit = (kind: string): boolean =>
  /^(?:authority\.(?:decision|approval)\.|approval\.|effects\.effect\.(?:settled|resolved)$)/u.test(
    kind,
  );
