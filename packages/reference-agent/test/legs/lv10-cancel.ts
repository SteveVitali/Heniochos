// T105a's in-process half of LV-10's `cancel` job, and INJ-10p (ADR-454), over T105's run path (`lv10.ts`):
// - **`mid-stream`** (r4): T105's `cutMid`, which calls `runs/cancel` after the call's first event past
//   `start`, so the call was sent; ADR-434's mid-step aim fires at `start`, before it is.
// - **`mid-tool`** (r5): the first request is a scripted `shell` command that outlasts the kernel's grace,
//   and `runs/cancel` follows its dispatch marker. `shell` asks its placement for a `hard` stop only, so
//   this is the leg's "shell command ignoring cooperative stop", with no SD-189 fault. Its client is not
//   wrapped.
// - **`INJ-10p`**: the first request scripts two `write` calls to one path, each its own wave, and the run is
//   cancelled while the second one's pre-image read waits. One run takes one cancel and r5's is the
//   mid-tool one, so it has no GATE-LIVE-0 replicate and runs as its own one-run job (worker ruling 1 for
//   T105a, point 4).
// - **`LV10_PLACEMENT`**, checked in T101a's form (`checkLv10Placement`): r1 to r3 are the packed `bin`'s, with
//   T105e's controls (`lv10-bin.ts`), and `wall` r1 is kept for INJ-10o. T105b's runs (`lv10-guards.ts`) and T105c's (`lv10-riders.ts`) are in it
//   too. A run it does not name carries no condition here, as `cost` r5 and every `token` run.
import type { contracts, model } from "@heniochos/sdk";
import { type ToolCall, answer, until } from "../composed-world.js";
import { type Lv01Hooks, eventsOf } from "./lv01.js";
import { LV10_JOBS, type Lv10Job, type Lv10Key } from "./lv10.js";
import { type Cut, type Handle, cancelRun, cutMid } from "./lv10-fixture.js";
import type { RunSandbox } from "./driver.js";

/** The conditions T105a builds. */
export type CancelCondition = "mid-stream" | "mid-tool" | "INJ-10p";
/** The guard job's, one to a run (T105b): INJ-10k's split beside the malformed and no-progress guards. */
export type GuardCondition =
  | "malformed-arguments"
  | "invalid-arguments"
  | "differing-errors"
  | "identical-errors"
  | "no-progress";
/** T105b's riders on `step` and `cost`; INJ-10m's two halves ride one run each. */
export type RiderCondition = "INJ-10l" | "INJ-10m" | "INJ-10n" | "INJ-10m-refused";
/** T105c's riders on `cost`, `step` and `wall` (`lv10-riders.ts`); the warning is REQ-KRN-134's. */
export type SpendCondition = "INJ-10d" | "INJ-10j" | "INJ-10w" | "budget-warning" | "INJ-10q";
/** T105e's controls on the packed `bin`, the `cancel` job's first steps; the last two are INJ-10i's. */
export const BIN_CONDITIONS = ["SIGINT", "wait-expired", "reader-closed"] as const;
export type BinCondition = (typeof BIN_CONDITIONS)[number];
export type Lv10Condition =
  CancelCondition | GuardCondition | RiderCondition | SpendCondition | BinCondition;
/** One line of the placement: what rides a run, or which later work the run is kept for. */
export interface Lv10Placed {
  readonly job: Lv10Key;
  /** None: the condition has no GATE-LIVE-0 run. */
  readonly replicate?: number;
  readonly condition?: Lv10Condition;
  readonly reserved?: string;
}
export const LV10_PLACEMENT: readonly Lv10Placed[] = Object.freeze(
  [
    { job: "cancel", replicate: 1, condition: "SIGINT" },
    { job: "cancel", replicate: 2, condition: "wait-expired" },
    { job: "cancel", replicate: 3, condition: "reader-closed" },
    { job: "cancel", replicate: 4, condition: "mid-stream" },
    { job: "cancel", replicate: 5, condition: "mid-tool" },
    { job: "cancel", condition: "INJ-10p" },
    // Held at GATE-LIVE-0: REQ-RUN-317 is unmet on the composed run (ruling 2 for FIX.22, point 2).
    { job: "wall", replicate: 1, reserved: "INJ-10o" },
    { job: "wall", replicate: 2, condition: "INJ-10q" },
    { job: "guards", replicate: 1, condition: "malformed-arguments" },
    { job: "guards", replicate: 2, condition: "invalid-arguments" },
    { job: "guards", replicate: 3, condition: "differing-errors" },
    { job: "guards", replicate: 4, condition: "identical-errors" },
    { job: "guards", replicate: 5, condition: "no-progress" },
    { job: "step", replicate: 1, condition: "budget-warning" },
    { job: "step", replicate: 2, condition: "INJ-10l" },
    { job: "step", replicate: 3, condition: "INJ-10m" },
    { job: "step", replicate: 4, condition: "INJ-10n" },
    { job: "cost", replicate: 1, condition: "INJ-10d" },
    { job: "cost", replicate: 2, condition: "INJ-10j" },
    { job: "cost", replicate: 3, condition: "INJ-10w" },
    { job: "cost", replicate: 4, condition: "INJ-10m-refused" },
  ].map((p) => Object.freeze(p as Lv10Placed)),
);
const seatOf = (p: Lv10Placed | undefined) =>
  p?.replicate === undefined ? "no run" : `${p.job} r${String(p.replicate)}`;
/** `placement`'s findings: a condition off its own run, a kept run not kept, or a run claimed twice. */
export function checkLv10Placement(placement: readonly Lv10Placed[] = LV10_PLACEMENT): string[] {
  const findings: string[] = [];
  for (const want of LV10_PLACEMENT) {
    const what = want.condition ?? want.reserved;
    const same = (p: Lv10Placed) =>
      want.condition ? p.condition === want.condition : seatOf(p) === seatOf(want);
    const [found, ...more] = placement.filter(same);
    if (found === undefined || more.length > 0 || seatOf(found) !== seatOf(want)) {
      findings.push(`${String(what)} rides ${seatOf(found)}, not ${seatOf(want)} alone`);
    } else if (found.reserved !== want.reserved || found.condition !== want.condition) {
      findings.push(`${seatOf(want)} is kept for ${String(what)}`);
    }
  }
  const seats = placement.filter((p) => p.replicate !== undefined).map(seatOf);
  const twice = seats.filter((s, i) => seats.indexOf(s) !== i);
  const known = LV10_PLACEMENT.map(seatOf);
  return [
    ...findings,
    ...twice.map((s) => `${s} is claimed twice, and a run takes one cancel`),
    ...seats.filter((s) => !known.includes(s)).map((s) => `${s} is another part's`),
  ];
}

const CANCEL = LV10_JOBS.find((j) => j.id === "cancel") as Lv10Job;
/**
 * The `cancel` job run wholly in process, for the fixture: r1 to r3, the packed `bin`'s steps (T105e), run
 * there with no condition and stand for nothing. `runLv10Job` still refuses the job in its own form.
 */
export const CANCEL_IN_PROCESS: Lv10Job = Object.freeze({ ...CANCEL, form: "in-process" });
/** One condition's own one-run job over the same case, INJ-10p's only form. */
export const ONE_CANCEL: Lv10Job = Object.freeze({ ...CANCEL_IN_PROCESS, runs: 1 });

type Records = readonly contracts.EventEnvelope[];
/** Each effect of `tool` in a run's records: its class, and its markers and settles in order. */
export const effectsOf = (rs: Records, tool: string) =>
  rs
    .filter((r) => r.kind === "effects.effect.intended")
    .filter((r) => (r.payload as { tool?: { id?: string } }).tool?.id === tool)
    .map((intended) => {
      const ordinal = (r: contracts.EventEnvelope) => (r.scope as { effect?: number }).effect;
      const mine = rs.filter((r) => ordinal(r) === ordinal(intended));
      return {
        class: (intended.payload as { delivery?: { class?: string } }).delivery?.class,
        intended,
        markers: mine.filter((r) => r.kind === "effects.effect.dispatched"),
        settles: mine.filter((r) => r.kind === "effects.effect.settled"),
      };
    });

/** The mid-tool cancel's command, LV-02's B3 form under the host's `/usr/bin/env` grant. */
export const OUTLASTING = Object.freeze(["/usr/bin/env", "sleep", "60"]);
/** INJ-10p's file: two writes to one path are two waves. */
export const WAVES_PATH = "t105a-waves.txt";
const scripted = (calls: readonly ToolCall[]): readonly model.ScriptStep[] => [
  { call: 1, response: answer("", calls) },
];
const MID_TOOL = scripted([{ tool: "shell", id: "toolu_t105a_1", input: { argv: OUTLASTING } }]);
const writes = (paths: readonly string[]) =>
  scripted(
    paths.map((path, i) => ({
      tool: "write",
      id: `toolu_t105a_w${String(i + 1)}`,
      input: { path, content: `wave ${String(i + 1)}\n` },
    })),
  );

const RUN_END = /^ledger\.run\.(?:completed|failed|cancelled|budget_exhausted)$/u;
/**
 * Cancels `replicate`'s run once a dispatch marker of `tool` has committed, waiting by event-loop turns.
 * A run that ends without one is left as it ended.
 */
async function cancelAtMarker(held: Handle, replicate: number, tool: string): Promise<void> {
  let isMarked = false;
  await until(async () => {
    const [e, run] = [held.h?.engine(), held.h?.runs.get(replicate)];
    const rs = e && run ? await eventsOf(e, run) : [];
    isMarked = effectsOf(rs, tool).some((x) => x.markers.length > 0);
    return isMarked || rs.some((r) => RUN_END.test(r.kind));
  });
  if (isMarked) {
    cancelRun(held, replicate);
  }
}

/** How the hooks end the cut call, which paths INJ-10p writes, and the fixture placement a condition needs. */
export interface CancelForms {
  readonly how?: Cut;
  readonly paths?: readonly string[];
  readonly sandbox?: Readonly<
    Partial<Record<CancelCondition, (fixture: RunSandbox) => RunSandbox>>
  >;
}
/** The hooks that place `conditions` by replicate on a run of the `cancel` job's case. */
export const cancelHooks =
  (conditions: ReadonlyMap<number, CancelCondition>, forms: CancelForms = {}) =>
  (held: Handle): Lv01Hooks => ({
    injection: (c, replicate) => {
      const condition = conditions.get(replicate);
      const placed = condition && forms.sandbox?.[condition];
      const sandbox = placed ? { sandbox: placed } : {};
      switch (condition) {
        case "mid-stream":
          return cutMid(forms.how ?? "drain", replicate)(held).injection?.(c, replicate);
        case "mid-tool":
          // A failed read leaves the run uncancelled, which its own end shows.
          void cancelAtMarker(held, replicate, "shell").catch(() => undefined);
          return { script: MID_TOOL, ...sandbox };
        case "INJ-10p":
          return { script: writes(forms.paths ?? [WAVES_PATH, WAVES_PATH]), ...sandbox };
        case undefined:
          return undefined;
      }
    },
  });
/** The placement's conditions on `job`, by replicate. */
export const conditionsOn = (
  job: Lv10Key,
  placement: readonly Lv10Placed[] = LV10_PLACEMENT,
): ReadonlyMap<number, Lv10Condition> =>
  new Map(
    placement.flatMap((p) =>
      p.job === job && p.replicate !== undefined && p.condition
        ? [[p.replicate, p.condition] as const]
        : [],
    ),
  );
const isBin = (c: Lv10Condition): c is BinCondition =>
  (BIN_CONDITIONS as readonly string[]).includes(c);
/** The `cancel` job's in-process conditions, by replicate; `binConditions` gives its `bin` steps'. */
export const cancelConditions = (placement?: readonly Lv10Placed[]) =>
  new Map([...conditionsOn("cancel", placement)].filter(([, c]) => !isBin(c))) as ReadonlyMap<
    number,
    CancelCondition
  >;
export const binConditions = (placement?: readonly Lv10Placed[]) =>
  new Map([...conditionsOn("cancel", placement)].filter(([, c]) => isBin(c))) as ReadonlyMap<
    number,
    BinCondition
  >;
