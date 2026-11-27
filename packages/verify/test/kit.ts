// The verify part's conformance kit (SD-048; ADR-101; T89; REQ-KRN-616, -619, -630, and REQ-KRN-628
// and -632 as T89's parts), for part `verify`, which owes S0–S4 and the `sandboxed-exec` path (K7
// §7.1, STAGE_TABLE).
// - Construction is `createCompletionGate`, the part's one gate; the kit's configuration is its task
//   contract and its two bounds flattened. A configuration without `task`, and deps without `run`,
//   `snapshot` or `validator`, are typed refusals.
// - The deps are a validator's own world of stand-ins (support.ts): its decision point, its effect
//   gate, its placement and its budget, never the loop's seams, since a validation runs under its own
//   authority (REQ-KRN-618); the gate reads the stand-in run's record back.
// - S2 adopts the gate on testkit's bare loop (adopter.ts). S3 runs `VERIFY_CASES`: T87's, T87a's and
//   T89's, the `sandboxed-exec` path over a stand-in placement among them. `verify`'s two kinds are
//   the gate's drafts, which the cases check; the kit's loop appends none.
// - S4 shows `task` taking effect on the decision, and `attempts` and `deadlineMs` each tripping
//   below its boundary and holding at and above it.
// The part has no real backend, so S6 is not applicable. CI-11a runs the kit from a transpiled copy,
// so it imports only public entry points (S1), and nothing outside `contracts`, `testkit` and the part.
import type { TaskContract } from "@heniochos/contracts/harness";
import type { KnobCase, LimitCase, StandaloneKit } from "@heniochos/testkit";
import {
  type CompletionGateDeps,
  type VerifyCompletionGate,
  createCompletionGate,
} from "@heniochos/verify";
import { adopt } from "./adopter.js";
import { VERIFY_CASES } from "./cases.js";
import { RUN, type WorldOptions, candidate, receipt, taskOf, world } from "./support.js";

export interface VerifyKitConfig {
  readonly task: TaskContract;
  readonly attempts: number;
  readonly deadlineMs: number;
}
const CONFIG: VerifyKitConfig = { task: taskOf(), attempts: 3, deadlineMs: 180_000 };
const FAIL = { code: 1, stdout: receipt(3, 1) };
const PASS = { code: 0, stdout: receipt(3, 0) };

/** The construction under test: the gate over `config`'s contract and bounds; a refusal throws typed. */
export function construct(config: VerifyKitConfig, deps: CompletionGateDeps): VerifyCompletionGate {
  return createCompletionGate(
    { task: config.task, limits: { attempts: config.attempts, deadlineMs: config.deadlineMs } },
    deps,
  );
}
/** A validator's own world, reading its record back: the deps a gate is built over. */
function depsOf(options: WorldOptions = {}): CompletionGateDeps {
  const w = world(options);
  return {
    run: RUN,
    validator: w.command,
    snapshot: w.snapshot,
    clock: w.clock,
    history: w.ledger,
  };
}
/** The decisions `make` gives over `n` finishes of a world, each committed as the kernel would. */
async function decisions(
  make: typeof construct,
  config: VerifyKitConfig,
  options: WorldOptions,
  n: number,
) {
  const w = world({ ...options, durable: true });
  const gate = make(config, {
    run: RUN,
    validator: w.command,
    snapshot: w.snapshot,
    clock: w.clock,
    history: w.ledger,
  });
  const out: string[] = [];
  for (let i = 0; i < n; i += 1) {
    const d = await gate.beforeFinish(candidate());
    await w.facts.commit(d);
    out.push(d.kind);
  }
  return out;
}

/** S4's knob: the task contract's own rounds take effect on a failing suite's first decision, through `make`. */
export function knobsFor(make: typeof construct): readonly KnobCase[] {
  return [
    {
      name: "task",
      values: [taskOf(undefined, { maxRounds: 1 }), taskOf(undefined, { maxRounds: 3 })] as never,
      observe: async (_ctx, value) =>
        decisions(
          make,
          { ...CONFIG, task: value as unknown as TaskContract },
          { scripts: [FAIL] },
          1,
        ),
    },
  ];
}
/**
 * S4's limits, through `make`: two failing rounds, then a pass, three rounds allowed. `attempts` trips
 * below 3 (the third attempt is refused) and `deadlineMs`, with each command taking 500 ms, trips at or
 * below 1,000 ms (the third round starts at 1,000 ms).
 */
export function limitsFor(make: typeof construct): readonly LimitCase[] {
  const load = { scripts: [FAIL, FAIL, PASS], tick: 500 };
  const blocked = async (config: VerifyKitConfig) =>
    (await decisions(make, config, load, 3)).at(-1) === "block";
  return [
    { name: "attempts", boundary: 3, fires: (_ctx, v) => blocked({ ...CONFIG, attempts: v }) },
    {
      name: "deadlineMs",
      boundary: 1001,
      fires: (_ctx, v) => blocked({ ...CONFIG, deadlineMs: v }),
    },
  ];
}

export const kit: StandaloneKit<VerifyKitConfig, CompletionGateDeps> = {
  part: "verify",
  tier: "C0",
  config: CONFIG,
  deps: () => depsOf(),
  construct,
  required: { config: ["task"], seams: ["run", "snapshot", "validator"] },
  adopt,
  scenarios: VERIFY_CASES,
  knobs: knobsFor(construct),
  limits: limitsFor(construct),
};
