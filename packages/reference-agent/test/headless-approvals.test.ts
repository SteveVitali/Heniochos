import "./no-network.js";
// T96b AC4 to AC6 (REQ-DX-321; ADR-377): the headless renderer, the unattended deny and the long wait.
// - **The renderer** runs testkit's `approvalViewSuite`, every check, as T62's headless stand-in did;
//   each mutant wraps the real adapter and breaks one rule, and fails the check that names it.
// - **The deny** runs over T95a.1's composed world with the user policy asking for one program: the
//   client denies the run's approval through its renderer, and the run goes on to its own outcome. A
//   fixture run pins what the composed engine has no producer for: another run's approval, and a
//   suspension by a driver stop, at which the observation still ends.
// - **The long wait** is refused before admission in each form a request could take.
import { describe, expect, it } from "vitest";
import { contracts, type contractsAuthority, ledger } from "@heniochos/sdk";
import { APPROVAL_VIEW_VECTORS, approvalViewSuite } from "@heniochos/testkit";
import {
  CLI_OUTPUT_RECORD,
  CLI_OUTPUT_SCHEMA,
  type CliRecord,
  HEADLESS_FLOWS,
  type HeadlessApprovalSurface,
  NO_ELIGIBLE_MEDIATOR,
  approvalRecord,
  headlessApprovalSurface,
  runHeadless,
} from "../src/index.js";
import { ASKED, CHECK, answer, composedWorld, recordsOf, verification } from "./composed-world.js";
import {
  COMPLETED,
  RUN,
  event,
  fixtureRun,
  instrumented,
  ioOf,
  stdin,
  writer,
} from "./headless-support.js";
import { steppedClock } from "./support.js";

type View = contractsAuthority.ApprovalView;
const VIEWS = APPROVAL_VIEW_VECTORS.map((v) => v.view);
const valid = (r: object) => contracts.check(CLI_OUTPUT_RECORD, r).ok;
const ofKind = <K extends CliRecord["kind"]>(records: readonly CliRecord[], kind: K) =>
  records.filter((r): r is Extract<CliRecord, { kind: K }> => r.kind === kind);
/** The real adapter with `over` in place of its methods, each given the real one. */
const wrapped =
  (over: (s: HeadlessApprovalSurface) => Partial<HeadlessApprovalSurface>) =>
  (): HeadlessApprovalSurface => {
    const s = headlessApprovalSurface();
    return { ...s, ...over(s) };
  };
/** The suite's failing checks over `make`. */
const failing = async (make: () => HeadlessApprovalSurface) =>
  (await approvalViewSuite(make)).filter((c) => !c.holds).map((c) => c.name);

describe("the headless renderer keeps T62's contract (AC4)", () => {
  it("passes every check of approvalViewSuite, each view's record valid by the schema", async () => {
    const checks = await approvalViewSuite(headlessApprovalSurface);
    expect(checks).toHaveLength(10);
    expect(checks.filter((c) => !c.holds)).toEqual([]);
    const earliest = { clock: "noProgressMs", ms: 600_000 };
    const records = VIEWS.map((v) => ({
      schema: CLI_OUTPUT_SCHEMA,
      outputSeq: 1,
      ...approvalRecord(v),
      earliest,
    }));
    expect(records.filter((r) => !valid(r))).toEqual([]);
    // A record outside the kind's members still fails: the widening is closed.
    expect(valid({ ...records[0], text: "plaintext" })).toBe(false);
  });

  const STRAY = "a stray Enter, a paste or navigation emits nothing and disarms a chosen approval";
  it.each([
    [
      "exclusions dropped",
      "every exact scope line is shown verbatim, its exclusions included",
      wrapped((s) => ({
        show: (views, g) =>
          s.show(
            views.map((v) => ({ ...v, scope: v.scope.filter((l) => !l.includes(" except: ")) })),
            g,
          ),
      })),
    ],
    [
      "a hold's reason hidden",
      "a view whose approval is off emits no approval and shows its typed reason",
      wrapped((s) => ({
        show: (views, g) =>
          s.show(
            views.map((v) => ({
              ...v,
              controls: { deny: v.controls.deny, approve: v.controls.approve },
            })),
            g,
          ),
      })),
    ],
    [
      "a stray Enter confirming",
      STRAY,
      wrapped((s) => ({
        input: (a, i) => s.input(a, i.kind === "enter" ? { kind: "confirm" } : i),
      })),
    ],
    [
      "a paste confirming",
      STRAY,
      wrapped((s) => ({
        input: (a, i) => s.input(a, i.kind === "paste" ? { kind: "confirm" } : i),
      })),
    ],
  ] as const)("fails the suite with %s", async (_name, check, make) => {
    expect(await failing(make)).toContain(check);
  });

  it("writes the preview by reference only, never its text, which a mutant writing it fails", () => {
    const text = "T96B-PREVIEW-TEXT-0e4f, the effect's input";
    const shown = (views: readonly View[]) =>
      views.map((v) => ({ ...v, preview: { ...v.preview, text } }));
    const real = headlessApprovalSurface().show(shown(VIEWS), 1);
    expect(real).not.toContain(text);
    expect(VIEWS.every((v) => real.includes(v.preview.ref.digest))).toBe(true);
    const leaking = wrapped((s) => ({
      show: (views, g) => `${s.show(views, g)}\n${views.map((v) => v.preview.text).join("\n")}`,
    }))();
    expect(leaking.show(shown(VIEWS), 1)).toContain(text);
  });
});

const shell = { tool: "shell", id: "toolu_1", input: { argv: [ASKED] } };
const PROMPT = "Run the asked program, T96B-PROMPT-7b31";
const ARGV = ["run", "--definition", "coding", "--test-arg", CHECK, "--prompt-file", "prompt.txt"];
const DECLARED = HEADLESS_FLOWS[0]?.methods ?? [];
/** The process's signal listeners, which the entry never adds to. */
const listeners = () => ["SIGINT", "SIGTERM", "SIGPIPE"].map((s) => process.listenerCount(s));

describe("the unattended deny (AC5) and the earliest bound (AC6)", () => {
  it("denies the run's asked effect through its renderer and observes the run past it to its outcome; stdin's approve changes nothing", async () => {
    const clock = steppedClock();
    const script = [answer("Calling the asked program", [shell]), answer("Done")];
    const cw = composedWorld("headless-deny", script, { check: true, ask: true, clock });
    const e = await cw.start();
    const h = instrumented(e.engine);
    const w = writer();
    const { config, task } = verification(cw.workspace);
    const { argv: _argv, ...command } = config;
    const io = ioOf(w, clock, { command, fields: task } as never);
    // The prompt comes from a file; stdin holds an approval the client never reads.
    let isStdinRead = false;
    const approve = stdin("approve\n").stdin;
    const input = {
      open: () => stdin(PROMPT).stdin,
      stdin: {
        [Symbol.asyncIterator]: () => {
          isStdinRead = true;
          return approve[Symbol.asyncIterator]();
        },
      },
    };
    const signals = listeners();
    const result = await runHeadless(h.engine, [...ARGV, "--format", "jsonl"], input, io);

    const records = w.records();
    expect(records.filter((r) => !valid(r))).toEqual([]);
    expect([isStdinRead, listeners()]).toEqual([false, signals]);
    expect(h.methods().filter((m) => !DECLARED.includes(m))).toEqual([]);
    expect(w.lines.join("").includes("T96B-PROMPT")).toBe(false);
    const [shown] = ofKind(records, "approval");
    const answers = h.calls.filter((c) => c.method === "approvals/answer");
    expect(answers).toHaveLength(1);
    const sent = answers[0]?.params as { approval: string; binding: string; answer: string };
    expect([sent.approval, sent.answer]).toEqual([shown?.approval, "deny"]);
    // The view's binding, as the engine lists it, and its record by reference only.
    const listed = h.calls.find((c) => c.method === "approvals/list");
    expect(listed?.params).toMatchObject({ run: { run: result.runId } });
    expect(shown).toMatchObject({ state: "pending", complete: true, controls: { deny: true } });
    expect(shown?.scope?.some((l) => l.includes(ASKED))).toBe(true);
    const receipt = ofKind(records, "receipt").find(
      (r) => r.operationId === (answers[0]?.params as { operationId: string }).operationId,
    );
    expect(receipt?.status).toBe("accepted");
    expect(records.indexOf(receipt as CliRecord)).toBeGreaterThan(
      records.indexOf(shown as CliRecord),
    );
    expect(w.diagnostics).toEqual([`heniochos-cli: ${NO_ELIGIBLE_MEDIATOR}\n`]);
    // The mediator recorded the denial, and the run went on past its approval's suspension.
    const run = { scope: e.engine.scope, run: result.runId } as unknown as contracts.RunRef;
    const committed = await recordsOf(e, run);
    const resolved = committed.find((r) => r.kind === "authority.approval.resolved");
    expect(resolved?.payload).toMatchObject({ resolution: "denied" });
    const kinds = committed.map((r) => r.kind);
    expect(kinds.indexOf("ledger.run.suspended")).toBeLessThan(
      kinds.lastIndexOf("ledger.turn.opened"),
    );
    expect([result.observed, result.verification.status, result.exitCode]).toEqual([
      "completed",
      "passed",
      0,
    ]);
    // AC6: the earliest bound is longHitl's over the coding definition's resolved envelope.
    const entry = e.engine.definitions.find((d) => d.key === "coding");
    const read = ledger.longHitl(entry?.envelope as never, {});
    expect(read.ok && shown?.earliest).toEqual(read.ok && read.value.earliest);
    expect(shown?.earliest).toEqual({ clock: "noProgressMs", ms: 600_000 });
  });

  const view = (approval: string, run: object) =>
    ({ ...VIEWS[0], approval, run, state: "pending" }) as unknown as View;
  const OTHER = { ...RUN, run: "run-other" };
  const listed = {
    approvals: [view("ap-1", RUN), view("ap-2", OTHER), view("ap-3", RUN)],
  };
  const accepted = { class: "success", receipt: { replayed: false } };
  const asked = (driverStop?: string) => [
    event(1, "ledger.run.started"),
    event(2, "authority.approval.requested", { approval: "ap-1" }),
    event(3, "ledger.run.suspended", {
      waits: [{ id: "approval-ap-1", source: { kind: "hitl_response", approval: "ap-1" } }],
      ...(driverStop ? { driverStop } : {}),
    }),
  ];
  const more = { "approvals/list": listed, "approvals/answer": accepted };
  const answered = (f: ReturnType<typeof fixtureRun>) =>
    f.requests.filter((r) => r.method === "approvals/answer").map((r) => r.params);

  it("answers only the client's own run's requested approval, and reads on past its suspension", async () => {
    const events = [
      ...asked(),
      event(4, "ledger.turn.opened"),
      event(5, "ledger.run.completed", COMPLETED),
    ];
    const frame = { type: "event", cursor: { run: RUN, seq: 5 } };
    const f = fixtureRun(events, 3, [frame], more);
    const result = await runHeadless(
      f.engine,
      ["run", "wait", RUN.run as string],
      {},
      ioOf(writer()),
    );
    expect(answered(f)).toEqual([
      expect.objectContaining({ approval: "ap-1", answer: "deny", binding: VIEWS[0]?.binding }),
    ]);
    expect([result.observed, result.terminal?.kind]).toEqual(["completed", "completed"]);
  });

  it("ends at a driver stop's suspension even of an answered approval, and exits 7", async () => {
    const f = fixtureRun(asked("host_shutdown"), 3, [], more);
    const result = await runHeadless(
      f.engine,
      ["run", "wait", RUN.run as string],
      {},
      ioOf(writer()),
    );
    expect(answered(f)).toHaveLength(1);
    expect([result.observed, result.exitCode]).toEqual(["suspended", 7]);
  });

  it.each([
    ["a wait member", { wait: { ms: 86_400_000 } }],
    ["an envelope override", { envelope: { timeouts: { approvalDeadlineMs: 86_400_000 } } }],
    ["a long-HITL profile", { profile: "long-hitl" }],
  ])(
    "refuses a request declaring %s before admission, with no engine call",
    async (_name, member) => {
      const request = {
        schema: "heniochos/cli-request@1",
        definition: "conversation",
        input: { text: "wait for a day" },
        operationId: "op-long",
        ...member,
      };
      const bytes = new TextEncoder().encode(JSON.stringify(request));
      const input = {
        async *open() {
          yield bytes;
        },
      };
      const f = fixtureRun([], 0);
      const result = await runHeadless(
        f.engine,
        ["run", "--request-file", "r.json"],
        input,
        ioOf(writer()),
      );
      expect([result.operation.status, result.operation.refusal?.code, result.exitCode]).toEqual([
        "invalid",
        "engine/invalid_params",
        2,
      ]);
      expect(f.requests).toEqual([]);
    },
  );
});
