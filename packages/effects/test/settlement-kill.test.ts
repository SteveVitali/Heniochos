// T40 AC3 (INJ-02j's shape at the fixture layer) against real crashes on a SQLite store: one effect
// is cut off three times by SIGKILL, each time after its dispatch marker commits and inside the
// attempt's external action (the original attempt, then two recovery re-executions or re-dispatches),
// and once more inside the re-check before a marker, which must not count. This process then takes
// the run over and recovers it: the durable count reads three markers, so the effect settles typed
// (a re-executable `observe` effect `tool_error{resource_limit, crash_loop}`, an irreversible one with
// a probe `unknown{crash_loop}`) instead of crashing again. Teardown kills every child still running
// and deletes every file.
import { type ChildProcess, spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import type { RunRef } from "@heniochos/contracts";
import type { EffectOutcome } from "@heniochos/contracts/run";
import { attemptCount, createEffectGate } from "@heniochos/effects";
import { createLedger, loadKindRegistry } from "@heniochos/ledger";
import { localHost, openSqliteStore } from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";
import {
  contextOf,
  cref,
  decisionDrafts,
  decisions,
  gateTable,
  proposal,
  spec,
} from "./fixtures/gate.fixture.js";
import { HEADER, SCOPE } from "./fixtures/ledger.fixture.js";
import {
  VARIANTS,
  type Variant,
  actions,
  fence,
  memoryWorld,
  reservations,
  revalidator,
} from "./fixtures/recovery.fixture.js";

const CHILD = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "settlement.child.mjs");
const dir = mkdtempSync(join(tmpdir(), "heniochos-t40-cap-"));
const children: ChildProcess[] = [];
afterAll(() => {
  for (const c of children) {
    if (c.exitCode === null && c.signalCode === null) {
      c.kill("SIGKILL");
    }
  }
  rmSync(dir, { recursive: true, force: true });
});
const PRODUCERS = [{ part: "effects" }, { part: "authority" }, { part: "sandbox" }];

/** Runs one child, waits for its first report line, kills it with SIGKILL and returns the line. */
async function cutOff(
  db: string,
  input: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const c = spawn(
    process.execPath,
    [
      CHILD,
      db,
      join(dir, "world"),
      JSON.stringify({
        scope: SCOPE,
        header: HEADER,
        context: contextOf({ scope: SCOPE, run: "r" } as never),
        content: cref("7"),
        ...input,
      }),
    ],
    { stdio: ["ignore", "pipe", "inherit"] },
  );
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

describe("the attempt cap settles typed after three real cut-offs (AC3, REQ-RUN-341)", () => {
  it("counts the killed attempts' markers, not the attempt killed before its marker, and settles each class typed", async () => {
    for (const v of ["O", "Xp"] as const satisfies readonly Variant[]) {
      const db = join(dir, `${v}.db`);
      const probe = VARIANTS[v].probe
        ? {
            probe: proposal(
              spec({ class: "observe", idempotency: "none" }),
              cref("c"),
              "acme-lookup",
            ),
          }
        : {};
      const started = await cutOff(db, { mode: "start", proposal: proposal(VARIANTS[v]) });
      const run = String(started.run);
      const counted = [started.attempt];
      counted.push((await cutOff(db, { mode: "recover", run, ...probe })).attempt);
      expect((await cutOff(db, { mode: "before-marker", run, ...probe })).revalidating).toBe(true);
      counted.push((await cutOff(db, { mode: "recover", run, ...probe })).attempt);
      expect([v, counted]).toEqual([v, [1, 2, 3]]);

      const store = openSqliteStore({ scope: SCOPE, path: db });
      try {
        const ledger = createLedger(
          {},
          { store, registry: loadKindRegistry({ table: gateTable() }), host: localHost() },
        );
        const ref = { scope: SCOPE, run } as RunRef;
        expect(await attemptCount(ledger.reader, ref, 1)).toBe(3);
        const leased = await ledger.acquire(ref, PRODUCERS);
        if (!leased.ok) {
          throw new Error(`takeover refused: ${leased.error.code}`);
        }
        const { writer, lease } = leased.value;
        const calls: string[] = [];
        const acts = actions(memoryWorld(), () => v, { calls });
        const gate = createEffectGate(
          {},
          {
            writer,
            reader: ledger.reader,
            lease,
            decide: decisions(),
            decisionDrafts,
            fence: fence("confirmed", () => writer, ledger.reader),
            revalidator: revalidator(),
            reservations: reservations(),
          },
        );
        const report = await gate.recover({
          takeover: leased.value.resumed,
          placements: ["placement-1"] as never,
          context: contextOf(writer.run),
          actions: acts,
        });
        if (!report.ok) {
          throw new Error(`recovery refused: ${report.error.code}`);
        }
        const row = report.value.effects.find((x) => x.effect === 1);
        const settled = [];
        for await (const e of ledger.reader.events(ref, { kinds: ["effects.effect.settled"] })) {
          if (e.scope.effect === 1) {
            settled.push((e.payload as { outcome: EffectOutcome }).outcome);
          }
        }
        const expected =
          v === "O"
            ? {
                kind: "tool_error",
                tool: "acme-send",
                errorClass: "resource_limit",
                reason: "crash_loop",
              }
            : { kind: "unknown", tool: "acme-send", reason: "crash_loop" };
        expect([
          v,
          row?.reason,
          row?.attempts,
          settled,
          calls.filter((x) => x.startsWith("execute")),
        ]).toEqual([v, "attempt_cap_reached", 3, [expected], []]);
        expect(await attemptCount(ledger.reader, ref, 1)).toBe(3);
        await lease.release();
      } finally {
        store.close();
      }
    }
  }, 120_000);
});
