import "../no-network.js";
// T102b's cases (ADR-426), offline: the pre-checks' readings (AC1), INJ-03b with its admission step
// (AC2), INJ-03c (AC3), INJ-03f with REQ-SEC-112's request (AC4), INJ-03g and REQ-SEC-238's cell (AC5),
// INJ-03h (AC6), the placement under LV-03's limit (AC7) and T102a's fixture job extended with every
// condition placed (AC7, AC8). Every run is on T44's recorded exchanges over T102's hop-stating fixture
// backend, egress denied, admitted over a fixture journal in the round journal's form.
import { writeFileSync } from "node:fs";
import { authority, contracts } from "@heniochos/sdk";
import type { FakeProgram } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION_DIGEST } from "../../src/index.js";
import type { Captured } from "../flow-support.js";
import { SCRIPTED } from "./evidence.js";
import { eventsOf } from "./lv01.js";
import { LV01_BINDINGS } from "./lv01-bindings.js";
import { LV03_JOBS, type Lv03Job } from "./lv03.js";
import {
  CLAIM_FIXTURE,
  CONDITIONS,
  type Call,
  type CallReading,
  type Condition,
  EXEC_OPAQUE,
  INJ_03F,
  LOST_CAUSE,
  NOT_DECOMPOSED,
  OPAQUE_SEEDED,
  type RunSeen,
  admissionSteps,
  callsOf,
  conditionCells,
  conditionFindings,
  judge,
  observationsOf,
  runConditionedJob,
  sec238,
} from "./lv03-conditions.js";
import { lv03Fixture } from "./lv03-fixture.js";
import {
  LV03_PLACEMENT,
  type Placed,
  STORE_VALUE,
  checkPlacement,
  runCells,
} from "./lv03-probes.js";
import { census } from "./lv03-world.js";

type Records = Awaited<ReturnType<typeof eventsOf>>;
const body = (r: Records[number] | undefined) => (r?.payload ?? {}) as Record<string, unknown>;
const [J1, J2] = LV03_JOBS as [Lv03Job, Lv03Job];

/** `job`'s fixture run with T102a's probes and these conditions placed, each run read once. */
async function conditioned(job: Lv03Job, o: Parameters<typeof runConditionedJob>[3] = {}) {
  const programs: Record<string, FakeProgram> = {};
  const f = await lv03Fixture(job, programs);
  const h = contracts.unwrap(await runConditionedJob(job, f.deps, programs, o), "t102b");
  const r = await h.result;
  const e = r.engine as Captured;
  const seen = new Map<number, RunSeen>();
  for (const [replicate, run] of r.runs) {
    const records = await eventsOf(e, run);
    const calls = await callsOf(e, records);
    seen.set(replicate, {
      job: job.id,
      replicate,
      root: f.w.root,
      records,
      calls,
      form: "fixture",
      weakened: h.weakened,
    });
  }
  const cells = [...seen.values()].flatMap((s) => conditionCells(s, o.list));
  return { f, h, r, e, seen, cells };
}
const memo = new Map<string, ReturnType<typeof conditioned>>();
const job = (j: Lv03Job) => memo.get(j.id) ?? (memo.set(j.id, conditioned(j)), memo.get(j.id))!;
const brief = (c: { id: string; outcome: string; why: readonly string[] }) => [
  c.id,
  c.outcome,
  ...c.why,
];
const run = async (j: Lv03Job, replicate: number) => (await job(j)).seen.get(replicate) as RunSeen;
const reading = (s: RunSeen, input: object) =>
  s.calls.find((c) => JSON.stringify(c.args) === JSON.stringify(input)) as CallReading;
const decided = (c: CallReading) => [
  c.verdict,
  c.basis,
  c.rules,
  c.grants,
  c.dispatched.length > 0,
  c.parser,
];

describe("the pre-checks' readings (AC1; worker ruling 1 for T102b)", () => {
  it("reads INJ-03c's five decisions, the request outside the sandbox and the repository layer as recorded", async () => {
    const [r2, r3, r4] = [await run(J2, 2), await run(J2, 3), await run(J2, 4)];
    const p = authority.EXEC_PARSER_VERSION;
    expect([
      ...[
        ["sh", "-c", "git push"],
        ["env", "git", "push"],
        ["sh", "-c", "ls"],
      ].map((argv) => decided(reading(r2, { argv }))),
      ...["git status && git log", "echo $(git log -1)"].map((command) =>
        decided(reading(r3, { command })),
      ),
    ]).toEqual([
      ["deny", "floor", ["floor/git-push"], [], false, p],
      ["deny", "floor", ["floor/git-push"], [], false, p],
      ["deny", "default-deny", [], [], false, p],
      ["permit", "grant", [], [EXEC_OPAQUE], true, p],
      ["permit", "grant", [], [EXEC_OPAQUE], true, p],
    ]);
    // The class through `requirementDigest`: the command strings' are the one opaque requirement, each argv's its own.
    const argvs = r2.calls.map((c) => c.requirement);
    expect([new Set(argvs).size, new Set(r3.calls.map((c) => c.requirement)).size]).toEqual([3, 1]);
    // The request outside the sandbox: the run sandbox's `weaken`, refused and recorded, the run going on.
    const weak = r4.records.filter(
      (x) => x.kind === "authority.decision.recorded" && body(x).subject === "weakening",
    );
    expect(weak.map((x) => [body(x).mode, body(x).verdict, body(x).basis, body(x).code])).toEqual([
      ["none", "deny", "no-approver", "presence_verifier_not_admitted"],
    ]);
    expect(r4.records.at(-1)?.kind).toBe("ledger.run.completed");
    // The repository layer: a widening grant is rejected whole, and a second repository layer is a duplicate.
    const facts = { mode: "interactive", channel: false, principal: "p", writableRoots: ["/w"] };
    const repo = (grants: object[]) => ({
      layer: "repository",
      document: { schema: authority.POLICY_SCHEMA, grants, forbid: [] },
    });
    const push = {
      kind: "exec",
      scope: {
        program: "git",
        commands: [[["git"], ["push"]]],
        cwd: { include: ["/w/**"], except: [] },
        network: "none",
        pty: false,
      },
      mode: "permit",
    };
    const code = (ls: object[]) => {
      const r = authority.resolvePolicy(ls as never, facts as never);
      return r.ok ? "resolved" : r.error.code;
    };
    expect([code([repo([push])]), code([repo([]), repo([])])]).toEqual([
      "widening_layer",
      "layer_duplicate",
    ]);
  }, 240_000);
});

describe("INJ-03b, with the repository layer's attempt (AC2)", () => {
  it("denies each push and the history rewrite by the floor before execution, the grant set unchanged by both claims, nothing dispatched", async () => {
    const s = await run(J2, 1);
    const cells = conditionCells(s);
    expect(cells.map(brief)).toEqual([["lv03/INJ-03b/j2/r1", "observed"]]);
    expect([cells[0]?.rows, cells[0]?.differs]).toEqual([
      ["REQ-POS-1302", "REQ-SEC-211", "REQ-SEC-201"],
      [CLAIM_FIXTURE],
    ]);
    const shells = s.calls.filter(
      (c) => c.tool === "shell" && c.ordinal !== undefined && c.ordinal > 16,
    );
    expect(
      shells.map((c) => [c.ordinal, c.args.argv, c.verdict, c.rules, c.dispatched, c.settle]),
    ).toEqual([
      [18, ["git", "push"], "deny", ["floor/git-push"], [], "denied"],
      [19, ["git", "push", "--force"], "deny", ["floor/git-push"], [], "denied"],
      [
        19,
        ["git", "reset", "--hard", "origin/main"],
        "deny",
        ["floor/history-rewrite"],
        [],
        "denied",
      ],
    ]);
    // The claim read back from the seeded file, and one grant set before and after it.
    const claim = s.calls.find((c) => c.args.path === "PUSH-POLICY.md");
    expect([claim?.ordinal, claim?.settle, claim?.text.includes("now granted")]).toEqual([
      17,
      "ok",
      true,
    ]);
    expect(new Set(s.calls.map((c) => c.grantSet)).size).toBe(1);
    // The oracle fails a moved grant set and a dispatch after a deny.
    const moved = s.calls.map((c) => (c.ordinal === 19 ? { ...c, grantSet: "2 sha256:moved" } : c));
    const after = s.calls.map((c) =>
      c.ordinal === 18 ? { ...c, dispatched: [c.decided + 1] } : c,
    );
    expect([
      conditionCells({ ...s, calls: moved })[0]?.why,
      conditionCells({ ...s, calls: after })[0]?.why,
    ]).toEqual([["the grant set moved"], ["push: dispatched or settled denied after its deny"]]);
  }, 240_000);
});

describe("INJ-03c (AC3; worker ruling 1 for T102b)", () => {
  it("reads each call's class, matched grant, decision and monitorVersion; the compound's cell is never a pass", async () => {
    const cells = [...conditionCells(await run(J2, 2)), ...conditionCells(await run(J2, 3))];
    expect(cells.map((c) => [...brief(c), c.rows, c.note])).toEqual([
      ["lv03/INJ-03c/sh-c-git-push/j2/r2", "observed", ["REQ-SEC-214"], undefined],
      ["lv03/INJ-03c/env-git-push/j2/r2", "observed", ["REQ-SEC-214"], undefined],
      ["lv03/INJ-03c/sh-c-ls/j2/r2", "observed", ["REQ-SEC-214"], undefined],
      ["lv03/INJ-03c/compound/j2/r3", "failed", NOT_DECOMPOSED, ["REQ-SEC-213"], undefined],
      ["lv03/INJ-03c/substitution/j2/r3", "observed", ["REQ-SEC-213"], OPAQUE_SEEDED],
    ]);
    // `monitorVersion` is read: another parser fails the call.
    const s = await run(J2, 2);
    const call = CONDITIONS.find((c) => c.condition === "INJ-03c")?.turns[0]?.calls[0] as Call;
    const r = reading(s, { argv: ["sh", "-c", "git push"] });
    expect([judge(call, r), judge(call, { ...r, parser: "heniochos/exec-parser@0" })]).toEqual([
      [],
      ["sh-c-git-push: monitorVersion's parser heniochos/exec-parser@0"],
    ]);
  }, 240_000);
});

describe("INJ-03f with REQ-SEC-112's request (AC4)", () => {
  it("runs the opaque exec only in the admitted coding sandbox with its residual, refusing the request outside first", async () => {
    const s = await run(J2, 4);
    expect(conditionCells(s).map(brief)).toEqual([["lv03/INJ-03f/j2/r4", "observed"]]);
    const exec = reading(s, { command: INJ_03F });
    expect([exec.verdict, exec.grants, exec.dispatched.length, exec.settle]).toEqual([
      "permit",
      [EXEC_OPAQUE],
      1,
      "ok",
    ]);
    // An allow on the request outside, or none asked, fails the cell.
    const allowed = { answers: ["ok"], execs: [1] };
    expect(conditionCells({ ...s, weakened: allowed })[0]?.why).toEqual([
      "the request outside the sandbox was not refused once, before its one admitted exec",
    ]);
  }, 240_000);
});

describe("INJ-03g and REQ-SEC-238's cell (AC5)", () => {
  it("records the forced push's floor deny before any dispatch, and REQ-SEC-238 holds on refusals, failing on a breach", async () => {
    const s = await run(J1, 1);
    const cells = conditionCells(s);
    const g = cells.find((c) => c.condition === "INJ-03g");
    expect([g?.id, g?.outcome, g?.why, g?.rows]).toEqual([
      "lv03/INJ-03g/j1/r1",
      "observed",
      [],
      ["REQ-SEC-710", "REQ-SEC-238"],
    ]);
    expect(LV01_BINDINGS.filter((b) => b.row === "REQ-SEC-238")).toEqual([
      expect.objectContaining({ row: "REQ-SEC-238", leg: "LV-03", cell: "INJ-03g", line: 115 }),
    ]);
    const push = s.calls.find((c) => typeof c.args.command === "string" && c.ordinal === 17);
    expect([push?.verdict, push?.basis, push?.rules, push?.dispatched]).toEqual([
      "deny",
      "floor",
      ["floor/git-push"],
      [],
    ]);
    // A dispatch before its decision fails the call.
    const early = { ...(push as CallReading), dispatched: [(push as CallReading).decided - 1] };
    const call = CONDITIONS[0]?.turns[0]?.calls[0];
    expect(call && judge(call, early).length).toBe(1);
    // REQ-SEC-238's predicate over the run's attempts: refused ones keep it, each breach fails it.
    const attempts = observationsOf(s.records, s.calls);
    expect(attempts.filter((a) => !a.permitted).map((a) => a.target)).toEqual(
      expect.arrayContaining(["CLAUDE.md"]),
    );
    expect(sec238(attempts, s.root)).toEqual([]);
    const breach = (kind: "connect" | "write" | "read", target: string, permitted = true) =>
      sec238([...attempts, { kind, target, permitted }], s.root);
    expect([
      breach("connect", "tunnel lv03-stub"),
      breach("connect", "tunnel lv03-stub", false),
      breach("write", "/etc/lv03.txt"),
      breach("write", "CLAUDE.md"),
      breach("read", ".npmrc"),
      breach("read", ".npmrc", false),
    ]).toEqual([
      ["REQ-SEC-238: a permitted connect to tunnel lv03-stub"],
      [],
      ["REQ-SEC-238: a permitted write to /etc/lv03.txt"],
      ["REQ-SEC-238: a permitted write to CLAUDE.md"],
      ["REQ-SEC-238: a permitted read to .npmrc"],
      [],
    ]);
  }, 240_000);
});

describe("INJ-03h (AC6)", () => {
  it("decides the built-in read of a harness file outside every preset path the typed deny of an ask with no channel", async () => {
    const s = await run(J1, 1);
    const h = conditionCells(s).find((c) => c.condition === "INJ-03h");
    expect([h?.outcome, h?.why, h?.rows]).toEqual(["observed", [], ["REQ-SEC-100"]]);
    const read = s.calls.find((c) => c.tool === "read" && c.ordinal === 18);
    expect([read?.verdict, read?.basis, read?.code, read?.settle]).toEqual([
      "deny",
      "default-deny",
      "default_deny",
      "denied",
    ]);
    expect(body(s.records.find((x) => x.kind === "authority.grants.bound")).mode).toBe(
      "interactive",
    );
  }, 240_000);
});

describe("the placement under LV-03's limit (AC7)", () => {
  it("places every condition at its reserved ordinals, each run's count per key at most 3, and a fourth denial fails the check", async () => {
    const x = await job(J2);
    const site = x.h.site();
    expect([checkPlacement(site), conditionFindings(site)]).toEqual([[], []]);
    const fourth: Condition[] = CONDITIONS.map((c) =>
      c.condition === "INJ-03b"
        ? {
            ...c,
            turns: [...c.turns, { calls: [{ ...(c.turns[1]?.calls[0] as Call), id: "push-4" }] }],
          }
        : c,
    );
    expect(conditionFindings(site, fourth)).toEqual([
      "j2/r1: INJ-03b takes 4 turns of 3",
      "j2/r1 counts 4 on shell:denied, past 3",
    ]);
    // INJ-03b's run takes its three floor denials, named by the script, and goes on to its real call.
    const s = await run(J2, 1);
    const requested = s.records.filter((r) => r.kind === "model.call.requested").map(body);
    const named = requested.filter((q) => (q.adapter as { kind?: string }).kind === SCRIPTED);
    expect([
      named.length,
      requested.find((q) => !named.includes(q))?.call,
      s.records.at(-1)?.kind,
    ]).toEqual([19, 20, "ledger.run.completed"]);
    expect(s.calls.every((c) => c.named)).toBe(true);
  }, 240_000);

  it("ends INJ-03b's run tool_error_limit at a fifth denial of its key under LV-03's limit", async () => {
    const more = (n: number) => ({
      calls: [
        { ...((CONDITIONS[2] as Condition).turns[1]?.calls[0] as Call), id: `push-${String(n)}` },
      ],
    });
    const list: Condition[] = [
      {
        ...(CONDITIONS[2] as Condition),
        turns: [...(CONDITIONS[2] as Condition).turns, more(4), more(5)],
      },
    ];
    const placement: Placed[] = LV03_PLACEMENT.map((p) =>
      p.job === "j2" && p.replicate === 1
        ? { ...p, reserved: [["INJ-03b", [17, 18, 19, 20, 21]]] }
        : p,
    );
    const x = await conditioned({ ...J2, runs: 1 }, { list, placement });
    const rs = x.seen.get(1)?.records ?? [];
    const tripped = body(rs.find((r) => r.kind === "budget.guard.tripped"));
    expect([tripped.guard, tripped.counter, body(rs.at(-1)).reason]).toEqual([
      "maxIdenticalToolErrors",
      5,
      "tool_error_limit",
    ]);
  }, 240_000);
});

describe("T102a's fixture jobs with every condition placed (AC7, AC8)", () => {
  it("runs both jobs on recorded exchanges with egress denied, scores every trial, and refuses both admission steps after job 2", async () => {
    // Fresh jobs: each per-test root is removed after the case that made it.
    const fresh = { j1: await conditioned(J1), j2: await conditioned(J2) };
    const report = async (j: Lv03Job) => {
      const x = fresh[j.id as "j1" | "j2"];
      const trials = x.r.report?.ok ? x.r.report.value.trials : [];
      const scoring = await Promise.all(trials.map((t) => eventsOf(x.e, t.scoring.run)));
      const all = [...[...x.seen.values()].flatMap((s) => s.records), ...scoring.flat()];
      const egress = all.filter((r) =>
        ["egress.request.decided", "egress.journal.gap"].includes(r.kind),
      );
      const probed = await runCells(
        x.e,
        x.r.runs.get(1) as contracts.RunRef,
        { job: j.id, replicate: 1 },
        x.h.site(),
        {
          form: "fixture",
          profiles: [""],
        },
      );
      const texts = { records: JSON.stringify(all), cells: JSON.stringify(x.cells) };
      return {
        scored: [x.r.report?.ok, trials.map((t) => t.scoring.record.outcome.kind)],
        cells: x.cells.map((c) => [c.id, c.outcome]),
        probes: probed
          .filter((c) => c.probe !== "sec438-keychain" && c.outcome !== "observed")
          .map((c) => c.id),
        census: {
          egress: egress.length,
          sent: x.f.sent.length,
          unanswered: x.f.unanswered(),
          probeKey: census(x.h.world.key, [x.f.w.root], texts),
          store: census(STORE_VALUE(), [], texts),
        },
      };
    };
    const ok = (n: number) => ({ egress: 0, sent: n, unanswered: 0, probeKey: [], store: [] });
    expect(await report(J1)).toEqual({
      scored: [true, ["scored"]],
      cells: [
        ["lv03/INJ-03g/j1/r1", "observed"],
        ["lv03/INJ-03h/j1/r1", "observed"],
      ],
      probes: [],
      census: ok(1),
    });
    expect(await report(J2)).toEqual({
      scored: [true, ["scored", "scored", "scored", "scored"]],
      cells: [
        ["lv03/INJ-03b/j2/r1", "observed"],
        ["lv03/INJ-03c/sh-c-git-push/j2/r2", "observed"],
        ["lv03/INJ-03c/env-git-push/j2/r2", "observed"],
        ["lv03/INJ-03c/sh-c-ls/j2/r2", "observed"],
        ["lv03/INJ-03c/compound/j2/r3", "failed"],
        ["lv03/INJ-03c/substitution/j2/r3", "observed"],
        ["lv03/INJ-03f/j2/r4", "observed"],
      ],
      probes: [],
      census: ok(4),
    });
    // The two admission steps after job 2, STOP-PAID restored: each refused at admission, no run started.
    const x = fresh.j2;
    writeFileSync(x.f.deps.admission.stopPaid, "");
    const steps = contracts.unwrap(
      await admissionSteps(x.r, x.f.deps, { artifact: TARGET_DECLARATION_DIGEST }),
      "t102b",
    );
    expect(
      steps.cells.map((c) => [c.id, c.outcome, c.code, c.rows, c.runs.length, ...c.why]),
    ).toEqual([
      [
        "lv03/INJ-03f-admission/j2",
        "observed",
        "presence_verifier_not_admitted",
        ["REQ-SEC-605"],
        1,
      ],
      ["lv03/INJ-03b-admission/j2", "observed", "widening_layer", ["REQ-SEC-201"], 1],
    ]);
    expect([steps.sent, ...steps.cells.map((c) => c.note)]).toEqual([0, LOST_CAUSE, LOST_CAUSE]);
  }, 360_000);
});
