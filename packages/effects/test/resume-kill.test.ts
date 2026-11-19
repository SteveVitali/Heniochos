// T41 AC9 (REQ-RUN-415) and AC5's crash loop (REQ-RUN-406; INJ-02i's shape at the fixture layer)
// against real crashes on a SQLite store. A child runs a fixture loop whose keyed `idempotent` effect
// is SIGKILLed mid-step, inside its external action; this process then resumes the run from the
// ledger, which re-executes the effect under its key, and the loop ends: exactly one terminal outcome
// and no duplicate dispatch marker. Then five resume children are each killed before any progress
// fact: the count read back from the durable `ledger.run.resumed` records parks the run on the fifth,
// a resume is refused `parked`, and the recorded unpark moves it on to one terminal outcome. Teardown
// kills every child still running and deletes every file.
import { type ChildProcess, spawn } from "node:child_process";
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import type { EventEnvelope, RunRef } from "@heniochos/contracts";
import type { EffectOutcome } from "@heniochos/contracts/run";
import { createEffectGate } from "@heniochos/effects";
import { type ResumeOutcome, createResumer } from "@heniochos/effects/replay";
import { SPEC_VERSIONS, createLedger, decodeEvent, loadKindRegistry } from "@heniochos/ledger";
import { localHost, openSqliteStore } from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";
import { contextOf, cref, decisionDrafts, decisions, proposal } from "./fixtures/gate.fixture.js";
import { HEADER, SCOPE } from "./fixtures/ledger.fixture.js";
import { VARIANTS, fence, reservations, revalidator } from "./fixtures/recovery.fixture.js";
import {
  CODE,
  HEADER_PLAN,
  HEADER_STRATEGY,
  OPERATOR,
  PRODUCERS,
  callFailed,
  completedTerminal,
  resumeTable,
} from "./fixtures/resume.fixture.js";

const CHILD = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "resume.child.mjs");
const dir = mkdtempSync(join(tmpdir(), "heniochos-t41-kill-"));
const children: ChildProcess[] = [];
afterAll(() => {
  for (const c of children) {
    if (c.exitCode === null && c.signalCode === null) {
      c.kill("SIGKILL");
    }
  }
  rmSync(dir, { recursive: true, force: true });
});
const BASE = {
  scope: SCOPE,
  header: HEADER,
  plan: HEADER_PLAN,
  strategy: HEADER_STRATEGY,
  code: CODE,
  context: contextOf({ scope: SCOPE, run: "r" } as never),
  content: cref("7"),
  proposal: proposal(VARIANTS.Ik),
};

/** Runs one child, waits for its first report line, kills it with SIGKILL and returns the line. */
async function cutOff(
  db: string,
  world: string,
  input: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const c = spawn(process.execPath, [CHILD, db, world, JSON.stringify({ ...BASE, ...input })], {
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
  expect([line.refused, c.signalCode]).toEqual([undefined, "SIGKILL"]);
  return line;
}

/** This process's resumer over the SQLite file, its world a JSON-lines file of applied keys. */
function parent(db: string, world: string) {
  const store = openSqliteStore({ scope: SCOPE, path: db });
  const registry = loadKindRegistry({ table: resumeTable() });
  const ledger = createLedger({}, { store, registry, host: localHost() });
  const resumer = createResumer(
    {},
    {
      ledger,
      producers: PRODUCERS,
      effects: (s) =>
        createEffectGate(
          { maxAttempts: 10 },
          {
            ...s,
            decide: decisions(),
            decisionDrafts,
            fence: fence("confirmed", () => s.writer, ledger.reader),
            revalidator: revalidator(),
            reservations: reservations(),
          },
        ),
      verify: (run) => ledger.verify({ kind: "run", ref: run } as never),
      versions: { supported: SPEC_VERSIONS, decode: (e) => decodeEvent(e, registry) },
      callFailed,
    },
  );
  const keys = () =>
    existsSync(world) ? readFileSync(world, "utf8").split("\n").filter(Boolean) : [];
  const actions = {
    propose: (s: never) =>
      ({
        effect: { ordinal: (s as { effect: number }).effect },
        args: (s as { intent: { args: unknown } }).intent.args,
        argsDigest: (s as { intent: { delivery: { argsDigest: string } } }).intent.delivery
          .argsDigest,
        requirements: [{ kind: "net.connect", scope: {} }],
        origin: "model",
        effectClass: "idempotent",
        preview: cref("f"),
        mediation: { origin: "mediated" },
      }) as never,
    async execute(s: { intent: { tool: { id: string } } }, permit: { key: string }) {
      if (!keys().includes(permit.key)) {
        appendFileSync(world, `${permit.key}\n`);
      }
      return {
        kind: "ok",
        tool: s.intent.tool.id,
        result: { content: cref("7"), label: cref("8") },
      } as EffectOutcome;
    },
  } as never;
  const events = async (run: RunRef, kinds?: readonly string[]) => {
    const out: EventEnvelope[] = [];
    for await (const e of ledger.reader.events(run, kinds ? { kinds } : {})) {
      out.push(e);
    }
    return out;
  };
  const options = (run: RunRef) => ({
    code: CODE,
    placements: ["placement-1"] as never,
    context: contextOf(run),
    actions,
  });
  return { store, resumer, events, options, keys };
}
const TERMINAL = /^ledger\.run\.(completed|failed|cancelled|budget_exhausted|refused)$/;

describe("a SIGKILL mid-step resumes from the ledger to exactly one terminal outcome (AC9, REQ-RUN-415)", () => {
  it("re-executes the cut-off keyed effect once under its key, then ends with one terminal event and no duplicate marker", async () => {
    const [db, world] = [join(dir, "mid.db"), join(dir, "mid.world")];
    const started = await cutOff(db, world, { mode: "start" });
    const run = { scope: SCOPE, run: String(started.run) } as RunRef;
    const p = parent(db, world);
    try {
      const out = (await p.resumer.resume(run, p.options(run))) as {
        ok: boolean;
        value: ResumeOutcome;
      };
      if (!out.ok || !("resumed" in out.value)) {
        throw new Error(`not resumed: ${JSON.stringify(out)}`);
      }
      expect(
        out.value.resumed.effects.effects.map((r) => [r.effect, r.found, r.action, r.state]),
      ).toEqual([[1, "in_doubt", "reexecute", "settled"]]);
      expect((await out.value.gate.close([completedTerminal()])).ok).toBe(true);
      const all = await p.events(run);
      const markers = all
        .filter((e) => e.kind === "effects.effect.dispatched")
        .map((e) => [e.scope.effect, (e.payload as { attempt: number }).attempt]);
      expect([
        all.filter((e) => TERMINAL.test(e.kind)).map((e) => e.kind),
        all.at(-1)?.kind,
        markers,
        new Set(markers.map((m) => m.join(":"))).size,
        p.keys().length,
      ]).toEqual([
        ["ledger.run.completed"],
        "ledger.run.completed",
        [
          [1, 1],
          [1, 2],
        ],
        2,
        1,
      ]);
      expect(await p.resumer.resume(run, p.options(run))).toMatchObject({
        ok: true,
        value: { refused: { code: "closed" } },
      });
    } finally {
      p.store.close();
    }
  }, 60_000);
});

describe("five real crashes without progress park the run (AC5, REQ-RUN-406)", () => {
  it("counts durable resumes, parks on the fifth, refuses a resume, and the recorded unpark leads to one terminal outcome", async () => {
    const [db, world] = [join(dir, "loop.db"), join(dir, "loop.world")];
    const run = {
      scope: SCOPE,
      run: String((await cutOff(db, world, { mode: "start" })).run),
    } as RunRef;
    const lines: Record<string, unknown>[] = [];
    for (let i = 0; i < 5; i += 1) {
      lines.push(await cutOff(db, world, { mode: "resume", run: run.run }));
    }
    expect(lines.slice(0, 4).map((l) => l.attempt)).toEqual([2, 3, 4, 5]);
    expect(lines[4]).toMatchObject({ parked: { resumesWithoutProgress: 5 } });
    const p = parent(db, world);
    try {
      expect(
        (await p.events(run, ["ledger.run.resumed"])).map(
          (e) =>
            (e.payload as { resume: { resumesWithoutProgress: number } }).resume
              .resumesWithoutProgress,
        ),
      ).toEqual([1, 2, 3, 4, 5]);
      expect(
        (await p.events(run))
          .filter((e) => e.kind === "ledger.run.parked" || TERMINAL.test(e.kind))
          .map((e) => e.kind),
      ).toEqual(["ledger.run.parked"]);
      expect(await p.resumer.resume(run, p.options(run))).toMatchObject({
        ok: true,
        value: { refused: { code: "parked", resumesWithoutProgress: 5 } },
      });
      const out = (await p.resumer.unpark(
        run,
        { by: OPERATOR, operation: "op-1" },
        p.options(run),
      )) as { ok: boolean; value: ResumeOutcome };
      if (!out.ok || !("resumed" in out.value)) {
        throw new Error(`not resumed: ${JSON.stringify(out)}`);
      }
      expect([
        out.value.resumed.facts.resumesWithoutProgress,
        out.value.resumed.effects.effects.map((r) => [r.found, r.state]),
      ]).toEqual([1, [["in_doubt", "settled"]]]);
      expect((await out.value.gate.close([completedTerminal()])).ok).toBe(true);
      const all = await p.events(run);
      const attempts = all
        .filter((e) => e.kind === "effects.effect.dispatched")
        .map((e) => (e.payload as { attempt: number }).attempt);
      expect([all.filter((e) => TERMINAL.test(e.kind)).length, attempts, p.keys().length]).toEqual([
        1,
        [1, 2, 3, 4, 5, 6],
        1,
      ]);
    } finally {
      p.store.close();
    }
  }, 120_000);
});
