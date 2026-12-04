// T42 AC1 (REQ-RUN-601, REQ-POS-805) against a real crash on a SQLite store. A child process starts a
// run, begins a tool call whose decision is an `ask`, records a timer wait and the approval wait with
// captured content and accumulated counters, and is SIGKILLed while still holding the run's lease.
// This process, a fresh one, reads the wait record back field for field from the store alone, takes
// the run over from the dead holder through the resumer, and answers the approval through the
// revalidate seam: the call dispatches attempt 1 under the arguments the run recorded, with nothing
// carried from the child but the store. Teardown kills every child still running and deletes every file.
import { type ChildProcess, spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import type { EventEnvelope, RunRef } from "@heniochos/contracts";
import type { Revalidator } from "@heniochos/contracts/authority";
import type { EffectIntendedBody, EffectOutcome, RecoveryActions } from "@heniochos/contracts/run";
import { createEffectGate } from "@heniochos/effects";
import { createResumer } from "@heniochos/effects/replay";
import {
  SPEC_VERSIONS,
  createLedger,
  decodeEvent,
  loadKindRegistry,
  readWaits,
} from "@heniochos/ledger";
import { localHost, openSqliteStore } from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";
import { contextOf, cref, decisionDrafts, decisions, proposal } from "./fixtures/gate.fixture.js";
import { HEADER, SCOPE } from "./fixtures/ledger.fixture.js";
import { VARIANTS, fence, reservations } from "./fixtures/recovery.fixture.js";
import {
  CODE,
  HEADER_PLAN,
  HEADER_STRATEGY,
  PRODUCERS,
  callFailed,
  resumeTable,
} from "./fixtures/resume.fixture.js";

const CHILD = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "waits.child.mjs");
const dir = mkdtempSync(join(tmpdir(), "heniochos-t42-kill-"));
const children: ChildProcess[] = [];
afterAll(() => {
  for (const c of children) {
    if (c.exitCode === null && c.signalCode === null) {
      c.kill("SIGKILL");
    }
  }
  rmSync(dir, { recursive: true, force: true });
});
const COUNTERS = {
  activeMs: 125_000,
  steps: 4,
  modelCalls: 3,
  effects: 1,
  consumed: { model_calls: "3", "money:USD": "42" },
};
const INPUT = {
  scope: SCOPE,
  header: HEADER,
  plan: HEADER_PLAN,
  strategy: HEADER_STRATEGY,
  context: contextOf({ scope: SCOPE, run: "r" } as never),
  proposal: proposal(VARIANTS.Ik),
  args: { to: "reviewer@example.invalid", subject: "weekly report" },
  deadline: "2099-01-01T00:00:00.000Z",
  timerAt: "2026-11-16T00:00:00.000Z",
  counters: COUNTERS,
};

/** Runs the child over `db` and SIGKILLs it once it has reported, still holding the run's lease. */
async function killedChild(db: string) {
  const c = spawn(process.execPath, [CHILD, db, JSON.stringify(INPUT)], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  children.push(c);
  const exited = new Promise<void>((resolve) => c.once("exit", () => resolve()));
  const line = await new Promise<Record<string, unknown>>((resolve) =>
    createInterface({ input: c.stdout as NodeJS.ReadableStream }).once("line", (l) =>
      resolve(JSON.parse(l) as Record<string, unknown>),
    ),
  );
  c.kill("SIGKILL");
  await exited;
  return { line, signal: c.signalCode };
}
/** The resumer over `ledger`, its gate re-deciding an answered approval through `revalidator`. */
function resumerOver(
  ledger: ReturnType<typeof createLedger>,
  registry: ReturnType<typeof loadKindRegistry>,
  revalidator: Revalidator,
) {
  return createResumer(
    {},
    {
      ledger,
      producers: PRODUCERS,
      effects: (s) =>
        createEffectGate(
          {},
          {
            ...s,
            decide: decisions(),
            decisionDrafts,
            fence: fence("confirmed", () => s.writer, ledger.reader),
            revalidator,
            reservations: reservations(),
          },
        ),
      verify: (r) => ledger.verify({ kind: "run", ref: r } as never),
      versions: { supported: SPEC_VERSIONS, decode: (e) => decodeEvent(e, registry) },
      callFailed,
    },
  );
}
/** The recovery actions over `run`: only the recorded intent is presented, and each execute is noted in `executed`. */
const actionsOf = (run: RunRef, executed: string[]): RecoveryActions =>
  ({
    propose: (s) =>
      ({
        effect: { run, ordinal: s.effect },
        args: s.intent.args,
        argsDigest: s.intent.delivery.argsDigest,
        requirements: [{ kind: "net.connect", scope: {} }],
        origin: "model",
        effectClass: s.intent.delivery.class,
        preview: cref("f"),
        mediation: { origin: "mediated" },
      }) as never,
    execute: async (s, permit) => (
      executed.push(`${s.effect}:${permit.attempt}`),
      {
        kind: "ok",
        tool: s.intent.tool.id,
        result: { content: cref("7"), label: cref("8") },
      } as EffectOutcome
    ),
  }) as RecoveryActions;

describe("a persisted wait outlives its process (AC1)", () => {
  it("is read back intact by a fresh process after a SIGKILL, and its pending approval resolves through the revalidate seam with the recorded arguments", async () => {
    const db = join(dir, "waits.db");
    const { line, signal } = await killedChild(db);
    expect([line.refused, signal]).toEqual([undefined, "SIGKILL"]);
    const run = { scope: SCOPE, run: line.run } as RunRef;
    const effect = line.effect as number;
    const body = line.body as {
      waits: unknown[];
      counters: unknown;
      clock: { confirmedAt: string };
    };

    // A fresh process over the same file: the wait record and the pending call, from the store alone.
    const store = openSqliteStore({ scope: SCOPE, path: db });
    const registry = loadKindRegistry({ table: resumeTable() });
    const ledger = createLedger({}, { store, registry, host: localHost() });
    const read = await readWaits(ledger.reader, run, Date.parse("2026-11-15T00:00:00.000Z"));
    expect(read.suspended?.body).toEqual(body);
    expect(read.waits.map((w) => [w.record.id, w.state, w.at])).toEqual([
      ["w-approval", "pending", INPUT.deadline],
      ["w-timer", "pending", INPUT.timerAt],
    ]);
    expect(read.waits[0]?.record).toMatchObject({
      source: { kind: "hitl_response", approval: `ap-${effect}`, effect, request: line.request },
      ttl: { kind: "deadline", at: INPUT.deadline },
    });
    expect(read.waits.every((w) => w.record.content?.digestDomain === "keyed-content@1")).toBe(
      true,
    );
    expect(read.suspended?.body.counters).toEqual(COUNTERS);
    const events: EventEnvelope[] = [];
    for await (const e of ledger.reader.events(run)) {
      events.push(e);
    }
    const intent = events.find((e) => e.kind === "effects.effect.intended")
      ?.payload as EffectIntendedBody;
    expect(intent.args).toEqual(line.args);

    // The answer: the resumer takes the run from the dead holder, and the gate re-decides the call from its record.
    const seen: unknown[] = [];
    const revalidator: Revalidator = {
      revalidate: async (request, e, context) => (
        seen.push(request.recorded),
        decisions("permit").decide(e, context)
      ),
    };
    const resumer = resumerOver(ledger, registry, revalidator);
    const executed: string[] = [];
    // Only the recorded intent is presented: nothing comes from a client's history.
    const actions = actionsOf(run, executed);
    const out = await resumer.resume(run, {
      code: CODE,
      placements: ["placement-1"] as never,
      context: contextOf(run),
      actions,
    });
    if (!out.ok || !("resumed" in out.value)) {
      throw new Error("the takeover did not resume");
    }
    expect(out.value.resumed.facts.resumesWithoutProgress).toBe(1);
    expect(out.value.resumed.approvals.pending).toBe(1);
    expect(
      (await out.value.gate.view(effect)).ok &&
        ((await out.value.gate.view(effect)) as { value: { state: string } }).value.state,
    ).toBe("pending_approval");
    const answered = await out.value.gate.answer(effect, { context: contextOf(run), actions });
    expect(answered).toMatchObject({
      ok: true,
      value: { state: "settled", outcome: { kind: "ok" } },
    });
    expect(seen).toEqual([
      {
        kind: "pending-approval",
        approval: `ap-${effect}`,
        binding: `sha256:${"e".repeat(64)}`,
        deadline: INPUT.deadline,
      },
    ]);
    expect(executed).toEqual([`${effect}:1`]);
    const after = await readWaits(ledger.reader, run, Date.parse("2026-11-15T00:00:00.000Z"));
    expect(after.waits.map((w) => w.state)).toEqual(["resolved", "pending"]);
    store.close();
  }, 30_000);

  // T94n.2 deliverable 1 (F3; ADR-339): the approval's binding is the one its decision record
  // committed, never the request's requirement digest. A fresh gate after the takeover answers the
  // approval through a revalidator that compares the recorded binding as authority does (the
  // committed decision record's `approval.binding` for that approval, `binding_changed` on a
  // mismatch) and stands in for an approve committed before the stop.
  it("answers an approval after the takeover against its decision record's binding, and dispatches attempt 1 once", async () => {
    const db = join(dir, "binding.db");
    const { line, signal } = await killedChild(db);
    expect([line.refused, signal]).toEqual([undefined, "SIGKILL"]);
    const run = { scope: SCOPE, run: line.run } as RunRef;
    const effect = line.effect as number;
    const store = openSqliteStore({ scope: SCOPE, path: db });
    const registry = loadKindRegistry({ table: resumeTable() });
    const ledger = createLedger({}, { store, registry, host: localHost() });
    const verdicts: string[] = [];
    const revalidator: Revalidator = {
      async revalidate(request, e, context) {
        const recorded = request.recorded as { approval?: string; binding?: string };
        let committed: unknown;
        for await (const x of ledger.reader.events(run, {
          kinds: ["authority.decision.recorded"],
        })) {
          const a = (x.payload as { approval?: { id?: string; binding?: string } }).approval;
          committed = a?.id === recorded.approval ? a?.binding : committed;
        }
        const d =
          committed === recorded.binding
            ? await decisions("permit").decide(e, context)
            : await decisions("deny").decide(e, context);
        verdicts.push(d.verdict === "permit" ? "permit" : "binding_changed");
        return d;
      },
    };
    const executed: string[] = [];
    const actions = actionsOf(run, executed);
    const out = await resumerOver(ledger, registry, revalidator).resume(run, {
      code: CODE,
      placements: ["placement-1"] as never,
      context: contextOf(run),
      actions,
    });
    if (!out.ok || !("resumed" in out.value)) {
      throw new Error("the takeover did not resume");
    }
    const answered = await out.value.gate.answer(effect, { context: contextOf(run), actions });
    expect(verdicts).toEqual(["permit"]);
    expect(answered).toMatchObject({
      ok: true,
      value: { state: "settled", outcome: { kind: "ok" } },
    });
    expect(executed).toEqual([`${effect}:1`]);
    const facts: string[] = [];
    for await (const x of ledger.reader.events(run, {
      kinds: ["effects.effect.dispatched", "effects.effect.settled"],
    })) {
      facts.push(`${x.kind}:${(x.payload as { attempt?: number }).attempt ?? "-"}`);
    }
    expect(facts).toEqual(["effects.effect.dispatched:1", "effects.effect.settled:1"]);
    store.close();
  }, 30_000);
});
