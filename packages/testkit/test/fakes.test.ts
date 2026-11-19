// T18 AC3 (SD-047): each fake satisfies its `contracts` seam type, every record it returns validates
// against the committed `contracts` schema of that record, and each meets its documented contract
// cases. The records the bare loop sends through the seams validate too.
import { readFileSync, readdirSync } from "node:fs";
import ts from "typescript";
import {
  RefusedError,
  type Refusal,
  type RunRef,
  type StoreScope,
  validator,
} from "@heniochos/contracts";
import type {
  DecisionContext,
  DecisionPoint,
  ProposedEffect,
  SandboxProfile,
} from "@heniochos/contracts/authority";
import type {
  ExecHandle,
  ExecRequest,
  ProbeReport,
  SandboxCapabilities,
} from "@heniochos/contracts/compute";
import type { Scorer } from "@heniochos/contracts/measurement";
import {
  DEFAULT_RETRYABLE_CLASSES,
  type ModelClient,
  type ModelEvent,
  type ModelRequest,
} from "@heniochos/contracts/model";
import type { BudgetMeter, EventSink, LedgerReader, OperationRef } from "@heniochos/contracts/run";
import { describe, expect, expectTypeOf, it } from "vitest";
import {
  type FakeLedger,
  createBareLoop,
  createFakeBudget,
  createFakeDecisionPoint,
  createFakeExec,
  createFakeLedger,
  createFakeModel,
  createFakeProbe,
  createFakeScorer,
  createLoopFixture,
  seededRandom,
  sequentialIds,
  steppedClock,
} from "../src/index.js";

const SCHEMAS = new URL("../../contracts/schemas/", import.meta.url);
const compiled = new Map<string, ReturnType<typeof validator>>();
/** The issues of `value` against the committed `contracts` schema `<name>.1.json` (empty when it validates). */
function issues(name: string, value: unknown): string[] {
  let v = compiled.get(name);
  if (!v) {
    compiled.set(
      name,
      (v = validator(
        JSON.parse(readFileSync(new URL(`${name}.1.json`, SCHEMAS), "utf8")) as Parameters<
          typeof validator
        >[0],
      )),
    );
  }
  const r = v(JSON.parse(JSON.stringify(value)));
  return r.ok ? [] : r.error.map((i) => `${i.code} ${i.path.join(".")}`);
}
/** Large schemas compile in seconds under the parallel suite. */
const HEAVY = 60_000;
const deps = () => ({
  clock: steppedClock(0, 1000),
  ids: sequentialIds("t"),
  random: seededRandom(7),
});
const scope = { deployment: "d", tenant: "t", store: "s", storeEpoch: 0 } as StoreScope;
const run = { scope, run: "run-1" } as RunRef;
const draft = (kind: string, payload = {}) => ({
  kind,
  schema: { id: "heniochos/testkit/test-event@1", digest: `sha256:${"a".repeat(64)}` as const },
  payload,
});
const all = async <T>(it: AsyncIterable<T>): Promise<T[]> => {
  const out: T[] = [];
  for await (const x of it) {
    out.push(x);
  }
  return out;
};
const refused = (r: unknown): string | undefined =>
  r && typeof r === "object" && (r as Refusal).kind === "refused" ? (r as Refusal).code : undefined;

describe("each fake is its contracts seam (type test)", () => {
  it("implements the declaration it fakes, and testkit redeclares none", () => {
    expectTypeOf(createFakeLedger).returns.toMatchTypeOf<LedgerReader>();
    expectTypeOf<ReturnType<FakeLedger["sink"]>>().toEqualTypeOf<EventSink>();
    expectTypeOf(createFakeModel).returns.toMatchTypeOf<ModelClient>();
    expectTypeOf(createFakeExec).returns.toMatchTypeOf<ExecHandle>();
    expectTypeOf(createFakeDecisionPoint).returns.toMatchTypeOf<DecisionPoint>();
    expectTypeOf(createFakeBudget).returns.toEqualTypeOf<BudgetMeter>();
    expectTypeOf(createFakeScorer).returns.toEqualTypeOf<Scorer>();
    const src = new URL("../src/", import.meta.url);
    // Read from the syntax tree, so a reformat or an inline `type` import cannot pass or fail it.
    const SEAMS = new Set([
      "EventSink",
      "LedgerReader",
      "RunWriter",
      "ModelClient",
      "ExecHandle",
      "DecisionPoint",
      "BudgetMeter",
      "Scorer",
    ]);
    for (const file of readdirSync(src)) {
      const source = ts.createSourceFile(
        file,
        readFileSync(new URL(file, src), "utf8"),
        ts.ScriptTarget.Latest,
        true,
      );
      const declared: string[] = [];
      const visit = (node: ts.Node): void => {
        if (
          (ts.isInterfaceDeclaration(node) ||
            ts.isTypeAliasDeclaration(node) ||
            ts.isClassDeclaration(node)) &&
          node.name !== undefined &&
          SEAMS.has(node.name.text)
        ) {
          declared.push(node.name.text);
        }
        ts.forEachChild(node, visit);
      };
      visit(source);
      expect(declared, file).toEqual([]);
    }
  });

  it("each factory refuses invalid configuration and a missing seam at construction", () => {
    expect(() => createFakeLedger({} as never)).toThrow(RefusedError);
    expect(() => createFakeModel({ scope, turns: "none" } as never)).toThrow(
      /configuration is invalid/,
    );
    expect(() => createFakeExec({ placement: "p" } as never)).toThrow(RefusedError);
    expect(() => createFakeDecisionPoint({ permit: [1] } as never)).toThrow(RefusedError);
    expect(() => createFakeBudget({ accounts: [{}] } as never)).toThrow(RefusedError);
    expect(() => createFakeScorer({ verdicts: {}, scale: {} } as never, {} as never)).toThrow(
      /reader seam is required/,
    );
  });
});

describe("the fake ledger: EventSink and LedgerReader", () => {
  it(
    "an append returns its position, and the reader reads it back",
    async () => {
      const ledger = createFakeLedger({ scope }, deps());
      const sink = ledger.sink(run);
      expect(await ledger.head(run)).toMatchObject({ kind: "empty", seq: 0 });
      const first = await sink.append([
        draft("_app.step.done", { n: 1 }),
        draft("_app.step.done", { n: 2 }),
      ]);
      const second = await sink.append([draft("_app.run.ended")]);
      expect([first.first, first.last, second.first, second.last]).toEqual([1, 2, 3, 3]);
      expect(await ledger.head(run)).toEqual(second.head);
      const events = await all(ledger.events(run));
      expect(events.map((e) => [e.seq, e.commit])).toEqual([
        [1, first.commit],
        [2, first.commit],
        [3, second.commit],
      ]);
      expect(events[1]?.previous).toBe(events[0]?.hash);
      expect(await ledger.get({ run, seq: events[2]!.seq, hash: events[2]!.hash })).toEqual(
        events[2],
      );
      expect(await ledger.get({ run, seq: events[2]!.seq, hash: events[1]!.hash })).toBeUndefined();
      expect(
        (await all(ledger.events(run, { after: events[0]!.seq, kinds: ["_app.run.ended"] }))).map(
          (e) => e.seq,
        ),
      ).toEqual([3]);
      for (const e of events) {
        expect(issues("event-envelope", e)).toEqual([]);
      }
      expect(issues("append-receipt", first)).toEqual([]);
      expect(issues("head", await ledger.head(run))).toEqual([]);
    },
    HEAVY,
  );

  it("commits a group whole or not at all, refuses a bad kind, an empty group or another scope, and honours abort", async () => {
    const ledger = createFakeLedger({ scope }, deps());
    const sink = ledger.sink(run);
    await expect(sink.append([draft("_app.ok.done"), draft("Not A Kind")])).rejects.toThrow(
      RefusedError,
    );
    await expect(sink.append([])).rejects.toThrow(/empty_group|at least one event/);
    await expect(
      ledger
        .sink({ ...run, scope: { ...scope, store: "other" } } as RunRef)
        .append([draft("_app.ok.done")]),
    ).rejects.toThrow(/store scope/);
    const reason = new Error("stop");
    await expect(
      sink.append([draft("_app.ok.done")], { signal: AbortSignal.abort(reason) }),
    ).rejects.toBe(reason);
    expect(await all(ledger.events(run))).toEqual([]);
  });
});

describe("the fake model client", () => {
  const request = (n: number): ModelRequest => ({
    call: n as ModelRequest["call"],
    attempt: 1 as ModelRequest["attempt"],
    model: { endpoint: "e", model: "m" },
    purpose: "main",
    output: { maxTokens: 64 },
    system: [],
    messages: [{ role: "user", content: [{ type: "text", text: "hi" }] }],
  });
  const turns = [
    { text: "ok", toolCalls: [{ name: "exec", args: { argv: ["echo"] } }] },
    { error: "rate_limited" as const },
    { error: "auth" as const },
  ];

  it(
    "replays each scripted turn as one normalized stream ending in exactly one terminal event, with explicit unknown usage and cost",
    async () => {
      const model = createFakeModel({ scope, turns }, deps());
      const streams: ModelEvent[][] = [];
      for (let n = 1; n <= 4; n += 1) {
        streams.push(
          await all(model.stream(request(n), { capture: { requestBody: "digest", raw: false } })),
        );
      }
      expect(streams[0]?.map((e) => e.type)).toEqual([
        "start",
        "text_delta",
        "text_end",
        "tool_call",
        "finish",
      ]);
      expect(streams[0]?.at(-1)).toMatchObject({ type: "finish", stop: "tool_use", toolCalls: 1 });
      expect(streams.slice(1).map((s) => s.map((e) => e.type))).toEqual([
        ["start", "error"],
        ["start", "error"],
        ["start", "error"],
      ]);
      expect(streams.slice(1).map((s) => s.at(-1))).toMatchObject([
        { error: { class: "rate_limited", retryable: true } },
        { error: { class: "auth", retryable: false } },
        { error: { class: "invalid_request", retryable: false } },
      ]);
      expect(DEFAULT_RETRYABLE_CLASSES).toContain("rate_limited");
      const end = streams[0]?.at(-1) as Extract<ModelEvent, { type: "finish" }>;
      expect(issues("usage", end.usage)).toEqual([]);
      expect(issues("cost", end.cost)).toEqual([]);
      expect(end.usage.input.total).toEqual({
        state: "unknown",
        reason: "unsupported",
        evidence: [],
      });
      expect(model.requests).toHaveLength(4);
      for (const s of streams) {
        expect(s.filter((e) => ["finish", "error", "aborted"].includes(e.type))).toHaveLength(1);
      }
    },
    HEAVY,
  );

  it(
    "ends an aborted call with one `aborted` event, refuses unknown capabilities, and estimates without a guess",
    async () => {
      const model = createFakeModel({ scope, turns }, deps());
      expect(
        (
          await all(
            model.stream(
              request(1),
              { capture: { requestBody: "digest", raw: false } },
              { signal: AbortSignal.abort() },
            ),
          )
        ).map((e) => e.type),
      ).toEqual(["aborted"]);
      expect(refused(await model.capabilities({ endpoint: "e", model: "m" }))).toBe(
        "capabilities_unknown",
      );
      const estimate = model.estimate(request(1));
      expect(estimate).toMatchObject({
        cost: { state: "unpriced" },
        inputTokens: { method: "heuristic" },
        outputCap: "64",
      });
      expect(issues("call-estimate", estimate)).toEqual([]);
    },
    HEAVY,
  );
});

describe("the fake ExecHandle", () => {
  const fence = { holder: "h", generation: 2 } as ExecRequest["fence"];
  const req = (over: Partial<ExecRequest> = {}): ExecRequest => ({
    fence,
    stop: "cooperative",
    environment: { exposures: [], allowlist: { PATH: "/bin" } },
    timeoutMs: 1000,
    writeSet: "none",
    ...over,
  });
  const text = (s: ReadableStream<Uint8Array>) => new Response(s).text();

  it(
    "runs scripted commands and records each completion; a stale fence refuses",
    async () => {
      const exec = createFakeExec(
        { placement: "p-1", fence, programs: { make: { stdout: "built\n", code: 2 } } },
        deps(),
      );
      const r = await exec.exec({ kind: "argv", argv: ["echo", "a", "b"] }, req());
      if (r.kind !== "completed") {
        throw new Error("expected a completion");
      }
      expect([await text(r.stdout), r.completion.exit, r.completion.environment.names]).toEqual([
        "a b\n",
        { kind: "code", code: 0 },
        ["PATH"],
      ]);
      expect(issues("exec-completion", r.completion)).toEqual([]);
      const made = await exec.exec({ kind: "argv", argv: ["make"] }, req());
      expect(made.kind === "completed" && [made.completion.exit, await text(made.stdout)]).toEqual([
        { kind: "code", code: 2 },
        "built\n",
      ]);
      const missing = await exec.exec({ kind: "shell", script: "ls" }, req());
      expect(missing.kind === "completed" && missing.completion.exit).toEqual({
        kind: "code",
        code: 127,
      });
      expect(
        refused(
          await exec.exec(
            { kind: "argv", argv: ["echo"] },
            req({ fence: { ...fence, generation: 1 } }),
          ),
        ),
      ).toBe("stale_fence");
      expect(issues("sandbox-capabilities", exec.capabilities)).toEqual([]);
      expect(exec.capabilities.isolation).toBe("emulated");
    },
    HEAVY,
  );

  it(
    "reads, writes with a pre-image check and lists the workspace; outside paths and a closed handle refuse",
    async () => {
      const exec = createFakeExec(
        { placement: "p-1", fence, files: { "a.txt": "one", "d/b.txt": "two" } },
        deps(),
      );
      const read = await exec.readFile("a.txt", { maxBytes: 2 });
      expect(
        read.kind === "read" && [new TextDecoder().decode(read.bytes), read.truncated],
      ).toEqual(["on", true]);
      const listed = await all(exec.list("", { recursive: true, digests: true }));
      expect(listed.map((e) => e.path)).toEqual(["a.txt", "d/b.txt"]);
      for (const e of listed) {
        expect(issues("file-entry", e)).toEqual([]);
      }
      expect((await all(exec.list(""))).map((e) => e.path)).toEqual(["a.txt"]);
      const pre = listed[0]?.digest;
      expect(
        refused(
          await exec.writeFile("a.txt", new TextEncoder().encode("x"), {
            expectPre: `sha256:${"0".repeat(64)}`,
          }),
        ),
      ).toBe("pre_image_mismatch");
      expect(
        await exec.writeFile("a.txt", new TextEncoder().encode("x"), pre ? { expectPre: pre } : {}),
      ).toMatchObject({ kind: "written" });
      expect(new TextDecoder().decode(exec.files.get("a.txt"))).toBe("x");
      for (const p of ["../x", "/etc/x", ""]) {
        expect(refused(await exec.readFile(p)), p).toBe("path_outside_workspace");
      }
      await exec.close();
      await exec.close();
      expect(refused(await exec.exec({ kind: "argv", argv: ["echo"] }, req()))).toBe(
        "handle_closed",
      );
    },
    HEAVY,
  );
});

describe("the fake enforcement probe (HOST-03a's seam; T64a)", () => {
  it(
    "is the backend shape admission binds, and each report validates and carries its configured level for the profile it was given",
    async () => {
      expectTypeOf(createFakeProbe).returns.toMatchTypeOf<{
        readonly capabilities: SandboxCapabilities;
        probe(profile: SandboxProfile): Promise<ProbeReport>;
      }>();
      expect(() => createFakeProbe({ level: "some" } as never)).toThrow(RefusedError);
      const profile = { fs: { forbid: [] } } as unknown as SandboxProfile;
      for (const level of ["full", "partial", "none"] as const) {
        const p = createFakeProbe({ level }, deps());
        const report = await p.probe(profile);
        expect(issues("probe-report", report), level).toEqual([]);
        expect([report.level, p.probed]).toEqual([level, [profile]]);
        const states = Object.values(report.dimensions).map((d) => d.state);
        expect(
          states.every((s) => s === "enforced"),
          level,
        ).toBe(level === "full");
        expect(
          states.every((s) => s === "none"),
          level,
        ).toBe(level === "none");
      }
    },
    HEAVY,
  );
});

describe("the fake DecisionPoint", () => {
  const generation = {
    storeEpoch: 0,
    session: 1,
    placement: 1,
    principalPolicy: 1,
    grants: 1,
    writer: 1,
    scopeFreeze: 0,
  } as DecisionContext["generation"];
  const context = {
    run,
    principal: "p",
    generation,
    policy: {
      schema: { id: "heniochos/testkit/test-policy@1", digest: `sha256:${"b".repeat(64)}` },
      digest: `sha256:${"b".repeat(64)}`,
    },
    residency: "unattended",
    approverEligibility: "unattended-deny",
    evaluatedAt: "1970-01-01T00:00:00.000Z",
    budgetAccount: { scope, id: "a" },
    taintFacts: [],
  } as unknown as DecisionContext;
  const effect = (kinds: readonly string[], args = "1"): ProposedEffect => {
    const content = {
      digest: `hmac-sha256:${args.repeat(64)}`,
      origin: scope,
      erasureScope: "e",
      epoch: 0,
      digestDomain: "keyed-content@1",
      byteLength: 1,
    };
    return {
      origin: "model",
      effect: { run, ordinal: 1 },
      args: content,
      preview: content,
      argsDigest: content.digest,
      requirements: kinds.map((kind) =>
        kind === "exec"
          ? {
              kind,
              scope: {
                program: "echo",
                cwd: { include: ["/**"], except: [] },
                pty: false,
                commands: "opaque",
                network: "none",
              },
            }
          : { kind, scope: { store: "s", owner: "o" } },
      ),
      effectClass: "irreversible",
      mediation: {
        origin: "mediated",
        placement: "host",
        missing: [],
        coverage: [],
        completeness: "unknown",
      },
    } as unknown as ProposedEffect;
  };

  it(
    "returns typed decisions: a permit with its authorization, an ask, and a deny by default",
    async () => {
      const dp = createFakeDecisionPoint({ permit: ["exec"], ask: ["state.write"] }, deps());
      const permit = await dp.decide(effect(["exec"]), context);
      expect(permit.verdict).toBe("permit");
      if (permit.verdict !== "permit") {
        throw new Error("expected a permit");
      }
      expect(dp.verify(permit.authorization, { effect: effect(["exec"]), generation })).toBe(true);
      expect(dp.verify(permit.authorization, { effect: effect(["exec"], "2"), generation })).toBe(
        false,
      );
      expect(
        dp.verify(permit.authorization, {
          effect: effect(["exec"]),
          generation: { ...generation, grants: 2 },
        }),
      ).toBe(false);
      expect((await dp.decide(effect(["state.write"]), context)).verdict).toBe("ask");
      const denials = [
        await dp.decide(effect(["fs.write"]), context),
        await dp.decide(effect([]), context),
        await dp.decide(effect(["exec", "fs.write"]), context),
      ];
      expect(denials.map((d) => d.verdict)).toEqual(["deny", "deny", "deny"]);
      expect(denials[0]).toMatchObject({ reason: { code: "no_policy" } });
      for (const d of [permit, ...denials, ...dp.journal]) {
        expect(issues("decision", d)).toEqual([]);
      }
      expect(dp.journal).toHaveLength(5);
    },
    HEAVY,
  );

  it("revalidates against the current binding and expiry: a changed effect or an expired permit is denied", async () => {
    const dp = createFakeDecisionPoint(
      { permit: ["exec"], ttlMs: 1500 },
      { ...deps(), clock: steppedClock(0, 1000) },
    );
    const permit = await dp.decide(effect(["exec"]), context);
    if (permit.verdict !== "permit") {
      throw new Error("expected a permit");
    }
    expect((await dp.revalidate(permit.authorization, effect(["exec"]), "dispatch")).verdict).toBe(
      "permit",
    );
    expect(
      await dp.revalidate(permit.authorization, effect(["exec"], "2"), "dispatch"),
    ).toMatchObject({ verdict: "deny", reason: { code: "binding_mismatch" } });
    expect(await dp.revalidate(permit.authorization, effect(["exec"]), "resume")).toMatchObject({
      verdict: "deny",
      reason: { code: "authorization_expired" },
    });
  });
});

describe("the fake BudgetMeter", () => {
  const account = { scope, id: "acct" } as Parameters<BudgetMeter["view"]>[0];
  let ops = 0;
  const op = (id = `op-${(ops += 1)}`) => ({ id, scope, principal: "p" }) as OperationRef;
  const reserve = (reservation: string, n: string, expectedRevision: number) =>
    ({
      account,
      owner: run,
      reservation,
      amount: { model_calls: n },
      binding: `sha256:${"c".repeat(64)}`,
      expectedRevision,
    }) as unknown as Parameters<BudgetMeter["reserve"]>[0];

  it(
    "reserves within the allocation and refuses past it; settles, views and bounds exposure",
    async () => {
      const meter = createFakeBudget(
        { accounts: [{ account, allocation: { model_calls: "3" } }] },
        deps(),
      );
      const a = await meter.reserve(reserve("r1", "2", 0), op());
      expect(a.kind).toBe("accepted");
      const past = await meter.reserve(reserve("r2", "2", 1), op());
      expect(past).toMatchObject({
        kind: "refused",
        reason: { code: "budget_exhausted" },
        definitive: true,
      });
      expect(await meter.reserve(reserve("r2", "1", 0), op())).toMatchObject({
        kind: "refused",
        reason: { code: "revision_stale" },
      });
      expect(
        await meter.reserve(
          { ...reserve("r2", "1", 1), account: { ...account, id: "nope" } } as never,
          op(),
        ),
      ).toMatchObject({ kind: "refused", reason: { code: "account_unknown" } });
      const exposure = await meter.exposure(account);
      expect(exposure).toMatchObject({
        exposures: [{ reservation: "r1", amount: { model_calls: "2" } }],
        bound: { model_calls: "2" },
      });
      expect(
        await meter.settle(
          { account, reservation: "r1", proof: [], expectedRevision: 1 } as never,
          op(),
        ),
      ).toMatchObject({ kind: "accepted" });
      const view = await meter.view(account);
      expect(view).toMatchObject({ revision: 2, committed: { model_calls: "2" }, reserved: {} });
      for (const r of [a, past]) {
        expect(issues("control-outcome", r)).toEqual([]);
      }
      expect(issues("funding-state", view)).toEqual([]);
      expect(issues("in-flight-bound", exposure)).toEqual([]);
      expect(refused(await meter.view({ ...account, id: "nope" } as never))).toBe(
        "account_unknown",
      );
    },
    HEAVY,
  );

  it("returns a repeated operation's first outcome and never charges twice; another request under the same id refuses", async () => {
    const meter = createFakeBudget(
      { accounts: [{ account, allocation: { model_calls: "5" } }] },
      deps(),
    );
    const first = await meter.reserve(reserve("r1", "2", 0), op("same"));
    const again = await meter.reserve(reserve("r1", "2", 0), op("same"));
    expect(again).toMatchObject({ kind: "accepted", receipt: { replayed: true } });
    expect(first).toMatchObject({ receipt: { replayed: false } });
    expect(await meter.view(account)).toMatchObject({
      revision: 1,
      reserved: { model_calls: "2" },
    });
    expect(await meter.reserve(reserve("r9", "1", 1), op("same"))).toMatchObject({
      kind: "refused",
      reason: { code: "operation_conflict" },
    });
    for (const m of ["transfer", "account", "correct"] as const) {
      expect(await meter[m]({} as never, op())).toMatchObject({
        kind: "refused",
        reason: { code: "fake_unsupported" },
      });
    }
  });
});

describe("the fake Scorer", () => {
  const scale = {
    schema: { id: "heniochos/testkit/test-scale@1", digest: `sha256:${"e".repeat(64)}` },
    digest: `sha256:${"e".repeat(64)}`,
  } as const;
  const target = {
    schema: { id: "heniochos/testkit/test-case@1", digest: `sha256:${"f".repeat(64)}` },
    digest: `sha256:${"f".repeat(64)}`,
  } as const;

  it(
    "returns an outcome: scored, not-scorable for missing evidence or no verdict, and errored on a failed read",
    async () => {
      const ledger = createFakeLedger({ scope }, deps());
      const receipt = await ledger.sink(run).append([draft("_app.run.ended")]);
      const terminal = { run, seq: receipt.last, hash: receipt.head.hash };
      const subject = (t = terminal, c: typeof target = target) =>
        ({
          subject: { run, terminal: t },
          trial: { scope, subject: run, scoring: [], trial: "trial-1" },
          evidence: [],
          case: c,
        }) as unknown as Parameters<Scorer["score"]>[0];
      const scorer = createFakeScorer(
        { verdicts: { [target.digest]: { pass: true } }, scale },
        { reader: ledger },
      );
      const scored = await scorer.score(subject());
      expect(scored).toMatchObject({
        kind: "scored",
        raw: { pass: true },
        evidence: [{ seq: receipt.last, hash: receipt.head.hash }],
      });
      const missing = await scorer.score(
        subject({ ...terminal, hash: `sha256:${"0".repeat(64)}` }),
      );
      expect(missing).toMatchObject({
        kind: "not-scorable",
        reason: { code: "evidence_missing" },
        cause: "infrastructure",
      });
      const noVerdict = await scorer.score(
        subject(terminal, { ...target, digest: `sha256:${"9".repeat(64)}` }),
      );
      expect(noVerdict).toMatchObject({
        kind: "not-scorable",
        reason: { code: "oracle_unavailable" },
        cause: "task",
      });
      const broken = createFakeScorer(
        { verdicts: {}, scale },
        { reader: { ...ledger, get: async () => Promise.reject(new Error("down")) } },
      );
      const errored = await broken.score(subject());
      expect(errored).toMatchObject({ kind: "errored", cause: "infrastructure" });
      for (const o of [scored, missing, noVerdict, errored]) {
        expect(issues("outcome", o)).toEqual([]);
      }
    },
    HEAVY,
  );
});

describe("the records the bare loop sends through the seams", () => {
  it(
    "validate against their committed contracts schemas",
    async () => {
      const f = createLoopFixture();
      const seen: [string, unknown][] = [];
      const spy = <T extends object>(seam: T, schemas: Record<string, readonly string[]>): T =>
        new Proxy(seam, {
          get: (t, k, r) =>
            typeof k === "string" && k in schemas
              ? (...args: unknown[]) => (
                  schemas[k]?.forEach((name, i) => name && seen.push([name, args[i]])),
                  (Reflect.get(t, k, r) as (...a: unknown[]) => unknown).apply(t, args)
                )
              : Reflect.get(t, k, r),
        });
      const seams = {
        ...f.seams,
        model: spy(f.seams.model, { stream: ["model-request"] }),
        sink: spy(f.seams.sink, { append: [] }),
        exec: spy(f.seams.exec, { exec: ["command", "exec-request"] }),
        decisions: spy(f.seams.decisions, { decide: ["proposed-effect", "decision-context"] }),
        meter: spy(f.seams.meter, {
          reserve: ["reservation-request", "operation-ref"],
          settle: ["reservation-settlement", "operation-ref"],
        }),
        scorer: spy(f.seams.scorer, { score: ["scoring-subject"] }),
      };
      const sink = f.seams.sink;
      seams.sink = {
        append: (group, options) => (
          group.forEach((d) => seen.push(["event-draft", d])),
          sink.append(group, options)
        ),
      };
      const result = await createBareLoop(f.config, { ...seams, ...f.deps }).run(f.task, {
        maxSteps: 4,
      });
      expect(result.outcome).toBe("completed");
      expect(new Set(seen.map(([n]) => n))).toEqual(
        new Set([
          "model-request",
          "event-draft",
          "command",
          "exec-request",
          "proposed-effect",
          "decision-context",
          "reservation-request",
          "reservation-settlement",
          "operation-ref",
          "scoring-subject",
        ]),
      );
      for (const [name, value] of seen) {
        expect(issues(name, value), name).toEqual([]);
      }
    },
    HEAVY,
  );
});
