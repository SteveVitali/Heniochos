// T26 AC7 (REQ-KRN-224, REQ-ARCH-917, REQ-PLAT-408, REQ-SCOPE-301; SD-046; ADR-123): the census passes
// a synthetic composition whose seams and components are all exercised, fails each injected gap, and
// fails every missing-binder mutant; the budget, decision and checkpoint invariants hold on the same run.
import { SLOT_KEYS } from "@heniochos/contracts/compose";
import { checkCensus, runCensus } from "@heniochos/compose";
import { describe, expect, it } from "vitest";
import { SMALL, bindFor, censusSubject } from "./fixtures/assembly.fixture.js";

const subject = async (gap?: Parameters<typeof censusSubject>[1]) =>
  censusSubject((await bindFor(SMALL)).bound, gap);

describe("the composition census", () => {
  it("passes a synthetic composition: every bound seam called, every instance producing under its id or silent, every entry called, the invariants held", async () => {
    const { report, mutants, passed } = await runCensus(await subject());
    expect(report.error).toBeUndefined();
    expect(report.rows.map((r) => r.verdict)).toEqual(Array(5).fill("passed"));
    expect(report.rows.every((r) => r.calls > 0)).toBe(true);
    expect(
      report.rows
        .filter((r) => r.silent !== undefined)
        .map((r) => r.slot)
        .sort(),
    ).toEqual([SLOT_KEYS.observeOutcome, SLOT_KEYS.toolsOutput].sort());
    expect(
      report.rows
        .filter((r) => r.silent === undefined)
        .every((r) => typeof r.firstEvent === "number"),
    ).toBe(true);
    expect(report.seams.map((s) => `${s.seam} ${s.verdict}`).sort()).toEqual([
      "budget passed",
      "decide passed",
      "exec passed",
      "model passed",
      "sink passed",
    ]);
    expect(report.invariants).toEqual([
      { name: "budget", holds: true },
      { name: "decision", holds: true },
      { name: "checkpoint", holds: true },
    ]);
    expect(report.passed).toBe(true);
    expect(mutants).toHaveLength(10);
    expect(mutants.every((m) => m.failed)).toBe(true);
    expect(passed).toBe(true);
  });

  it("fails each injected gap: an unexercised seam, a component neither producing nor silent, an event without its instance id, and an entry with no call site", async () => {
    const seam = await runCensus(await subject("seam-unexercised"));
    expect(seam.report.seams.find((s) => s.seam === "exec")?.verdict).toBe("unexercised");
    const quiet = await runCensus(await subject("not-producing"));
    expect(quiet.report.rows.find((r) => r.slot === SLOT_KEYS.toolsProvider)?.verdict).toBe(
      "no-event",
    );
    const unstamped = await runCensus(await subject("unstamped"));
    expect(
      unstamped.report.rows
        .filter((r) => r.verdict === "no-event")
        .map((r) => r.slot)
        .sort(),
    ).toEqual([SLOT_KEYS.contextAssemble, SLOT_KEYS.toolsArgs, SLOT_KEYS.toolsProvider].sort());
    const entry = await runCensus(await subject("no-call-site"));
    expect(entry.report.entries.map((e) => `${e.entry} ${e.verdict}`)).toEqual([
      "codingTools passed",
      "progress no-call-site",
    ]);
    for (const r of [seam, quiet, unstamped, entry]) {
      expect([r.report.passed, r.passed]).toEqual([false, false]);
    }
  });

  it("asserts the budget, decision and checkpoint invariants on the same run, and fails each when its call comes too late", async () => {
    for (const name of ["budget", "decision", "checkpoint", "unawaited-checkpoint"] as const) {
      const { report } = await runCensus(await subject(name));
      expect(report.invariants.filter((i) => !i.holds).map((i) => i.name)).toEqual([
        name === "unawaited-checkpoint" ? "checkpoint" : name,
      ]);
      expect(report.seams.every((s) => s.verdict === "passed")).toBe(true);
      expect(report.passed).toBe(false);
    }
  });

  it("fails the missing-binder mutant of every bound slot and seam, even when every component declares silent", async () => {
    const s = await subject();
    const { mutants } = await runCensus(s);
    expect(
      mutants.map((m) => ("slot" in m.removed ? m.removed.slot : m.removed.seam)).sort(),
    ).toEqual(
      [
        ...new Set(s.bound.plan.instances.map((i) => i.slot)),
        "budget",
        "decide",
        "exec",
        "model",
        "sink",
      ].sort(),
    );
    // A silent declaration excuses only the event: a slot nobody reads still has no call.
    const silent = {
      ...s,
      components: s.components.map((c) => ({
        ...c,
        declaration: { ...c.declaration, silent: { reason: "records nothing" } },
      })),
    };
    const all = await runCensus(silent);
    expect([all.report.passed, all.mutants.length, all.mutants.every((m) => m.failed)]).toEqual([
      true,
      10,
      true,
    ]);
  });

  it("does not pass a composition with no binder to remove: without a mutant, nothing shows the census can fail", async () => {
    const s = await subject();
    const empty = {
      ...s,
      bound: { ...s.bound, plan: { ...s.bound.plan, instances: [] } },
      components: [],
      fixture: () => ({ ...s.fixture(), seams: {} }),
      run: async () => undefined,
    };
    const r = await runCensus(empty);
    expect([r.report.passed, r.mutants.length, r.passed]).toEqual([true, 0, false]);
  });

  it("checks evidence purely: a silent declaration excuses only the event, never an unused binding, and a missing oracle fails its row", () => {
    const base = {
      composition: "c",
      planDigest: `sha256:${"a".repeat(64)}` as const,
      seams: [],
      log: [],
      events: [],
    };
    const row = (extra: object) =>
      checkCensus({
        ...base,
        instances: [
          {
            id: "i-1",
            kind: "@heniochos/x#y",
            slot: SLOT_KEYS.toolsOutput,
            calls: 1,
            oracle: true,
            ...extra,
          },
        ],
      }).rows[0]?.verdict;
    expect(row({ silent: "nothing to record", calls: 0 })).toBe("unexercised");
    expect(row({ silent: "nothing to record" })).toBe("passed");
    expect(row({})).toBe("no-event");
    expect(row({ silent: "s", oracle: undefined })).toBe("oracle-missing");
    expect(row({ silent: "s", oracle: false })).toBe("oracle-failed");
    expect(checkCensus({ ...base, instances: [], error: "run-threw" }).passed).toBe(false);
  });

  it("fails the row of an oracle that throws, without failing the census run", async () => {
    const s = await subject();
    const kind = s.components[0]?.declaration.kind as string;
    const { report } = await runCensus({
      ...s,
      oracles: {
        ...s.oracles,
        [kind]: () => {
          throw new Error("oracle bug");
        },
      },
    });
    expect(
      report.rows.filter((r) => r.verdict !== "passed").map((r) => `${r.kind} ${r.verdict}`),
    ).toEqual([`${kind} oracle-failed`]);
  });
});
