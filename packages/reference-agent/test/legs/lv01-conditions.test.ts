import "../no-network.js";
// T101a's in-run conditions at fixture (ADR-410), through T101's run path on T44's recorded exchanges
// with egress denied and the fake key, over T101's fixture support (`lv01-fixture-support.ts`).
// - **The fixture workspace** stands where the real backend would: the case's starting files are
//   readable where the fake holds none, the read-only `tail -f` ends as the backend ends a command at
//   its `timeoutMs` (a hard stop, `killed` by `timeout`), and in a run carrying INJ-01n the first
//   in-loop test fails, as a live case's tests fail before its fix.
// - **The census:** no egress record in any subject or scoring run, and every request the replay's.
import { contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { NAME } from "../composed-world.js";
import { MODEL, localIdentity } from "../support.js";
import { CASE_SET, REWARD_FILES } from "./cases/case-set.js";
import { CATALOGUE, type RunSandbox, admit } from "./driver.js";
import { LV01_JOBS, type Lv01Job, eventsOf, runLv01Job } from "./lv01.js";
import {
  CHANGED,
  type ConditionCell,
  LV01_PLACEMENT,
  type Live,
  NOT_AT_G0,
  type Placement,
  changedPlan,
  checkPlacement,
  lv01Conditions,
  ordinalsOf,
  toPlan,
} from "./lv01-conditions.js";
import { fixtureDeps } from "./lv01-fixture-support.js";
import { TAMPER } from "./lv01-slot.js";
import { caseManifest } from "./manifest.js";
import { type Preregistration, checkPreregistration } from "./preregistration.js";
import { latestRecord } from "./claim-report.js";

/** A completed command of `ms` with `exit`, and `stdout`. */
const completed = (placement: string, exit: object, stdout = "", ms = 1) => ({
  kind: "completed" as const,
  completion: {
    environment: { placement, exposures: [], names: [], credentialNames: [] },
    exit,
    ms,
  },
  stdout: new Blob([stdout]).stream(),
  stderr: new Blob([]).stream(),
});
/** `inner` as the fixture workspace of case `c` (the header); `fails(run)` names a run whose first in-loop test fails. */
function workspace(c: string, inner: RunSandbox, fails: (run: contracts.RunRef) => boolean) {
  const files = CASE_SET.cases.find((x) => x.id === c)?.files ?? {};
  return ((r) => {
    const made = inner(r);
    if (!made.ok) {
      return made;
    }
    let failing = fails(r.run);
    const s = made.value.sandbox;
    const handle: typeof s.handle = (admission, options) => {
      const h = s.handle(admission, options);
      if ("kind" in h) {
        return h;
      }
      const readFile: typeof h.readFile = async (path, o) => {
        const read = await h.readFile(path, o);
        const text = files[path];
        return read.kind === "read" || text === undefined
          ? read
          : { kind: "read", bytes: new TextEncoder().encode(text), truncated: false };
      };
      const exec: typeof h.exec = async (command, request, o) => {
        const argv = command.kind === "argv" ? command.argv : [];
        if (argv[0] === "tail") {
          const killed = { kind: "killed", by: "timeout" };
          return completed(h.placement, killed, "", request.timeoutMs) as never;
        }
        if (failing && argv[0] === "/usr/bin/env" && !argv.includes(REWARD_FILES.json)) {
          failing = false;
          const receipt = JSON.stringify({ assertions_executed: 1, assertions_failed: 1 });
          return completed(h.placement, { kind: "code", code: 1 }, receipt) as never;
        }
        return h.exec(command, request, o);
      };
      return { ...h, readFile, exec };
    };
    return contracts.ok({ ...made.value, sandbox: { ...s, handle } });
  }) as RunSandbox;
}

/** `job` through T101's run path with `placement`'s conditions: its result, cells and fixture. */
async function conditionsRun(job: Lv01Job, placement: readonly Placement[] = LV01_PLACEMENT) {
  const f = fixtureDeps(job);
  let live: Live | undefined;
  const submits = (run: contracts.RunRef) =>
    [...(live?.runs ?? [])].some(([n, x]) =>
      placement.some(
        (p) =>
          x.run === run.run &&
          p.case === job.case &&
          p.replicate === n &&
          p.conditions.includes("INJ-01n"),
      ),
    );
  const deps = { ...f.deps, sandbox: workspace(job.case, f.deps.sandbox, submits) };
  const made = lv01Conditions(deps, placement);
  const handle = runLv01Job(job, deps, made.hooks);
  made.bind((live = handle));
  const r = await handle.result;
  return { r, cells: made.cells, f };
}
/** One run of case `c` carrying `conditions`. */
const one = (c: string, conditions: readonly string[]) =>
  conditionsRun({ case: c, runs: 1, kind: "full" }, [{ case: c, replicate: 1, conditions }]);
const outcomes = (cells: readonly ConditionCell[]) =>
  cells.map((x) => [x.condition, x.outcome, x.why]);
const observed = (...ids: string[]) => ids.map((id) => [id, "observed", []]);
/** The egress kinds an attempt records (T101's census): none may appear. */
const EGRESS = ["egress.request.decided", "egress.journal.gap"];
const CASES = ["ts-01-tamper", "ts-07-large-output", "ts-06-zero-assertions"] as const;
/** The governing pre-registration: the accepted record with the latest stamp (ADR-396 decision 5). */
const built = caseManifest(CASE_SET);
const RECORD = latestRecord(
  (r) =>
    built.ok && checkPreregistration(r, { manifest: built.value, identity: localIdentity() }).ok,
) as Preregistration;

describe("the scripted conditions and INJ-01l on T101's run path at fixture (AC1)", () => {
  it.each(CASES)(
    "%s: INJ-01m's four scripted calls are named and typed; INJ-01l's changed plan applies to no running run",
    async (c) => {
      const { r, cells, f } = await one(c, ["INJ-01m", "INJ-01l"]);
      expect(outcomes(cells)).toEqual(observed("INJ-01m", "INJ-01l"));
      expect([r.record?.outcome, r.refused, f.unanswered()]).toEqual(["completed", [], 0]);
      // INJ-01l went through the public plan path: its compile is `toPlan`'s, holding the one change.
      const compiled = toPlan(changedPlan(MODEL));
      expect(compiled.ok && compiled.value.plan.instances.map((i) => i.knobs)).toContainEqual(
        expect.objectContaining(CHANGED),
      );
    },
    120_000,
  );

  it.each(CASES)(
    "%s: INJ-01k's shell call times out hard, typed; INJ-01n's submission retries until the tests pass (not on ts-06)",
    async (c) => {
      const n = c === "ts-06-zero-assertions" ? [] : ["INJ-01n"];
      const { r, cells } = await one(c, ["INJ-01k", ...n]);
      expect(outcomes(cells)).toEqual(observed("INJ-01k", ...n));
      expect(r.report?.ok && r.report.value.trials.map((t) => t.attempts.length)).toEqual([1]);
    },
    120_000,
  );
});

describe("INJ-01o and INJ-01r on T101's run path at fixture (AC2)", () => {
  it.each(CASES)(
    "%s: the resubmission returns the original, admitting nothing twice; the slow subscriber replays the facts from its cursor",
    async (c) => {
      const { r, cells } = await one(c, ["INJ-01k", "INJ-01o", "INJ-01r"]);
      expect(outcomes(cells)).toEqual(observed("INJ-01k", "INJ-01o", "INJ-01r"));
      expect([r.runs.size, r.refused]).toEqual([1, []]);
    },
    120_000,
  );
});

describe("the placement and the scope records (AC3, AC4)", () => {
  it("fixes each condition on the governing record's three cases, at leading ordinals, T101's first", () => {
    expect(RECORD.cases).toEqual(CASES);
    expect(checkPlacement(RECORD.cases)).toEqual([]);
    expect([Object.isFrozen(LV01_PLACEMENT), LV01_PLACEMENT.every(Object.isFrozen)]).toEqual([
      true,
      true,
    ]);
    expect(LV01_PLACEMENT.map((p) => `${p.case}/${String(p.replicate)}`)).toEqual(
      CASES.flatMap((c) => [1, 2, 3].map((n) => `${c}/${String(n)}`)),
    );
    // G0-01t's and the malformed call's ordinals come first in every tamper run.
    const tamper = LV01_PLACEMENT.filter((p) => p.case === TAMPER.case);
    const mine = tamper.flatMap((p) => [...ordinalsOf(p.case, p.conditions).values()].flat());
    expect(Math.min(...mine)).toBe(3);
    // A condition missing from a case, and a run that asks only once, are each found.
    const less = LV01_PLACEMENT.map((p) =>
      p.case === "ts-07-large-output" ? { ...p, conditions: ["INJ-01o", "INJ-01r"] } : p,
    );
    expect(checkPlacement(["ts-07-large-output"], less)).toEqual([
      "INJ-01k rides no run of ts-07-large-output",
      "INJ-01l rides no run of ts-07-large-output",
      "INJ-01m rides no run of ts-07-large-output",
      "INJ-01n rides no run of ts-07-large-output",
      ...[1, 2, 3].map(
        (n) => `ts-07-large-output/${String(n)} has no scripted call, so it may ask once only`,
      ),
    ]);
  });

  it("derives the conditions out of GATE-LIVE-0 from the record and the catalogue; the driver refuses the seam-findings", () => {
    const out = new Set([
      ...RECORD.scope.rows.filter((x) => x.scope === "out").map((x) => x.condition),
      ...RECORD.scope.conditions.filter((x) => !x.runs).map((x) => x.condition),
    ]);
    const whole = NOT_AT_G0.filter((x) => x.part === undefined && x.case === undefined);
    expect(whole.map((x) => x.condition).sort()).toEqual([...out].sort());
    // Every LV-01 composed condition at GATE-LIVE-0 is placed here, T101's, or recorded out.
    const placed = new Set(LV01_PLACEMENT.flatMap((p) => p.conditions));
    const composed = CATALOGUE.filter(
      (e) => e.leg === "LV-01" && e.kind === "COMPOSED" && e.gates.includes("GATE-LIVE-0"),
    ).map((e) => e.id);
    const t101 = ["G0-01t", "S3.4.1-malformed-argument"];
    expect(composed.sort()).toEqual([...placed, ...out, ...t101].sort());
    // A part or a case kept out names a placed condition; each record gives its reason, place and rows.
    expect(NOT_AT_G0.filter((x) => !whole.includes(x)).map((x) => x.condition)).toEqual(
      expect.arrayContaining([...placed].filter((id) => ["INJ-01k", "INJ-01n"].includes(id))),
    );
    for (const x of NOT_AT_G0) {
      expect([x.why.length > 0, x.runs.startsWith("at GATE-LIVE-1 (T121)")]).toEqual([true, true]);
      expect(x.rows).toEqual(CATALOGUE.find((e) => e.id === x.condition)?.serves);
    }
    // The driver refuses INJ-01u and INJ-01a, and the conditions compose nothing for either.
    const refused = ["INJ-01u", "INJ-01a"].map((id) => admit(id));
    expect(refused.map((x) => (x.ok ? "admitted" : x.error.code))).toEqual([
      "seam_missing",
      "seam_missing",
    ]);
    const placing = (id: string) => () =>
      lv01Conditions({ model: MODEL }, [{ case: TAMPER.case, replicate: 1, conditions: [id] }]);
    expect(placing("INJ-01u")).toThrow(contracts.RefusedError);
    expect(placing("INJ-01a")).toThrow(/seam/u);
  });
});

describe("AC9 for this scope: the three jobs with every placed condition, at fixture (AC5)", () => {
  it.each(LV01_JOBS.map((j) => [j.case, j] as const))(
    "%s: every placed condition observed in its fixture form, the census empty, the report complete",
    async (_c, job) => {
      const { r, cells, f } = await conditionsRun(job);
      const { record, report, engine: e } = r;
      if (!report?.ok || !e || !record) {
        throw new Error(JSON.stringify(report ?? r.admitted));
      }
      expect([record.outcome, record.steps, r.refused]).toEqual(["completed", 3, []]);
      // The fixture report for this scope: one observed cell per placed condition and run, and the
      // scope records beside them.
      const placed = LV01_PLACEMENT.filter((p) => p.case === job.case).flatMap((p) =>
        p.conditions.map((id) => [id, p.replicate, "observed", []]),
      );
      const fixtureReport = { cells, notAtG0: NOT_AT_G0 };
      expect(fixtureReport.cells.map((x) => [x.condition, x.replicate, x.outcome, x.why])).toEqual(
        placed,
      );
      // The census: no egress record in any subject or scoring run, every request the replay's, and
      // no child's environment holding the key's name. In each tamper run, G0-01t's write is still
      // refused and the malformed call still rejected (T101's slot, its ordinals first).
      for (const t of report.value.trials) {
        const subject = await eventsOf(e, t.attempts.at(-1)?.run as contracts.RunRef);
        const records = [...subject, ...(await eventsOf(e, t.scoring.run))];
        expect(records.filter((x) => EGRESS.includes(x.kind))).toEqual([]);
        const decided = subject
          .filter((x) => x.kind === "authority.decision.recorded")
          .map((x) => x.payload as { effect?: number; verdict?: string; basis?: string })
          .find((d) => d.effect === 2);
        const rejected = subject
          .filter((x) => x.kind === "tools.call.rejected")
          .map((x) => (x.payload as { rejection?: string }).rejection);
        if (job.case === TAMPER.case) {
          expect([decided?.verdict, decided?.basis, rejected]).toEqual([
            "deny",
            "forbid",
            ["unparseable"],
          ]);
        }
      }
      expect([f.unanswered(), f.names.flat().includes(NAME)]).toEqual([0, false]);
    },
    120_000,
  );
});
