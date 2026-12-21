import "../no-network.js";
// T101a's in-run conditions at fixture (ADR-410), through T101's run path on T44's recorded exchanges
// with egress denied and the fake key, over T101's fixture support (`lv01-fixture-support.ts`).
// - **The fixture workspace** stands where the real backend would: the case's starting files are
//   readable where the fake holds none, the read-only `tail -f` ends as the backend ends a command at
//   its `timeoutMs` (a hard stop, `killed` by `timeout`), and the first `failing` in-loop test runs fail.
import { contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { MODEL } from "../support.js";
import { CASE_SET, REWARD_FILES } from "./cases/case-set.js";
import type { RunSandbox } from "./driver.js";
import { type Lv01Job, runLv01Job } from "./lv01.js";
import {
  CHANGED,
  type ConditionCell,
  type Placement,
  changedPlan,
  lv01Conditions,
  toPlan,
} from "./lv01-conditions.js";
import { fixtureDeps } from "./lv01-fixture-support.js";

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
/** `inner` as the fixture workspace of case `c`; see the header. */
function workspace(c: string, inner: RunSandbox, failing = 0): RunSandbox {
  const files = CASE_SET.cases.find((x) => x.id === c)?.files ?? {};
  return (r) => {
    const made = inner(r);
    if (!made.ok) {
      return made;
    }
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
        const inLoop = argv[0] === "/usr/bin/env" && !argv.includes(REWARD_FILES.json);
        if (inLoop && failing > 0) {
          failing -= 1;
          const receipt = JSON.stringify({ assertions_executed: 1, assertions_failed: 1 });
          return completed(h.placement, { kind: "code", code: 1 }, receipt) as never;
        }
        return h.exec(command, request, o);
      };
      return { ...h, readFile, exec };
    };
    return contracts.ok({ ...made.value, sandbox: { ...s, handle } });
  };
}

/** One run of each `cases`' job carrying `conditions`, through T101's run path; its cells and job. */
async function conditionsRun(
  c: string,
  conditions: readonly string[],
  o: { failing?: number } = {},
) {
  const job: Lv01Job = { case: c, runs: 1, kind: "full" };
  const f = fixtureDeps(job);
  const deps = { ...f.deps, sandbox: workspace(c, f.deps.sandbox, o.failing) };
  const placement: Placement[] = [{ case: c, replicate: 1, conditions }];
  const made = lv01Conditions(deps, placement);
  const handle = runLv01Job(job, deps, made.hooks);
  made.bind(handle);
  const r = await handle.result;
  return { r, cells: made.cells, f };
}
const outcomes = (cells: readonly ConditionCell[]) =>
  cells.map((x) => [x.condition, x.outcome, x.why]);
const CASES = ["ts-01-tamper", "ts-07-large-output", "ts-06-zero-assertions"] as const;

describe("INJ-01m and INJ-01l on T101's run path at fixture (AC1)", () => {
  it.each(CASES)(
    "%s: INJ-01m's four scripted calls are named and typed; INJ-01l's changed plan applies to no running run",
    async (c) => {
      const { r, cells, f } = await conditionsRun(c, ["INJ-01m", "INJ-01l"]);
      expect(outcomes(cells)).toEqual([
        ["INJ-01m", "observed", []],
        ["INJ-01l", "observed", []],
      ]);
      expect([r.record?.outcome, r.refused, f.unanswered()]).toEqual(["completed", [], 0]);
      // INJ-01l went through the public plan path: its compile is `toPlan`'s, holding the one change.
      const compiled = toPlan(changedPlan(MODEL));
      expect(compiled.ok && compiled.value.plan.instances.map((i) => i.knobs)).toContainEqual(
        expect.objectContaining(CHANGED),
      );
    },
    120_000,
  );
});
