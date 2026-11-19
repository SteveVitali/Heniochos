// T39 AC1–AC5 against real crashes: for each boundary (B1b, B2, B4, B5) a child process drives one
// effect of every R3 §6.3 variant there on a SQLite store and is killed with SIGKILL; this process
// then takes the run over from the dead holder and recovers it, once with a fence that proves the
// stop and once with one that can only cancel cooperatively. Every cell's action and final state is
// the table's, and no at-most-once effect applies twice. Teardown kills every child still running
// and deletes every file.
import { type ChildProcess, spawn } from "node:child_process";
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import type { RunRef } from "@heniochos/contracts";
import type { RecoveryReport } from "@heniochos/contracts/run";
import { createEffectGate } from "@heniochos/effects";
import { createLedger, loadKindRegistry } from "@heniochos/ledger";
import { localHost, openSqliteStore } from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";
import {
  PRODUCERS,
  contextOf,
  cref,
  decisionDrafts,
  decisions,
  gateTable,
  proposal,
} from "./fixtures/gate.fixture.js";
import { HEADER, SCOPE } from "./fixtures/ledger.fixture.js";
import {
  type FenceMode,
  PRE,
  VARIANTS,
  VARIANT_NAMES,
  type Variant,
  type World,
  actions,
  fence,
  reservations,
  revalidator,
} from "./fixtures/recovery.fixture.js";

const CHILD = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "recovery.child.mjs");
const dir = mkdtempSync(join(tmpdir(), "heniochos-t39-recovery-"));
const children: ChildProcess[] = [];
afterAll(() => {
  for (const c of children) {
    if (c.exitCode === null && c.signalCode === null) {
      c.kill("SIGKILL");
    }
  }
  rmSync(dir, { recursive: true, force: true });
});
type Boundary = "B1b" | "B2" | "B4" | "B5";

/** The world as a JSON-lines file the child and this process both append to. */
function fileWorld(path: string): World {
  const lines = () =>
    existsSync(path)
      ? readFileSync(path, "utf8")
          .split("\n")
          .filter(Boolean)
          .map((l) => JSON.parse(l) as { effect: number; key?: string; undo?: true })
      : [];
  return {
    applied: (e) => lines().filter((l) => l.effect === e && !l.undo).length,
    apply: (e, key) => appendFileSync(path, `${JSON.stringify({ effect: e, key })}\n`),
    hasKey: (k) => lines().some((l) => l.key === k),
    compensate: (e) => appendFileSync(path, `${JSON.stringify({ effect: e, undo: true })}\n`),
    compensated: (e) => lines().some((l) => l.effect === e && l.undo === true),
  };
}

/** Runs the child to `boundary`, kills it with SIGKILL once it reports, and returns the run it created. */
async function crashChild(db: string, world: string, boundary: Boundary): Promise<string> {
  const input = {
    scope: SCOPE,
    header: HEADER,
    context: contextOf({ scope: SCOPE, run: "r" } as never),
    boundary,
    pre: PRE,
    content: cref("7"),
    effects: VARIANT_NAMES.map((v) => ({ variant: v, proposal: proposal(VARIANTS[v]) })),
  };
  const c = spawn(process.execPath, [CHILD, db, world, JSON.stringify(input)], {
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
  return String(line.run);
}

/** Takes the killed child's run over and recovers it under a fence of `mode`. */
async function recoverRun(
  db: string,
  world: World,
  run: string,
  mode: FenceMode,
): Promise<RecoveryReport> {
  const store = openSqliteStore({ scope: SCOPE, path: db });
  try {
    const ledger = createLedger(
      {},
      { store, registry: loadKindRegistry({ table: gateTable() }), host: localHost() },
    );
    const leased = await ledger.acquire({ scope: SCOPE, run } as RunRef, [
      ...PRODUCERS,
      { part: "sandbox" },
    ]);
    if (!leased.ok) {
      throw new Error(`takeover refused: ${leased.error.code}`);
    }
    expect(leased.value.resumed.reason).toBe("holder_dead");
    const { writer, lease } = leased.value;
    const gate = createEffectGate(
      {},
      {
        writer,
        reader: ledger.reader,
        lease,
        decide: decisions(),
        decisionDrafts,
        fence: fence(mode, () => writer, ledger.reader),
        revalidator: revalidator(),
        reservations: reservations(),
      },
    );
    const report = await gate.recover({
      takeover: leased.value.resumed,
      placements: ["placement-1"] as never,
      context: contextOf(writer.run),
      actions: actions(world, (e) => VARIANT_NAMES[e - 1] as Variant),
    });
    if (!report.ok) {
      throw new Error(`recovery refused: ${report.error.code}`);
    }
    await lease.release();
    return report.value;
  } finally {
    store.close();
  }
}

/** The table's (action, state) per cell: B2 and B4 have the same ledger evidence and differ only in the world. */
function expected(v: Variant, boundary: Boundary, fenced: boolean): [string, string] {
  if (boundary === "B5") {
    return ["none", "settled"];
  }
  if (boundary === "B1b") {
    return v === "Ip" ? ["dispatch", "permitted"] : ["dispatch", "settled"];
  }
  if (!fenced && (v === "C" || v === "Cp" || v === "Xp")) {
    return ["quarantine", "in_doubt"];
  }
  const action = {
    P: "recompute",
    O: "reexecute",
    In: "reexecute",
    Ik: "reexecute",
    Ip: "reexecute",
    C: "compensate",
    Cp: "probe",
    X: "surface",
    Xp: "probe",
  }[v];
  return [action, v === "C" ? "resolved" : v === "X" ? "settled_unknown" : "settled"];
}

describe("recovery after a real SIGKILL at every boundary, for every class (AC1–AC5)", () => {
  it("recovers each cell per the table, fenced and unfenced, and never applies an at-most-once effect twice", async () => {
    for (const mode of ["confirmed", "cooperative"] as const) {
      for (const boundary of ["B1b", "B2", "B4", "B5"] as const) {
        const db = join(dir, `${mode}-${boundary}.db`);
        const worldPath = join(dir, `${mode}-${boundary}.world`);
        const run = await crashChild(db, worldPath, boundary);
        const world = fileWorld(worldPath);
        const report = await recoverRun(db, world, run, mode);
        expect(report.stop.kind).toBe(mode === "confirmed" ? "confirmed" : "unproven");
        for (const [i, v] of VARIANT_NAMES.entries()) {
          const row = report.effects.find((x) => x.effect === i + 1);
          expect([mode, boundary, v, row?.action, row?.state]).toEqual([
            mode,
            boundary,
            v,
            ...expected(v, boundary, mode === "confirmed"),
          ]);
          if (VARIANTS[v].class === "compensable" || VARIANTS[v].class === "irreversible") {
            expect([mode, boundary, v, world.applied(i + 1) <= 1]).toEqual([
              mode,
              boundary,
              v,
              true,
            ]);
          }
        }
        expect(report.interrupted.map((x) => x.effect)).toEqual(
          boundary === "B2" || boundary === "B4" ? VARIANT_NAMES.map((_, i) => i + 1) : [],
        );
        // The unfenced arm never touches an at-most-once effect it would have to probe or compensate.
        if (mode === "cooperative" && boundary !== "B1b") {
          for (const v of ["C", "Cp", "Xp"] as const) {
            expect(world.applied(VARIANT_NAMES.indexOf(v) + 1)).toBe(boundary === "B2" ? 0 : 1);
          }
        }
      }
    }
  }, 120_000);
});
