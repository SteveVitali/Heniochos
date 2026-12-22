import "./no-network.js";
// T94i's eval path (ADR-313; AC1 to AC3; D-T91-5; D-T92-3): `LiveCoreComposition.eval` over the composed
// engine and the store. Each subject is found from its operation id and starts through `launch` on a
// fresh workspace holding its case's files and protected tests under the forbid layer; it ends, and is
// scored in its own scoring run, whose header holds the verifier's grants and whose verifier runs in a
// placement of its own, its one effect decided on the scoring run. Every subject and verifier runs on
// the fixture backend; the model calls are T94e's scripted exchanges; every root is temporary.
import { existsSync } from "node:fs";
import { type ContentRef, type RunRef, digest } from "@heniochos/contracts";
import { DEFAULT_TRIAL_POLICY, type LocalTaskReport, trialId } from "@heniochos/evals";
import { testKeystore, uuidv7 } from "@heniochos/ledger";
import { describe, expect, it, vi } from "vitest";
import { startRun } from "../src/defaults/composed-run.js";
import { evalPath } from "../src/defaults/eval-path.js";
import { VERIFIER_PLACEMENT } from "../src/defaults/eval-scorer.js";
import {
  PLACEMENT,
  ROUTE_PATH,
  backend,
  depsOf,
  exchange,
  requestOf,
  seamsFor,
} from "./composed-support.js";
import {
  CASES,
  CODING,
  DATASET,
  type EvalWorld,
  ONE,
  evalWorld,
  eventsOf,
} from "./eval-support.js";
import { compose, world } from "./live-support.js";

type Trial = LocalTaskReport["trials"][number];
const kinds = (es: readonly { kind: string }[]) => es.map((e) => e.kind);
const subjectOf = (t: Trial) => t.attempts.at(-1)?.run as RunRef;
const reading = (t: Trial | undefined) =>
  t?.scoring.record.notScorable?.value ?? t?.scoring.record.outcome.kind;
const codeOf = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? "ok" : r.error?.code);
/** The store's run streams. */
const runsIn = async (e: EvalWorld) =>
  (await ok(e.k.c.store()).ledger.reader.streams()).filter((s) => s.kind === "run").length;
const ok = <T>(r: { ok: true; value: T } | { ok: false; error: unknown }): T => {
  if (!r.ok) {
    throw new Error(JSON.stringify(r.error));
  }
  return r.value;
};
const ran = async (e: EvalWorld, over: Parameters<EvalWorld["request"]>[0] = {}) =>
  ok(await e.k.c.eval(e.request(over)));
/** Whether the profile denies a write to each file under `root` by an exact rule (ADR-286 decision 3's form). */
const denies = (profile: unknown, root: string, files: readonly string[]) => {
  type Rule = { path: string; match: string };
  const deny = (profile as { fs?: { write?: { deny?: Rule[] } } }).fs?.write?.deny;
  return files.every((f) => deny?.some((d) => d.path === `${root}/${f}` && d.match === "exact"));
};
/** Case n's protected test, and the verifier's result file. */
const protectedOf = (n: number) => [`tests/${"ab"[n]}.test.ts`, "logs/verifier/reward.json"];
/** The runner's reads of each subject's head, and the commits each subject's run took (ADR-291). */
async function readsAndCommits(e: EvalWorld, go: () => Promise<LocalTaskReport>) {
  const store = ok(e.k.c.store());
  const head = vi.spyOn(store.ledger.reader, "head");
  try {
    const report = await go();
    return {
      report,
      counts: await Promise.all(
        report.trials.map(async (t) => ({
          // The runner's own reads carry its call options; a wake-up's read carries none.
          reads: head.mock.calls.filter(
            (args) => args.length === 2 && (args[0] as RunRef).run === subjectOf(t).run,
          ).length,
          commits: (await eventsOf(e.k, subjectOf(t))).length,
        })),
      ),
    };
  } finally {
    head.mockRestore();
  }
}
/** The case ADR-291's consequences bound: no subject is read more often than its run committed. */
const bounded = (counts: readonly { reads: number; commits: number }[]) =>
  counts.every((c) => c.reads > 0 && c.reads <= c.commits + 1);

describe("sdk: the eval field (T94i, AC1)", () => {
  it("answers engine_unavailable before the engine role is ready", async () => {
    const c = compose(world("eval-unready"));
    expect(codeOf(await c.eval({} as never))).toBe("engine_unavailable");
  });
});

describe("sdk: the eval path over the composed engine (T94i, AC1 to AC3)", () => {
  it("starts each case's subject through launch on its own workspace and scores it in its own scoring run", async () => {
    const e = await evalWorld("eval-bindings");
    const { report, counts } = await readsAndCommits(e, () => ran(e));
    // The runner reads each subject only after a commit-bounded wake (ADR-291).
    expect(bounded(counts)).toBe(true);
    // Its trial ids are `trialId`'s, so a second runner over the version gives the same ids.
    expect(report.trials.map((t) => t.identity.trial)).toEqual(
      DATASET.cases.map((c) =>
        trialId({ experiment: "exp-t94i", cell: "cell-coding", case: c.case, replicate: 1 }),
      ),
    );
    for (const [n, t] of report.trials.entries()) {
      const run = subjectOf(t);
      const root = `${e.root}/subjects/${t.identity.trial}.1`;
      const subject = await eventsOf(e.k, run);
      // Its task is keyed content of the store; its workspace holds its files and its protected test.
      const task = (subject[0]?.payload as { task?: ContentRef }).task;
      expect(task?.digestDomain).toBe("keyed-content@1");
      expect(kinds(subject)).toContain("sandbox.workspace.materialized");
      for (const f of [...Object.keys(CASES[n]?.files ?? {}), protectedOf(n)[0] as string]) {
        expect(existsSync(`${root}/${f}`)).toBe(true);
      }
      // Its completion gate ran the case's tests.command there, which found the protected test.
      const end = subject.at(-1);
      expect(end?.kind).toBe("ledger.run.completed");
      expect(end?.payload).toMatchObject({ verification: { required: true, status: "passed" } });
      // Its admitted profile denies a write to the protected test and the result file.
      const subjects = e.b.probed.filter(
        (p) => (p as { placement?: string }).placement === PLACEMENT,
      );
      expect(subjects.some((p) => denies(p, root, protectedOf(n)))).toBe(true);
      // Its scoring run: caused by its terminal, the evaluation's principal, the grants record at @2.
      const scoring = await eventsOf(e.k, t.scoring.run);
      const cause = {
        stream: { kind: "run", ref: run },
        seq: end?.seq,
        hash: (end as { hash?: string })?.hash,
      };
      const header = scoring.slice(0, kinds(scoring).indexOf("ledger.run.started") + 1);
      for (const h of header) {
        expect(h.causes).toEqual([cause]);
      }
      expect(scoring[0]?.payload).toMatchObject({ principal: "principal-eval" });
      expect((scoring[0] as { correlate?: { trial?: string } }).correlate?.trial).toBe(
        t.identity.trial,
      );
      const grants = scoring.find((x) => x.kind === "authority.grants.bound");
      expect((grants as { schema?: { id: string } } | undefined)?.schema?.id).toMatch(/@2$/u);
      // ADR-290's order, with the sandbox's records after the header and before the verifier starts.
      const order = kinds(scoring);
      const at = (k: string) => order.indexOf(k);
      expect(at("sandbox.probe.recorded")).toBeGreaterThan(at("ledger.run.started"));
      expect(at("sandbox.session.created")).toBeLessThan(at("evals.verifier.started"));
      expect(at("evals.verifier.started")).toBeLessThan(at("authority.decision.recorded"));
      expect(order.slice(-2)).toEqual(["evals.score.recorded", "ledger.run.completed"]);
      // The verifier's own placement and profile, and its decision a permit with no ask.
      type Placed = { placement: string; profile: string; artifacts?: { index: number }[] };
      const started = scoring.find((x) => x.kind === "evals.verifier.started")?.payload as Placed;
      const probe = subject.find((x) => x.kind === "sandbox.probe.recorded")?.payload as Placed;
      expect(started.placement).toBe(VERIFIER_PLACEMENT);
      expect(started.placement).not.toBe(probe.placement);
      expect(started.profile).not.toBe(probe.profile);
      const decision = scoring.find((x) => x.kind === "authority.decision.recorded");
      expect(JSON.stringify(decision?.payload)).toContain('"permit"');
      expect(order.filter((k) => k.startsWith("authority.approval."))).toEqual([]);
      // Only what this attempt's workspace holds is staged: case a's generated file, never case b's.
      expect(started.artifacts?.map((a) => a.index)).toEqual(n === 0 ? [0, 1] : [0]);
      expect(reading(t)).toBe("scored");
      // The subject's records are unchanged by its scoring.
      expect(await eventsOf(e.k, run)).toEqual(subject);
    }
    // The aggregate equals a count of the stored score records.
    const stored = (
      await Promise.all(report.trials.map(async (t) => kinds(await eventsOf(e.k, t.scoring.run))))
    ).filter((k) => k.includes("evals.score.recorded")).length;
    expect(report.aggregate.map((a) => a.scored)).toEqual([stored]);
    // A score appended to a sealed subject run is refused closed.
    const store = ok(e.k.c.store());
    const first = report.trials[0] as Trial;
    const scored = (await eventsOf(e.k, first.scoring.run)).find(
      (x) => x.kind === "evals.score.recorded",
    ) as unknown as { schema: unknown; payload: unknown };
    const onSubject = await store.ledger.transact(
      [
        {
          to: {
            stream: { kind: "run", ref: subjectOf(first) },
            expected: await store.ledger.reader.head(subjectOf(first)),
          },
          group: [{ kind: "evals.score.recorded", schema: scored.schema, payload: scored.payload }],
        } as never,
      ],
      { producers: [{ part: "evals" }], conversation: "c" } as never,
    );
    expect(JSON.stringify(onSubject)).toContain("closed");
    // The configuration and the inputs, refused as evals refuses them.
    const { config } = e.request();
    const refused = async (over: Parameters<EvalWorld["request"]>[0]) =>
      codeOf(await e.k.c.eval(e.request(over)));
    expect(await refused({ config: { ...config, replicates: 0 } })).toBe("config_invalid");
    expect(await refused({ datasets: undefined as never })).toBe("seam_missing");
    expect(await refused({ version: ok(digest({ none: true })) })).toBe("version_unknown");
    // A spec whose cwd lies outside the eval root is refused before any subject starts.
    const before = await runsIn(e);
    expect(await refused({ verifier: e.verifier({ cwd: `${e.root}-elsewhere/case` }) })).toBe(
      "verifier_cwd_invalid",
    );
    expect(await runsIn(e)).toBe(before);
    // The no-forbid mutant: the host's same inputs, started plainly, are admitted without the eval's
    // layer, and their profile fails the denial check over their own workspace.
    const probed = e.b.probed.length;
    const owner = ok(ok(e.k.c.engine()).connect());
    await owner.call({
      jsonrpc: "2.0",
      id: 9,
      method: "runs/start",
      params: { operationId: "op-plain", definition: { tag: "coding" } },
    } as never);
    const plain = e.b.probed
      .slice(probed)
      .filter((p) => (p as { placement?: string }).placement === PLACEMENT);
    expect(plain.length).toBeGreaterThan(0);
    expect(plain.some((p) => denies(p, `${e.k.w.root}/workspace`, protectedOf(0)))).toBe(false);
  }, 300_000);

  it("scores a tampered instrument and a shared placement not-scorable with nothing run, and denies an ungranted command", async () => {
    const e = await evalWorld("eval-refusals");
    // Each eval its own cell, so its trial ids are new: one engine replays an answered start (ADR-312).
    const one = (cell: string) => ({
      version: ONE.version,
      config: { ...e.request().config, cell },
    });
    const tampered = await ran(e, {
      ...one("cell-tampered"),
      verifier: e.verifier({}, `sha256:${"9".repeat(64)}`),
    });
    expect(reading(tampered.trials[0])).toBe("evidence_tampered");
    e.placement = VERIFIER_PLACEMENT;
    const shared = await ran(e, one("cell-shared"));
    expect(reading(shared.trials[0])).toBe("sandbox_unavailable");
    e.placement = PLACEMENT;
    expect(e.verified()).toBe(0);
    const other = await ran(e, {
      ...one("cell-other"),
      verifier: e.verifier({ argv: ["/fixture/bin/other", "tests/a.test.ts"] }),
    });
    const scoring = await eventsOf(e.k, (other.trials[0] as Trial).scoring.run);
    const decision = scoring.find((x) => x.kind === "authority.decision.recorded");
    expect(JSON.stringify(decision?.payload)).toContain('"deny"');
    expect(kinds(scoring).filter((k) => k.startsWith("authority.approval."))).toEqual([]);
    expect(e.verified()).toBe(0);
  }, 300_000);

  it("re-runs an ending the trial policy re-runs, scoring only the last attempt, and refuses an unmapped eval operation", async () => {
    const failed = {
      ...exchange(ROUTE_PATH),
      response: {
        status: 400,
        headers: { "content-type": "application/json" },
        chunks: [
          JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: "x" } }),
        ],
      },
    };
    const e = await evalWorld("eval-rerun", {
      exchanges: [failed as never, ...Array.from({ length: 8 }, () => exchange(ROUTE_PATH))],
    });
    const { datasets } = e.request();
    let unmapped: Promise<unknown> | undefined;
    let streams = 0;
    // A failed provider exchange ends the subject budget_unpriced, cause policy (it is no aborted call,
    // which T94m.2 charges at its bound); a policy that re-runs that cause once starts a second attempt.
    const { config } = e.request();
    const policy = {
      ...DEFAULT_TRIAL_POLICY,
      policy: { retries: 1, grade: "not-scorable" as const },
    };
    const report = await ran(e, {
      config: { ...config, policy },
      version: ONE.version,
      datasets: {
        // Called once the eval is registered and before its first subject starts.
        get: (v) => {
          unmapped ??= (async () => {
            streams = await runsIn(e);
            const owner = ok(ok(e.k.c.engine()).connect());
            return owner.call({
              jsonrpc: "2.0",
              id: 1,
              method: "runs/start",
              params: { operationId: `trial-${"0".repeat(32)}.1`, definition: { tag: "coding" } },
            } as never);
          })();
          return datasets.get(v);
        },
      },
    });
    expect(JSON.stringify(await unmapped)).toContain("eval_operation_unmapped");
    const t = report.trials[0] as Trial;
    expect(t.attempts.map((a) => a.cause)).toEqual(["policy", "subject"]);
    expect(t.record.attempt).toBe(2);
    expect(t.scoring.scoring.causedBy.run.run).toBe(t.attempts[1]?.run.run);
    // The unmapped operation started nothing: only the two attempts and the scoring run were added.
    expect(await runsIn(e)).toBe(streams + 3);
  }, 300_000);

  it("fails the commit-bounded reads with a wake that resolves at once (the mutant)", async () => {
    const e = await evalWorld("eval-wake");
    const keys = testKeystore();
    const ids = uuidv7();
    // The same eval path over the same composition, its wake replaced; the host's inputs ask it first.
    const mutant = evalPath({
      fields: () => e.k.c,
      custody: () => ({ scoped: () => keys as never, retire: async () => undefined }),
      host: e.k.w.host,
      // The host's inputs, asked past the mutant itself.
      runs: {
        ...e.runs,
        run: (launch) => {
          const asked = e.ask;
          e.ask = undefined;
          try {
            return e.runs.run(launch);
          } finally {
            e.ask = asked;
          }
        },
      },
      ids: () => ids.next(),
      // Resolves at once for its first 64 wake-ups, then as the real one, so the run still ends.
      wake: (real) => {
        let early = 64;
        return (run, after, o) => (early-- > 0 ? Promise.resolve() : real(run, after, o));
      },
    });
    e.ask = mutant.ask;
    const { counts } = await readsAndCommits(e, async () =>
      ok(await mutant.run(e.request({ version: ONE.version }))),
    );
    expect(bounded(counts)).toBe(false);
  }, 300_000);

  it("reaches the runner as subject_not_started while the start-up sweep is pending, recording nothing", async () => {
    const e = await evalWorld("eval-sweep");
    // A run left open in the store, stopped before any progress fact (T94f's form); then the engine drained.
    const definitionDigest = ok(digest(CODING));
    const r = requestOf(e.k.w, 1, CODING);
    const started = ok(
      await startRun(r, depsOf(e.k, seamsFor({ history: [] }), backend()), { definitionDigest }),
    );
    started.run.handle.stop("evicted");
    await started.run.handle.exit;
    await e.k.c.drain(new Date(Date.UTC(2026, 0, 2)).toISOString());
    let release = () => undefined as void;
    const held = new Promise<void>((resolve) => (release = resolve));
    const again = await evalWorld("eval-sweep", { w: e.k.w, before: () => held });
    const before = await runsIn(again);
    const refused = await again.k.c.eval(again.request({ version: ONE.version }));
    expect(codeOf(refused)).toBe("subject_not_started");
    expect(JSON.stringify(refused)).toContain("sweep_pending");
    expect(await runsIn(again)).toBe(before);
    release();
  }, 300_000);
});

describe("sdk: the scoring run under a host network grant (FIX.17, AC2)", () => {
  it("scores the trial of a host whose user layer grants net.fetch: its subject brokered, its verifier with no network", async () => {
    // The loopback literal, on a backend whose record states a loopback hop (ADR-406 decision 1).
    const loopback = {
      kind: "net.fetch",
      scope: { hosts: ["127.0.0.1:9"], methods: ["GET"] },
      mode: "permit",
    };
    const e = await evalWorld("eval-net-grant", { brokerHop: true, grants: () => [loopback] });
    const r = await e.k.c.eval(e.request({ version: ONE.version }));
    // Unfixed, the verifier's admission is refused, so the report is `scoring_run_refused` at `open`.
    const trials = r.ok ? r.value.trials : [];
    expect([codeOf(r), trials.map(reading)]).toEqual(["ok", ["scored"]]);
    const scoring = await eventsOf(e.k, (trials[0] as Trial).scoring.run);
    const started = scoring.find((x) => x.kind === "evals.verifier.started");
    expect([(started?.payload as { network?: string }).network, scoring.at(-1)?.kind]).toEqual([
      "none",
      "ledger.run.completed",
    ]);
    // The grant reached the subject, whose exec placement is brokered; the verifier is probed with none.
    const modes = (id: string) => [
      ...new Set(
        e.b.probed
          .filter((p) => (p as { placement?: string }).placement === id)
          .map((p) => (p as { net?: { mode?: string } }).net?.mode),
      ),
    ];
    expect([modes(PLACEMENT), modes(VERIFIER_PLACEMENT)]).toEqual([["broker"], ["none"]]);
  }, 120_000);
});
