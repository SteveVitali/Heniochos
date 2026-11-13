// T28 AC4, AC6 and AC8's fixture branches on the SQLite store with real processes (INJ-02j's and
// INJ-02g's shape at the fixture layer): the same effect is cut off three times, each attempt killed
// with SIGKILL after its dispatch marker commits and before any outcome, and each next process takes
// the run over from the dead holder. The cap counts the durable markers, so a killed attempt counts and
// the fourth attempt is refused; the key is the same before every kill and after every takeover, while
// the fence rises. An in-memory counter, the AC-R3-3 mutant, would restart at attempt 1 in each new
// process. Teardown kills every child still running and deletes every file.
import { type ChildProcess, spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import type { RunRef } from "@heniochos/contracts";
import { attemptCount, effectKey } from "@heniochos/effects";
import { createLedger, loadKindRegistry } from "@heniochos/ledger";
import { openSqliteStore } from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";
import { SCOPE, fixtureTable } from "./fixtures/ledger.fixture.js";

const CHILD = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "attempt.child.mjs");
const dir = mkdtempSync(join(tmpdir(), "heniochos-t28-attempts-"));
const children: ChildProcess[] = [];
afterAll(() => {
  for (const c of children) if (c.exitCode === null && c.signalCode === null) c.kill("SIGKILL");
  rmSync(dir, { recursive: true, force: true });
});

/** Runs one child attempt and resolves with its first report line; the child is left running. */
function attempt(path: string, run: string) {
  const c = spawn(process.execPath, [CHILD, path, JSON.stringify(SCOPE), run], { stdio: ["ignore", "pipe", "inherit"] });
  children.push(c);
  const exited = new Promise<void>((resolve) => c.once("exit", () => resolve()));
  const line = new Promise<Record<string, unknown>>((resolve) => createInterface({ input: c.stdout as NodeJS.ReadableStream }).once("line", (l) => resolve(JSON.parse(l) as Record<string, unknown>)));
  return { child: c, line, exited };
}

describe("the attempt cap over the durable count, with real kills (AC4, AC6, AC8)", () => {
  it("counts each killed attempt, refuses the fourth, and keeps one key across every takeover", async () => {
    const path = join(dir, "ledger.db");
    const reports: Record<string, unknown>[] = [];
    let run = "new";
    for (let i = 0; i < 3; i += 1) {
      const a = attempt(path, run);
      const r = await a.line;
      reports.push(r);
      run = String(r["run"]);
      a.child.kill("SIGKILL");
      await a.exited;
      expect(a.child.signalCode).toBe("SIGKILL");
    }
    const last = attempt(path, run);
    const capped = await last.line;
    await last.exited;

    expect(reports.map((r) => r["attempt"])).toEqual([1, 2, 3]);
    expect(capped["capped"]).toBe(3);
    const fences = [...reports.map((r) => Number(r["fence"])), Number(capped["fence"])];
    expect(fences.every((f, i) => i === 0 || f > (fences[i - 1] as number))).toBe(true);
    const key = effectKey({ runId: run, effect: 1 });
    expect(key.ok && reports.every((r) => r["key"] === key.value)).toBe(true);

    const store = openSqliteStore({ scope: SCOPE, path });
    try {
      const reader = createLedger({}, { store, registry: loadKindRegistry({ table: fixtureTable() }) }).reader;
      expect(await attemptCount(reader, { scope: SCOPE, run } as RunRef, 1)).toBe(3);
    } finally {
      store.close();
    }
  }, 60_000);
});
