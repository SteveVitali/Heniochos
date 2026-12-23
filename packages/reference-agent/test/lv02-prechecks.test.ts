import "./no-network.js";
// T103's pre-checks P1 to P12 (ADR-432; the reduced scope's deliverable 1 and AC1), each read by its case,
// offline: T44's exchanges, a fixture backend, a fake key (seed 104). P4 is the named real case's
// (`lv02-kill-real.test.ts`). A behavioural case reads what a kill or a restart does; where the scope
// routes a construction to a later part, the case reads the landed anchor it rests on. Each reading and
// its route is in ADR-432:
// - P1 (gap 1), reversed by FIX.18 (ADR-433) into its regression: a restarted engine with no eval
//   bound refuses the killed eval subject's sweep and resume `eval_operation_unmapped`, appending
//   nothing, where T103 read `unsupported_requirement` on `LiveRuns.run`'s inputs; its header
//   records its operation; the same eval there replays each trial's start with no launch and
//   refuses its scoring `trial_unknown`. Restarted again with the eval bound (`LiveCoreDeps.eval`),
//   the start-up sweep alone resumes the subject on its case's inputs, and the eval scores the
//   killed trial once, reading the other back.
// - P2: the legs' modules load in a plain Node child only with the resolve hook's `vitest` stand-in.
// - P3 and P11 over one mid-step kill: the custody sidecar exits with its engine child; the cut-off call's
//   close, its reservation released at its bound before the next call, and the body after the resume.
// - P5 (gap 2): a read-only `shell` cut at B3 is taken over and goes no further: its effect stays in doubt.
// - P6 to P10 and P12: the landed anchors their routed parts rest on.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  type EvalRequest,
  type LiveCoreComposition,
  contracts,
  createLiveCoreComposition,
  evals,
  ledger,
  ledgerSqlite,
  model,
  referenceCodingDefinition,
  referenceConversationDefinition,
  tools,
} from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import type { ReferenceBindings } from "../src/index.js";
import { NAME, sessionOf } from "./composed-world.js";
import type { Captured } from "./flow-support.js";
import { CONFIG, LATER, SCOPE, localIdentity, started, tempRoot } from "./support.js";
import { RUN_ENDS } from "./legs/dry-run.js";
import {
  type Lv01Deps,
  type Lv01Job,
  type Lv01Pacer,
  eventsOf,
  lv01Engine,
  lv01Eval,
  lv01Run,
  runLv01Job,
} from "./legs/lv01.js";
import { fixtureDeps, usd } from "./legs/lv01-fixture-support.js";
import { type ChildMessage, type Kill, killJob, killOnAim, recordsOf } from "./legs/lv02-kill.js";
import { EVAL_CONFIG } from "./legs/manifest.js";
import { holdNext, killAt } from "./legs/seams.js";

const KEY = contracts.fakeCredential("anthropic-api-key", 104);
const PACKAGES = fileURLToPath(new URL("../../", import.meta.url));
const source = (path: string) => readFileSync(join(PACKAGES, path), "utf8");
type Records = contracts.EventEnvelope[];
/** A Session mutation's answer: its class, or its refusal. */
interface Answer {
  readonly class?: string;
  readonly refusal?: { readonly code?: string; readonly path?: readonly unknown[] };
}
const of = (rs: Records, kind: string) => rs.filter((r) => r.kind === kind);
const body = (r: Records[number] | undefined) => (r?.payload ?? {}) as Record<string, unknown>;
/** A pacer admitting every request of a run the job did not start (a resumed subject's). */
const ADMITTED: Lv01Pacer = {
  runs: new Map(),
  refused: [],
  live: () => undefined,
  replicate: () => undefined,
  counted: (_r, client) => client,
  open: async () => undefined,
  done: () => undefined,
  close: () => undefined,
};
/**
 * `lv01Engine`'s engine (`legs/lv01.ts`) over the same world, definitions and run binding,
 * constructed with `request` bound (`LiveCoreDeps.eval`; FIX.18, ADR-433), as a restarted job's
 * engine is.
 */
async function boundEngine(
  deps: Lv01Deps,
  run: ReferenceBindings["run"],
  snapshots: model.BoundSnapshots,
  request: EvalRequest,
): Promise<Captured> {
  const coding = referenceCodingDefinition({ model: deps.model });
  const envelope = { profile: "default@1", set: { budget: { cost_usd: usd("30", 2).amount } } };
  const definitions = {
    coding: {
      ...coding,
      settings: { ...coding.settings, envelope: envelope as never },
      plan: {
        ...coding.plan,
        bindings: { ...coding.plan.bindings, envelope: envelope as never },
        beside: snapshots.bindings,
      },
    },
    conversation: referenceConversationDefinition({ model: deps.model }),
  };
  const identity = localIdentity();
  let composition: LiveCoreComposition | undefined;
  const createComposition = ((c, d) =>
    (composition = createLiveCoreComposition(c, {
      ...d,
      eval: request,
    }))) as typeof createLiveCoreComposition;
  const more = { identity, fetch: deps.transport, run, definitions, createComposition };
  const config = { ...CONFIG, model: deps.model, importedSecrets: [deps.key] };
  const engine = await started(deps.world, more, config);
  const session = () => {
    const opened = identity.openAuthSession();
    if (!opened.ok) {
      throw new Error(opened.error.code);
    }
    return opened.value;
  };
  return { engine, composition: composition as LiveCoreComposition, identity, session };
}
/** A resume of `run` through `e`'s session at its head: the refusal it answers, if any. */
async function resumeOf(e: Captured, run: contracts.RunRef) {
  const got = await sessionOf(e).runs.get({ run });
  const expectedHead = got.kind === "result" ? (got.value as { head: unknown }).head : undefined;
  const at = { operationId: "op-p1", run, expectedHead };
  const resumed = await sessionOf(e).runs.resume(at as never);
  return resumed.kind === "result" ? (resumed.value as Answer).refusal : undefined;
}
/** Each scoring run's trial in `e`'s store, from each header that carries one. */
async function scoringTrials(e: Captured) {
  const store = e.composition.store();
  const out: string[] = [];
  const { reader } = store.ok ? store.value.ledger : { reader: undefined };
  for (const s of (await reader?.streams()) ?? []) {
    const headers = { kinds: ["ledger.run.created"] };
    for await (const h of s.kind === "run" && reader
      ? reader.events(s.ref as never, headers)
      : []) {
      const trial = (h.correlate as { trial?: string } | undefined)?.trial;
      out.push(...(trial ? [trial] : []));
    }
  }
  return out.sort();
}

/** A kill at `aim` and the next child's resume: the kill, the end message and the run's records. */
async function killed(label: string, aim: "mid" | "b3", argv?: readonly string[], endMs?: number) {
  const j = killJob(label, NAME, KEY);
  const out: { kill?: Kill | undefined; end?: ChildMessage | undefined } = {};
  let run: contracts.RunRef | undefined;
  await j.run(async () => {
    const e1 = j.spawned({ mode: "start", aim, ...(argv ? { argv } : {}) }, join(j.root, "k"));
    run = (await e1.next("started"))?.run as contracts.RunRef;
    out.kill = await killOnAim(e1);
    out.end = await j.spawned({ mode: "resume", run }, join(j.root, "k")).next("end", endMs);
  });
  return { ...out, records: run ? await recordsOf(j.db(), run) : [] };
}

describe("the pre-checks (AC1)", () => {
  it("P1, reversed by FIX.18: unbound, a restarted engine refuses a killed eval subject eval_operation_unmapped; bound, its sweep resumes the subject and the trial is scored once", async () => {
    const job: Lv01Job = { case: "ts-07-large-output", runs: 2, kind: "full" };
    const f = fixtureDeps(job);
    const held = holdNext();
    const e1Job = runLv01Job(job, f.deps, {
      injection: (_c, r) => (r === 2 ? { wrap: held.wrap } : undefined),
    });
    await held.reached;
    await killAt(e1Job.engine() as Captured, held);
    const subject = e1Job.runs.get(2) as contracts.RunRef;
    const ops = [1, 2].map(
      (replicate) => `${evals.trialId({ ...EVAL_CONFIG, case: job.case, replicate })}.1`,
    );
    // E2 over the same world, its `run` binding recording each launch it is asked for.
    f.w.env[NAME] = f.deps.world.env[NAME] ?? contracts.fakeCredential("anthropic-api-key", 95);
    const snapshots = model.bindSnapshots(f.deps.prices, f.deps.capabilities);
    const bound = snapshots.ok ? snapshots.value : ({} as never);
    const inner = lv01Run(f.deps, job, ADMITTED, bound);
    const launches: { run: string; op: string | undefined; recorded: string | undefined }[] = [];
    const run: ReferenceBindings["run"] = (launch) => {
      launches.push({
        run: launch.run.run,
        op: launch.operation?.id,
        recorded: launch.recorded?.id,
      });
      return inner(launch);
    };
    const e2 = await lv01Engine(f.deps, run, bound, usd("30", 2));
    // With no eval bound, the sweep and a resume are refused before `LiveRuns.run` is asked,
    // appending nothing: the code FIX.18's (d) names, where T103 read `unsupported_requirement` at
    // `mcp.servers`.
    const kinds = (await eventsOf(e2, subject)).map((x) => x.kind);
    expect(kinds.slice(-1)).toEqual(["ledger.run.suspended"]);
    const refusal = await resumeOf(e2, subject);
    expect([refusal?.code, refusal?.path]).toEqual(["eval_operation_unmapped", ["operation"]]);
    expect((await eventsOf(e2, subject)).map((x) => x.kind)).toEqual(kinds);
    // The subject's header records its start's operation (`run-created@2`'s `submission`).
    const created = body(of(await eventsOf(e2, subject), "ledger.run.created")[0]);
    expect((created.submission as { operation?: { id?: string } }).operation?.id).toBe(ops[1]);
    // The same eval, unbound, replays each start (no launch), its scoring refused, as before.
    const request = lv01Eval(f.deps, job, e2);
    const again = request.ok ? await e2.composition.eval(request.value) : request;
    expect([launches, again.ok ? "scored" : again.error.code]).toEqual([[], "trial_unknown"]);
    await e2.engine.close(LATER);
    // E3, constructed with the eval bound: its start-up sweep alone resumes the subject on its
    // case's inputs, and the eval scores the killed trial once. E2 took the imported key at its
    // start, so E3 is given its own fake one.
    f.w.env[NAME] = contracts.fakeCredential("anthropic-api-key", 118);
    const e3 = await boundEngine(f.deps, run, bound, (request as { value: EvalRequest }).value);
    const report = await e3.composition.eval((request as { value: EvalRequest }).value);
    const trials = report.ok ? report.value.trials : [];
    expect([report.ok, trials.map((t) => t.scoring.record.outcome.kind)]).toEqual([
      true,
      ["scored", "scored"],
    ]);
    expect(launches).toEqual([{ run: subject.run, op: undefined, recorded: ops[1] }]);
    // Resumed once, on the case's inputs: it ran the case's test command (the host's inputs bind no
    // verification in this job), which this fixture backend cannot execute in a re-attached
    // placement, so the subject ends `verification_unavailable`, as T103's B3 kill reads it here
    // (ADR-432).
    const records = await eventsOf(e3, subject);
    expect(records.filter((x) => x.kind === "ledger.run.resumed")).toHaveLength(1);
    const tested = of(records, "effects.effect.intended").map((x) => body(x).tool);
    expect(tested).toContainEqual({ id: "verify.test-command", version: "0.1.0" });
    expect([records.at(-1)?.kind, body(records.at(-1)).reason]).toEqual([
      "ledger.run.failed",
      "verification_unavailable",
    ]);
    // One scoring run per trial attempt in the store: E1's for replicate 1, read back, E3's for 2.
    const trialsOf = ops.map((o) => o.slice(0, -2)).sort();
    expect(await scoringTrials(e3)).toEqual(trialsOf);
  });

  it("P2: the legs' modules load in a plain Node child only with the vitest stand-in", async () => {
    const j = killJob("load", NAME, KEY);
    const plain = j.spawned({ mode: "load", standIn: false }, join(j.root, "plain"));
    const stood = j.spawned({ mode: "load" }, join(j.root, "stood"));
    const [p, s] = [await plain.next("loaded"), await stood.next("loaded")];
    await plain.exited;
    expect([p, plain.child.exitCode, s?.t]).toEqual([undefined, 1, "loaded"]);
    expect(readFileSync(plain.log, "utf8")).toContain("Vitest failed to find");
  });

  const mid = (() => {
    let made: ReturnType<typeof killed> | undefined;
    return () => (made ??= killed("mid", "mid"));
  })();
  it("P3: the custody sidecar exits by itself when its engine child is SIGKILLed", async () => {
    const { kill } = await mid();
    expect([kill?.signal, kill?.drained]).toEqual(["SIGKILL", true]);
  });
  it("P11: the cut-off call is closed and its reservation released at its bound before the next call", async () => {
    const { end, records } = await mid();
    const kinds = records.map((r) => r.kind);
    const at = kinds.indexOf("ledger.run.resumed");
    const failed = body(records.slice(at).find((r) => r.kind === "model.call.failed"));
    expect([failed.error, failed.cost]).toEqual([
      { class: "aborted", retryable: false },
      undefined,
    ]);
    const after = kinds.slice(at);
    const released = of(records.slice(at), "budget.reservation.released");
    expect(released).toHaveLength(1);
    expect(after.indexOf("budget.reservation.released")).toBeLessThan(
      after.indexOf("model.call.requested"),
    );
    const { basis, charged } = body(released[0]) as {
      basis: Record<string, string>;
      charged: { cost_usd: contracts.Decimal };
    };
    expect([basis.input_tokens, basis.output_tokens]).toEqual(["estimated", "estimated"]);
    // Five such charges stay inside the run's USD 0.30 envelope at fixture; the body is under ADR-420's bound.
    const five = contracts.addMoney(usd("0", 0), {
      currency: "USD",
      amount: {
        ...charged.cost_usd,
        coefficient: String(BigInt(charged.cost_usd.coefficient) * 5n),
      },
    });
    expect(contracts.compareMoney(five, usd("30", 2))).toBe("less");
    expect((end?.bodies as number[]).every((n) => n > 0 && n <= 90_000)).toBe(true);
  });

  it("P5: a read-only shell cut at B3 is taken over and goes no further, its effect in doubt", async () => {
    expect(tools.classifyShell({ argv: ["ls"] })).toBe("observe");
    const { kill, end, records } = await killed("b3-ls", "b3", ["ls"], 15_000);
    expect([kill?.signal, end]).toEqual(["SIGKILL", undefined]);
    const after = records.slice(records.findIndex((r) => r.kind === "ledger.run.resumed"));
    expect(after.length).toBeGreaterThan(0);
    expect(after.filter((r) => r.kind.startsWith("effects.") || RUN_ENDS.includes(r.kind))).toEqual(
      [],
    );
    expect(source("sdk/src/defaults/run-tools.ts")).toContain(
      'const REEXECUTED: readonly string[] = ["write", "edit"];',
    );
  });

  it("P6, P7, P9, P10 and P12: the landed anchors the routed parts rest on", () => {
    // P6: materialise writes through `node:fs`, never a handle; an unbound resume is `instruction_not_bound`.
    expect(source("sandbox/src/materialize.ts")).toContain('from "node:fs/promises";');
    expect(source("sandbox/src/materialize.ts")).not.toMatch(/ExecHandle/u);
    expect(source("sdk/src/defaults/run-instructions.ts")).toContain(
      "`instruction.discovered` is refused `instruction_not_bound`.",
    );
    // P7: the composed store port binds no store fault (ambient deps only), so no failed append is public.
    expect(source("sdk/src/defaults/roles.ts")).toContain(
      "store = openSqliteStore({ scope, path: roots.ledger }, deps);",
    );
    // P9: a resume's code identity against the running one, `resume_code_mismatch`, nothing appended.
    expect(source("effects/src/resume.ts")).toMatch(
      /result === "mismatch"\) \{\s+refused = \{\s+code: "resume_code_mismatch"/u,
    );
    // P10: recovery re-executes a recorded edit under its first marker's precondition (ADR-335).
    expect(source("sdk/src/defaults/run-tools.ts")).toContain(
      "the precondition the first marker\n * recorded, so a file already at its post-image reports `alreadyApplied`.",
    );
    // P12: an unanswered approval wait stands `waiting`, `parked` only after `ledger.run.parked`.
    expect(source("ledger/src/sweep.ts")).toMatch(
      /if \(f\.parked\) \{\s+standing = "parked";[\s\S]+standing = f\.ready \? "actionable" : "waiting";/u,
    );
  });

  it("P8: more than one worker over an unfenced store is refused fence_unavailable; the composed store is fenced", () => {
    const memory = ledger.createMemoryStore({ scope: SCOPE });
    const bare = {
      ...memory,
      describe: () => ({
        ...memory.describe(),
        capabilities: { ...memory.describe().capabilities, atomicFencedAppend: false },
      }),
    };
    const refused = (() => {
      try {
        ledger.createLedger({ workers: 2 }, { store: bare as never });
        return undefined;
      } catch (e) {
        return (e as contracts.RefusedError).refusal?.code;
      }
    })();
    const sqlite = ledgerSqlite.openSqliteStore({
      scope: SCOPE,
      path: join(tempRoot("p8"), "l.db"),
    });
    const fenced = sqlite.describe().capabilities.atomicFencedAppend;
    sqlite.close();
    expect([refused, fenced]).toEqual(["fence_unavailable", true]);
    // The composed store port opens the ledger with no `workers`, so no public input asks for more.
    expect(source("sdk/src/defaults/roles.ts")).toContain(
      "const ledger = createLedger({}, { ...deps, store, keystore, host: localHost() });",
    );
  });
});
