// T93b deliverable 7 (D-T78-3; ADR-295), over the built packages: a kernel run bound to T88's `toolLoop`,
// selected by data and built by T90a's `commandWorld` over `createKernelFromAssembly`, is stopped by the
// host (`evicted`), and resumed through T41's real `createResumer` over the real ledger, on the memory
// store and on a SQLite store in a per-test temporary directory. The kernel releases only a resumed run's
// lease, so the test releases the stopped run's lease through its writer, standing in for the composition
// (D-T78-4). Two kernels on a changed strategy binding are refused `resume_code_mismatch` with nothing
// appended; then the kernel bound as the run started takes the run over with its code identity `equal`,
// read back from the store, and drives it to its terminal. Every record is checked against its committed
// schema. The resumer's gate is effects' real `createEffectGate` over the taken-over writer, with
// stand-ins of its decision drafts, revalidate seam and fence; `recovery`, `usage` and `approvals` are
// stand-ins of their members, and the run begins no effect. The kernel has no `effects` or `ledger` edge,
// and `effects` none to the kernel, so they first meet here. Synthetic values only.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { H, SCOPE, commandWorld, contracts, kernel, ledgers, testkit } from "./kernel-run.mjs";

const load = (p) => import(join(REPO_ROOT, "packages", p));
const effects = await load("effects/dist/index.js");
const { createResumer } = await load("effects/dist/replay.js");
const { openSqliteStore } = await load("ledger/dist/sqlite.js");
const strategies = await load("strategies/dist/index.js");

/** The committed schema at `path` under `packages/contracts/schemas/`, checked by contracts' one validator. */
const valid = (path, value) =>
  contracts.check(
    JSON.parse(readFileSync(join(REPO_ROOT, "packages/contracts/schemas", path), "utf8")),
    value,
  );
const TERMINAL = /^ledger\.run\.(completed|failed|cancelled|budget_exhausted|refused)$/u;
const TOOL_LOOP = { id: strategies.TOOL_LOOP_ID, version: "0.1.0", knobs: {} };
const CHANGED = [
  ["toolLoop with onFinal: yield", { ...TOOL_LOOP, knobs: { onFinal: "yield" } }],
  ["verifyRetry", { id: strategies.VERIFY_RETRY_ID, version: "0.1.0", knobs: {} }],
];
const cref = (c) => ({
  origin: SCOPE,
  erasureScope: "conv-1",
  epoch: 1,
  digest: `hmac-sha256:${c.repeat(64)}`,
  digestDomain: "keyed-content@1",
  byteLength: 8,
});

const cleanups = [];
afterEach(() => {
  for (const c of cleanups.splice(0)) {
    c();
  }
});
const STORES = [
  ["memory", () => ledgers.createMemoryStore({ scope: SCOPE })],
  [
    "sqlite",
    () => {
      const dir = mkdtempSync(join(tmpdir(), "heniochos-t93b-resume-"));
      const store = openSqliteStore({
        scope: SCOPE,
        path: join(dir, "run.db"),
        busyTimeoutMs: 1000,
      });
      cleanups.push(() => (store.close(), rmSync(dir, { recursive: true, force: true })));
      return store;
    },
  ],
];

/**
 * The resume binding (ADR-260 decision 2) over `ledger`: T41's resumer over its reader, `acquire` and
 * chain check, the run's producers, the real registry's version decode, and effects' real gate over each
 * taken-over writer; `cut` collects every call the model builder was asked to close, and none is expected.
 */
function resumeBinding(ledger, run) {
  const registry = ledgers.loadKindRegistry();
  const cut = [];
  const resumer = createResumer(
    {},
    {
      ledger,
      producers: [...kernel.KERNEL_PRODUCERS, { part: "effects" }],
      effects: (s) =>
        effects.createEffectGate(
          {},
          {
            writer: s.writer,
            reader: s.reader,
            lease: s.lease,
            decide: testkit.createFakeDecisionPoint({ permit: [] }),
            decisionDrafts: testkit.standInDecisionDrafts(cref("9")),
            fence: {
              stop: async () => ({
                kind: "unsupported",
                reason: {
                  code: "cooperative_only",
                  schema: { id: "heniochos/kernel-resume/reason@1", digest: H("6") },
                },
              }),
            },
            revalidator: { revalidate: async () => ({ verdict: "deny" }) },
            reservations: { hold: async () => ({ ok: true, value: undefined }) },
          },
        ),
      verify: (r, o) =>
        ledger.verify({ kind: "run", ref: r }, o?.anchor ? { anchor: o.anchor } : {}),
      versions: {
        supported: ledgers.SPEC_VERSIONS,
        decode: (e) => ledgers.decodeEvent(e, registry),
      },
      // A recorded stop cuts off no model call, so the builder is never asked to close one.
      callFailed: (i) => {
        cut.push(i);
        throw new Error("no model call is cut off by a recorded stop");
      },
    },
  );
  const context = {
    run,
    principal: "principal-1",
    residency: "attached",
    approverEligibility: "human",
    generation: {
      storeEpoch: 0,
      session: 1,
      principalPolicy: 1,
      grants: 1,
      writer: 1,
      scopeFreeze: 0,
      placement: 0,
    },
    evaluatedAt: "2026-01-01T00:00:00.000Z",
    policy: { schema: { id: "heniochos/kernel-resume/policy@1", digest: H("2") }, digest: H("3") },
    budgetAccount: { scope: SCOPE, account: "acct-1" },
    taintFacts: [],
  };
  const binding = {
    resumer,
    recovery: () => ({ placements: [], context, actions: {} }),
    usage: async () => undefined,
    approvals: async () => ({ pending: 0 }),
  };
  return { binding, cut };
}
/** The code identity members in which `running` differs from `recorded`. */
const differing = ({ recorded, running }) =>
  [
    ["planDigest", (c) => c.planDigest],
    ["strategy.id", (c) => c.strategy?.id],
    ["strategy.version", (c) => c.strategy?.version],
    ["strategy.knobsHash", (c) => c.strategy?.knobsHash],
  ]
    .filter(([, at]) => at(recorded) !== at(running))
    .map(([name]) => name);

describe("a kernel run resumed through T41's resumer over the real ledger (T93b AC6; D-T78-3; ADR-295)", () => {
  for (const [name, open] of STORES) {
    it(`refuses a changed strategy binding with nothing appended, then takes the run over with its code identity equal (${name})`, async () => {
      const store = open();
      const w = await commandWorld({
        binding: TOOL_LOOP,
        completion: false,
        store,
        steps: [{ text: "done" }],
        started: (h) => h.stop("evicted"),
      });
      const r = await w.run(71);
      expect(r.exit).toEqual({ kind: "suspended", stop: "evicted" });
      const before = await w.events(r.run);
      expect(before.at(-1)).toMatchObject({
        kind: "ledger.run.suspended",
        payload: { driverStop: "evicted" },
      });
      // The kernel releases only a resumed run's lease: the composition releases the stopped one (D-T78-4).
      await r.writer().lease.release();
      // The run's code identity, read from its header in the store.
      const bound = before.find((e) => e.kind === "kernel.strategy.bound").payload;
      const identity = {
        planDigest: before.find((e) => e.kind === "compose.plan.bound").payload.binding.planDigest,
        strategy: { id: bound.id, version: bound.version, knobsHash: bound.knobsHash },
      };
      expect(identity.strategy.id).toBe(strategies.TOOL_LOOP_ID);
      const { binding, cut } = resumeBinding(w.ledger, r.run);
      const head = await w.ledger.reader.head(r.run);

      const refusals = [];
      for (const [, changed] of CHANGED) {
        const other = await commandWorld({ binding: changed, completion: false, store, steps: [] });
        const { kernel: k, env } = other.kernelOf(71, { resume: binding });
        const exit = await k.resume(r.run, env).exit;
        expect(exit).toMatchObject({
          kind: "resume_refused",
          refusal: { code: "resume_code_mismatch", recorded: identity },
        });
        expect.soft(valid("resume-refusal.1.json", exit.refusal)).toMatchObject({ ok: true });
        expect(await w.ledger.reader.head(r.run)).toEqual(head);
        refusals.push({ refusal: exit.refusal, knobs: other.binding.knobs });
      }
      const [knob, retry] = refusals;
      // The knob change keeps the composed plan; verifyRetry's filler changes it, its resolved knobs adding maxRounds.
      expect(differing(knob.refusal)).toEqual(["strategy.knobsHash"]);
      expect(differing(retry.refusal)).toEqual(["planDigest", "strategy.id", "strategy.knobsHash"]);
      expect(retry.refusal.running.strategy.id).toBe(strategies.VERIFY_RETRY_ID);
      expect(Object.keys(retry.knobs)).toContain("maxRounds");

      const { kernel: k, env } = w.kernelOf(71, { resume: binding });
      const exit = await k.resume(r.run, env).exit;
      expect(exit).toEqual({
        kind: "ended",
        outcome: {
          kind: "completed",
          reason: "answered",
          cause: "subject",
          verification: { required: false, status: "not-run" },
        },
      });
      const after = (await w.events(r.run)).slice(before.length);
      const resumed = after.filter((e) => e.kind === "ledger.run.resumed");
      expect(resumed).toHaveLength(1);
      expect(after[0]).toBe(resumed[0]);
      const [taken] = resumed;
      expect(taken.payload).toMatchObject({ reason: "released", fence: 2, previousFence: 1 });
      expect(taken.payload.resume.code).toEqual({ check: "pinned", result: "equal", identity });
      expect.soft(valid("ledger/run-resumed.1.json", taken.payload)).toMatchObject({ ok: true });
      expect.soft(valid("resume-facts.1.json", taken.payload.resume)).toMatchObject({ ok: true });
      // The resumed run goes on to its terminal; its turn proposes no command, and no call was cut off.
      expect(after.map((e) => e.kind).filter((x) => TERMINAL.test(x))).toEqual([
        "ledger.run.completed",
      ]);
      expect(w.seen).toEqual([]);
      expect(cut).toEqual([]);
    });
  }
});
