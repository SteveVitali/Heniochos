import "./no-network.js";
// T103's pre-checks P1 to P12 (ADR-432; the reduced scope's deliverable 1 and AC1), each read by its case,
// offline: T44's exchanges, a fixture backend, a fake key (seed 104). P4 is the named real case's
// (`lv02-kill-real.test.ts`). A behavioural case reads what a kill or a restart does; where the scope
// routes a construction to a later part, the case reads the landed anchor it rests on. Each reading and
// its route is in ADR-432:
// - P1 (gap 1; FIX.18's insert reads all eight): the restarted engine's start-up sweep alone asks for a
//   killed eval subject's inputs, before any eval runs, and gets `LiveRuns.run`'s; on them its resume is
//   refused (`unsupported_requirement` at `["mcp","servers"]`), appending nothing, so the subject is never
//   resumed or scored; its header records its operation; the same eval in the new engine replays each
//   trial's start with no launch and refuses its scoring `trial_unknown`; `eval_operation_unmapped` is the
//   eval form's unmapped code.
// - P2: the legs' modules load in a plain Node child only with the resolve hook's `vitest` stand-in.
// - P3 and P11 over one mid-step kill: the custody sidecar exits with its engine child; the cut-off call's
//   close, its reservation released at its bound before the next call, and the body after the resume.
// - P5 (gap 2): a read-only `shell` cut at B3 is taken over and goes no further: its effect stays in doubt.
// - P6 to P10 and P12: the landed anchors their routed parts rest on.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts, deployment, evals, ledger, ledgerSqlite, model, tools } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { NAME, sessionOf } from "./composed-world.js";
import type { Captured } from "./flow-support.js";
import { SCOPE, tempRoot } from "./support.js";
import { RUN_ENDS } from "./legs/dry-run.js";
import {
  type Lv01Job,
  eventsOf,
  lv01Engine,
  lv01Eval,
  lv01Pacer,
  lv01Run,
  runLv01Job,
} from "./legs/lv01.js";
import { fixtureDeps, usd } from "./legs/lv01-fixture-support.js";
import { type ChildMessage, type Kill, killJob, killOnAim } from "./legs/lv02-kill.js";
import { EVAL_CONFIG, evalRoot } from "./legs/manifest.js";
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
/** A run's records, read from its store file once every child is gone. */
async function recordsOf(db: string, run: contracts.RunRef): Promise<Records> {
  const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path: db });
  const out: Records = [];
  try {
    for await (const e of store.read({ kind: "run", ref: run } as never)) {
      out.push(e);
    }
  } finally {
    store.close();
  }
  return out;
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
  it("P1: a restarted engine's sweep asks the host's inputs for a killed eval subject, and its resume is refused", async () => {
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
    const inner = lv01Run(
      f.deps,
      job,
      lv01Pacer(ops),
      snapshots.ok ? snapshots.value : ({} as never),
    );
    const launches: {
      run: string;
      op: string | undefined;
      starting: boolean;
      workspace: unknown;
    }[] = [];
    let up = false;
    const e2 = await lv01Engine(
      f.deps,
      (launch) => {
        const given = inner(launch);
        const { run, operation } = launch;
        const workspace = given.request.placement.workspace;
        launches.push({ run: run.run, op: operation?.id, starting: !up, workspace });
        return given;
      },
      snapshots.ok ? snapshots.value : ({} as never),
      usd("30", 2),
    );
    up = true;
    const layout = deployment.defaultLayout(f.w.host.facts());
    const root = layout.ok ? evalRoot(layout.value) : "";
    // Readings 3, 5 and the score: the same eval replays each start (no launch), its scoring refused.
    const request = lv01Eval(f.deps, job, e2);
    const again = request.ok ? await e2.composition.eval(request.value) : request;
    expect([launches.length, again.ok ? "scored" : again.error.code]).toEqual([1, "trial_unknown"]);
    // Readings 1, 4 and 6: the sweep alone asked for the subject's inputs, `LiveRuns.run`'s, before any eval
    // ran; on them its resume is refused, appending nothing (the subject is never resumed or scored).
    expect(launches).toEqual([{ run: subject.run, starting: false, workspace: [root] }]);
    const kinds = (await eventsOf(e2, subject)).map((x) => x.kind);
    expect(kinds.slice(-1)).toEqual(["ledger.run.suspended"]);
    const got = await sessionOf(e2).runs.get({ run: subject });
    const expectedHead = got.kind === "result" ? (got.value as { head: unknown }).head : undefined;
    const at = { operationId: "op-p1", run: subject, expectedHead };
    const resumed = await sessionOf(e2).runs.resume(at as never);
    const refusal = resumed.kind === "result" ? (resumed.value as Answer).refusal : undefined;
    expect([refusal?.code, refusal?.path]).toEqual(["unsupported_requirement", ["mcp", "servers"]]);
    expect((await eventsOf(e2, subject)).map((x) => x.kind)).toEqual(kinds);
    // Reading 2: the subject's header records its start's operation (`run-created@2`'s `submission`).
    const created = body(of(await eventsOf(e2, subject), "ledger.run.created")[0]);
    expect((created.submission as { operation?: { id?: string } }).operation?.id).toBe(ops[1]);
    // Reading 7: the code for an operation of the eval form that names no case.
    expect(source("sdk/src/defaults/eval-path.ts")).toContain(
      'refusal("eval_operation_unmapped", "the eval\'s operation names no case of its version"',
    );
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
