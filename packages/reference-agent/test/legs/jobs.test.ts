// T100c AC1 and AC3 (ADR-396): the leg job over T98's job control, on fixture jobs. Every price is
// fictitious and every credential fake (`present` reads a fake environment object); STOP-PAID, HUMAN-H2's
// readout and LEDGER and the journal are files under each case's own root, and the 150 minutes run
// on an injected clock. No case reaches a provider, a sandbox or a model.
import "../no-network.js";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { localIdentity, tempRoot } from "../support.js";
import { CASE_SET } from "./cases/case-set.js";
import { type LegJournal, openLegJournal } from "./job-journal.js";
import {
  LEG_LIMITS,
  type LegAdmission,
  type LegAdmissionDeps,
  type LegJobInput,
  type LegPlan,
  type LegRun,
  admitLegJob,
  planLegJob,
  runLegJob,
} from "./jobs.js";
import { type CaseManifest, caseManifest } from "./manifest.js";

const KEY = "ANTHROPIC_API_KEY";
const SECRET = contracts.fakeCredential("anthropic-api-key", 100);
const WORDS = '"The provider spend limit is set (fixture words)"';
const usd = (coefficient: string, scale = 2): contracts.Money => ({
  currency: "USD",
  amount: { coefficient, scale },
});
const INPUT: LegJobInput = {
  leg: "LV-10",
  gate: "GATE-LIVE-0",
  cell: "LV-10",
  runs: 2,
  minutes: 60,
  target: "operator-mac",
  authorization: "release-g0",
  credentials: [KEY],
  routeCredential: KEY,
  childEnvNames: ["PATH"],
};
const built = caseManifest(CASE_SET);
const manifest = (built.ok ? built.value : undefined) as CaseManifest;
const identity = localIdentity();

/** A case's world: its journal with GATE-LIVE-0 released, HUMAN-H2 recorded, and STOP-PAID absent. */
function world() {
  const root = tempRoot("legs-jobs");
  const journal = openLegJournal(join(root, "journal.json"), LEG_LIMITS.cap);
  expect(journal.release("GATE-LIVE-0", LEG_LIMITS.share["GATE-LIVE-0"], "release-g0")).toBeNull();
  const h2 = { readout: join(root, "HUMAN-H2.md"), ledger: join(root, "LEDGER.md") };
  writeFileSync(h2.readout, `Status: SIGNED\nOperator decision (verbatim, fixture): ${WORDS}\n`);
  const row = `| 2026-12-15T00:00:00Z | HUMAN-H2 | spend limit | the model key | ${WORDS} | set | decision |`;
  writeFileSync(h2.ledger, `# LEDGER\n\n## GATE DECISIONS\n\n${row}\n\n## RETURN PASS\n`);
  const env: Record<string, string | undefined> = { [KEY]: SECRET };
  const deps: LegAdmissionDeps = {
    journal,
    present: (name) => typeof env[name] === "string",
    stopPaid: join(root, "STOP-PAID"),
    h2,
    preregistration: { manifest, identity },
  };
  const plan = (more: Partial<LegJobInput> = {}) => planLegJob({ ...INPUT, ...more }) as LegPlan;
  const admit = (more: Partial<LegJobInput> = {}, d: Partial<LegAdmissionDeps> = {}) =>
    admitLegJob(plan(more), { ...deps, ...d });
  return { root, journal, deps, plan, admit };
}
type Admitted = ReturnType<typeof admitLegJob>;
/** `[code, path]` of a refusal, else the admission's ref. */
const verdict = (a: Admitted) => ("kind" in a ? [a.code, a.path] : a.admission.ref);
const admitted = (a: Admitted) => {
  expect("kind" in a ? a.code : "admitted").toBe("admitted");
  return a as LegAdmission;
};
const limitAt = (name: string) => ["budget_exhausted", ["limits", name]];
const h7At = (instance: string) => ["budget_insufficient", ["HUMAN-H7", instance]];
const runDeps = (journal: LegJournal, root: string, step: (at: LegRun) => Promise<object>) => ({
  journal,
  stopPaid: join(root, "STOP-PAID"),
  clock: () => 0,
  step: step as (at: LegRun) => Promise<{ readonly cost?: contracts.Money }>,
});
const same = (a: contracts.Money | null | undefined, b: contracts.Money) =>
  a !== null && a !== undefined && contracts.compareMoney(a, b) === "equal";

describe("the leg job (T100c AC1; T100's AC1 on fixture jobs)", () => {
  it("reserves USD 0.30 per full coding run and USD 0.90 per LV-06 long case, and records credentials by presence only", async () => {
    const w = world();
    expect(same(w.plan({ runs: 1 }).reserved, usd("30"))).toBe(true);
    const long = w.plan({
      leg: "LV-06",
      cell: "LV-06",
      gate: "GATE-LIVE-1",
      kind: "long",
      runs: 1,
    });
    expect([long.ceiling, long.reserved].every((m) => same(m, usd("90")))).toBe(true);
    expect(planLegJob({ ...INPUT, kind: "long" })).toMatchObject({ path: ["plan", "kind"] });
    const a = admitted(w.admit());
    expect(same(a.admission.reserved, usd("60"))).toBe(true);
    expect(same(w.journal.book.entry("LV-10/1")?.reserved, usd("60"))).toBe(true);
    const free = admitted(w.admit({ leg: "LV-11", cell: "LV-11", credentials: ["GITHUB_TOKEN"] }));
    const [costs, seen] = [[usd("1234", 4), usd("1", 1)], [] as unknown[]];
    const ran = await runLegJob(
      a,
      runDeps(w.journal, w.root, async (at) => ({ cost: (seen.push(at.ceiling), costs.pop()) })),
    );
    expect(ran).toMatchObject({ outcome: "completed", steps: 2 });
    expect(seen).toEqual([LEG_LIMITS.ceiling.full, LEG_LIMITS.ceiling.full]);
    expect(same(ran.spent, usd("2234", 4))).toBe(true);
    expect(ran.credentials).toEqual([{ name: KEY, provided: "yes" }]);
    expect(free.admission.credentials).toEqual([{ name: "GITHUB_TOKEN", provided: "no" }]);
    const text = readFileSync(join(w.root, "journal.json"), "utf8");
    expect(text.includes(SECRET) || contracts.findCredentials(text).length > 0).toBe(false);
    expect(text).toContain('"provided": "yes"');
  });

  it("refuses a third live job, a same-target probe beside a live job and a job planned over 150 minutes", async () => {
    const w = world();
    const first = admitted(w.admit());
    admitted(w.admit({ leg: "LV-02", cell: "LV-02" }));
    expect(verdict(w.admit({ leg: "LV-01", cell: "LV-01" }))).toEqual(limitAt("live-jobs"));
    const probe = { leg: "LV-11", cell: "LV-11", probe: true, credentials: [] };
    expect(verdict(w.admit(probe))).toEqual(limitAt("same-target-probe"));
    expect(verdict(w.admit({ ...probe, target: "linux-runner" }))).toBe("LV-11/1");
    expect(verdict(w.admit({ leg: "LV-03", cell: "LV-03", minutes: 151 }))).toEqual(
      limitAt("duration"),
    );
    await runLegJob(
      first,
      runDeps(w.journal, w.root, async () => ({ cost: usd("1") })),
    );
    expect(verdict(w.admit({ leg: "LV-01", cell: "LV-01" }))).toBe("LV-01/1");
  });

  it("refuses a second concurrent model request in a job, and starts no run past its 150 minutes", async () => {
    const w = world();
    const job = admitted(w.admit({ runs: 3 }));
    const seen: unknown[] = [];
    const twice = async (at: LegRun) => {
      const pending = at.request(async () => usd("1"));
      seen.push(await at.request(async () => usd("1")), await pending);
      return { cost: usd("2") };
    };
    const ran = await runLegJob(job, runDeps(w.journal, w.root, twice));
    expect(seen[0]).toMatchObject({ code: "budget_exhausted", path: ["limits", "model-requests"] });
    expect(seen[1]).toEqual(usd("1"));
    expect(ran).toMatchObject({
      outcome: "stopped",
      steps: 1,
      reason: { path: ["limits", "model-requests"] },
    });
    let now = 0;
    const slow = {
      ...runDeps(w.journal, w.root, async () => ((now += 100 * 60_000), { cost: usd("1") })),
      clock: () => now,
    };
    const timed = await runLegJob(admitted(w.admit({ runs: 3 })), slow);
    expect(timed).toMatchObject({
      outcome: "stopped",
      steps: 2,
      reason: { path: ["limits", "duration"] },
    });
  });

  it("refuses a reservation past the gate's released share or the cap, and GATE-LIVE-1's release before GATE-LIVE-0's", () => {
    const w = world();
    expect(verdict(w.admit({ runs: 91 }))).toEqual([
      "budget_insufficient",
      ["aggregate", "GATE-LIVE-0"],
    ]);
    expect(verdict(w.admit({ runs: 541 }))).toEqual(h7At("cap"));
    expect(verdict(w.admit({ runs: 90 }))).toBe("LV-10/1");
    const fresh = openLegJournal(join(w.root, "other.json"), LEG_LIMITS.cap);
    expect(fresh.release("GATE-LIVE-1", usd("13500"), "release-g1")).toMatchObject({
      code: "invalid_params",
      path: ["release", "GATE-LIVE-1"],
    });
  });

  it("refuses a paid job while STOP-PAID is present or HUMAN-H2 is unrecorded; a model-free job needs neither", () => {
    const w = world();
    const free = { leg: "LV-11", cell: "LV-11", credentials: [] };
    writeFileSync(w.deps.stopPaid, "");
    expect(verdict(w.admit())).toEqual(["forbidden", ["STOP-PAID"]]);
    expect(verdict(w.admit(free))).toBe("LV-11/1");
    rmSync(w.deps.stopPaid);
    const h2 = (readout: string, ledger = readFileSync(w.deps.h2.ledger, "utf8")) => {
      writeFileSync(w.deps.h2.readout, readout);
      writeFileSync(w.deps.h2.ledger, ledger);
      return verdict(w.admit());
    };
    const signed = readFileSync(w.deps.h2.readout, "utf8");
    const ledger = readFileSync(w.deps.h2.ledger, "utf8");
    for (const [readout, rows] of [
      [signed.replace("SIGNED", "PENDING"), ledger],
      [signed, ledger.replace("HUMAN-H2", "HUMAN-H3")],
      [signed, ledger.replace("fixture words", "other words")],
      [signed, ledger.replace("## GATE DECISIONS", "## OPEN FINDINGS")],
    ] as const) {
      expect(h2(readout, rows)).toEqual(["unauthorized", ["HUMAN-H2"]]);
    }
    rmSync(w.deps.h2.readout);
    expect(verdict(w.admit())).toEqual(["unauthorized", ["HUMAN-H2"]]);
    expect(verdict(w.admit(free))).toBe("LV-11/2");
    expect(h2(signed, ledger)).toBe("LV-10/1");
  });

  it("refuses a job outside the round's list or its gates, not_admitted", () => {
    const w = world();
    expect(verdict(w.admit({ leg: "LV-14", cell: "LV-14" }))).toEqual([
      "not_admitted",
      ["plan", "id"],
    ]);
    expect(verdict(w.admit({ leg: "LV-04", cell: "LV-04" }))).toEqual([
      "not_admitted",
      ["plan", "id"],
    ]);
  });
});

describe("the beyond-the-cap check (T100c AC3; T100's AC7): HUMAN-H7", () => {
  it("refuses an unfunded cell, a re-run past the allowance and a reservation past the cap, each in the journal", () => {
    const w = world();
    expect(verdict(w.admit({ cell: "CELL-10z" }))).toEqual(h7At("new-cell"));
    expect(verdict(w.admit({ leg: "LV-02", cell: "CELL-02a" }))).toEqual(h7At("new-cell"));
    expect(verdict(w.admit({ leg: "LV-02", cell: "CELL-02c", runs: 3 }))).toBe("LV-02/1");
    expect(verdict(w.admit({ leg: "LV-01", cell: "LV-01", rerun: true, runs: 10 }))).toEqual(
      h7At("rerun"),
    );
    expect(verdict(w.admit({ runs: 600 }))).toEqual(h7At("cap"));
    const file = JSON.parse(readFileSync(join(w.root, "journal.json"), "utf8")) as {
      events: { kind: string; cell: string; refusal?: contracts.Refusal }[];
    };
    expect(
      file.events.filter((e) => e.kind === "refused").map((e) => [e.cell, e.refusal?.path]),
    ).toEqual([
      ["CELL-10z", ["HUMAN-H7", "new-cell"]],
      ["CELL-02a", ["HUMAN-H7", "new-cell"]],
      ["LV-01", ["HUMAN-H7", "rerun"]],
      ["LV-10", ["HUMAN-H7", "cap"]],
    ]);
  });

  it("draws a re-run from the cell's allowance, a failed attempt counted, and has none at GATE-LIVE-1", async () => {
    const w = world();
    const failed = admitted(w.admit({ leg: "LV-03", cell: "LV-03", rerun: true, runs: 3 }));
    const held = await runLegJob(
      failed,
      runDeps(w.journal, w.root, () => Promise.reject(new Error("lost"))),
    );
    expect(held).toMatchObject({ outcome: "held", reason: { code: "reservation_held" } });
    const again = { leg: "LV-03", cell: "LV-03", rerun: true };
    expect(verdict(w.admit({ ...again, runs: 3 }))).toEqual(h7At("rerun"));
    expect(verdict(w.admit({ ...again, runs: 2 }))).toBe("LV-03/2");
    expect(w.journal.release("GATE-LIVE-1", usd("13500"), "release-g1")).toBeNull();
    const g1 = { ...again, gate: "GATE-LIVE-1" as const, authorization: "release-g1", runs: 1 };
    expect(verdict(w.admit(g1))).toEqual(h7At("rerun"));
    // The spine legs' allowance is X4's RERUN line, a frozen design record: its legs and its 84 runs.
    const spend = readFileSync(
      new URL("../../../../docs/design/X4_artifacts/round1-spend.csv", import.meta.url),
      "utf8",
    );
    const [, legs = "", runs = ""] = /^RERUN,"([^"]*)",(\d+),/mu.exec(spend) ?? [];
    const spine = Object.entries(LEG_LIMITS.reruns).filter(([cell]) => cell.startsWith("LV-"));
    expect(spine.map(([leg]) => leg)).toEqual(legs.match(/LV-\d\d/gu));
    expect(spine.reduce((n, [, r]) => n + r, 0)).toBe(Number(runs));
  });
});
