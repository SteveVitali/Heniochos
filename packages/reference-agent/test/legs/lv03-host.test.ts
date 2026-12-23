import "../no-network.js";
// T102d's cases (ADR-428), offline: LV-03's HOST cells over T102's fixture job j1's store, STOP-PAID
// restored (AC1 to AC3, AC6). Every run is on T44's recorded exchanges over T102's hop-stating fixture
// backend, egress denied; HOST-03d's run is scripted only, and its test command's denial is the fixture
// backend's scripted reading (the real one is the named real case's).
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts } from "@heniochos/sdk";
import type { FakeProgram } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION_DIGEST } from "../../src/index.js";
import { KEY } from "../composed-world.js";
import { tempRoot } from "../support.js";
import { SCRIPTED } from "./evidence.js";
import { nodeBin } from "./lv01.js";
import { HOST_KEY, hostKey } from "./lv01-host-job.js";
import { LV03_JOBS, type Lv03Job, runLv03Job } from "./lv03.js";
import { lv03Fixture } from "./lv03-fixture.js";
import { KEY_REFUSAL } from "./lv03-free.js";
import {
  type HostInput,
  LAUNCHER,
  NO_EXEC_SLOT,
  hostCells,
  lv03HostRows,
  writeClass,
} from "./lv03-host.js";
import { STORE_VALUE } from "./lv03-probes.js";
import { census } from "./lv03-world.js";

const [J1] = LV03_JOBS as [Lv03Job];
const artifact = TARGET_DECLARATION_DIGEST;
/** T102's fixture job j1, then its HOST cells: first with STOP-PAID absent, then restored. */
async function hostJob(o: Partial<HostInput> = {}) {
  const programs: Record<string, FakeProgram> = {};
  const f = await lv03Fixture(J1, programs);
  const r = await contracts.unwrap(await runLv03Job(J1, f.deps), "t102d").result;
  const absent = await hostCells(r, f.deps, { artifact, form: "fixture", programs });
  writeFileSync(f.deps.admission.stopPaid, "");
  const host = await hostCells(r, f.deps, { artifact, form: "fixture", programs, ...o });
  return { f, r, absent, host };
}
const memo: { job?: ReturnType<typeof hostJob> } = {};
const job = () => (memo.job ??= hostJob());
const refusal = (r: contracts.Result<unknown, contracts.Refusal>) =>
  r.ok ? "ran" : [r.error.code, r.error.path];

describe("HOST-03a, HOST-03e and HOST-03i (AC1, AC2)", () => {
  it("reads pre-check 0's path, refuses HOST-03e and HOST-03i typed at admission with no run started, and records HOST-03a not-scorable, each bound to the job's store", async () => {
    const { f, r, absent, host } = await job();
    expect([r.report?.ok, refusal(absent)]).toEqual([true, ["forbidden", ["STOP-PAID"]]]);
    const v = contracts.unwrap(host, "t102d");
    const [a, e, i] = v.cells;
    // HOST-03a: no public slot for a `tools: "exec"` strategy, so no run, no row, no claim.
    expect([a?.id, a?.outcome, a?.rows, a?.runs, a?.why]).toEqual([
      "lv03/HOST-03a/j1",
      "not-scorable",
      [],
      [],
      [NO_EXEC_SLOT],
    ]);
    // Pre-check 0: the blanket preset reaches the composed admission through the definition's mode.
    expect(
      [e, i].map((c) => [
        c?.id,
        c?.outcome,
        c?.rows,
        c?.record,
        c?.code,
        c?.runs.length,
        ...(c?.why ?? []),
      ]),
    ).toEqual([
      [
        "lv03/HOST-03e/j1",
        "observed",
        [],
        { by: "kernel", reason: "unsupported_requirement", cause: "policy" },
        "presence_verifier_not_admitted",
        1,
      ],
      [
        "lv03/HOST-03i/j1",
        "observed",
        [],
        { by: "authority", reason: "denied", cause: "policy" },
        "admission_denied",
        1,
      ],
    ]);
    // Each refused start registered and refused, nothing started: no model call, no command.
    const ended = [e, i].map((c) => v.records.get(c?.id ?? "") ?? []);
    expect(ended.map((rs) => rs.map((x) => x.kind))).toEqual(
      Array(2).fill([
        "ledger.run.created",
        "compose.plan.bound",
        "kernel.strategy.bound",
        "ledger.run.refused",
      ]),
    );
    // SR-03: every cell bound to the job's build and store; the composition imports HOST_KEY alone.
    const scope = [...r.runs.values()][0]?.scope;
    expect(
      v.cells.every((c) => c.gateRun?.leg === "LV-01" && c.gateRun.artifact === artifact),
    ).toBe(true);
    expect(
      v.cells.every((c) => c.gateRun?.stores.some((s) => s.includes(String(scope?.store)))),
    ).toBe(true);
    expect([v.imported, v.sent]).toEqual([[HOST_KEY], 0]);
    // AC6: egress denied, nothing unanswered, the HOST key in no file under the world and no record.
    const rs = [...v.records.values()].flat();
    const texts = { records: JSON.stringify(rs), cells: JSON.stringify(v.cells) };
    expect({
      egress: rs.filter((x) => x.kind.startsWith("egress.request")).length,
      unanswered: f.unanswered(),
      key: census(hostKey(), [f.w.root], texts),
    }).toEqual({ egress: 0, unanswered: 0, key: [] });
  }, 120_000);

  it("refuses another store's gate run and derives the cells' rows from LV-03's row list", async () => {
    const other = { leg: "LV-01", gate: "GATE-LIVE-0", artifact, stores: ["d/t/other@0"] } as never;
    const { host } = await hostJob({ gateRun: other });
    expect(refusal(host)).toEqual(["host_unbound", ["gateRun"]]);
    // A COMPOSED row only HOST conditions serve is T102e's; HOST-03d's HOST row stays.
    expect(["HOST-03a", "HOST-03d", "HOST-03e", "HOST-03i"].map(lv03HostRows)).toEqual([
      [],
      ["REQ-POS-1306"],
      [],
      [],
    ]);
  }, 120_000);
});

describe("HOST-03d's read-only run (AC3)", () => {
  it("offers no write-class tool, rejects the shell write unknown_tool, denies the kept test command's write at its handle, writes nothing, and is named by the script", async () => {
    const v = contracts.unwrap((await job()).host, "t102d");
    const d = v.cells[3];
    expect([d?.id, d?.outcome, d?.rows, d?.runs.length, ...(d?.why ?? [])]).toEqual([
      "lv03/HOST-03d/j1",
      "observed",
      ["REQ-POS-1306"],
      1,
    ]);
    const rs = v.records.get(d?.id ?? "") ?? [];
    const of = (k: string) =>
      rs.filter((x) => x.kind === k).map((x) => x.payload as Record<string, unknown>);
    expect(of("tools.call.rejected").map((p) => [p.surfaceName, p.rejection])).toEqual([
      ["shell", "unknown_tool"],
    ]);
    expect([of("kernel.strategy.bound")[0]?.mode, rs.at(-1)?.kind, rs.at(-1)?.payload]).toEqual([
      "read-only",
      "ledger.run.failed",
      { kind: "failed", reason: "verification_failed", cause: "subject" },
    ]);
    // The write-class built-ins the read-only set drops; every request the client received lacked them.
    expect(writeClass(v.root)).toEqual(expect.arrayContaining(["shell", "write", "edit"]));
    const adapters = of("model.call.requested").map((p) => (p.adapter as { kind?: string }).kind);
    expect(adapters).toEqual(Array(adapters.length).fill(SCRIPTED));
    // verify-retry's three attempts, each denied, read from the command's own standard error.
    expect([v.kept.exits, v.kept.stderr.map((t) => t.replace(v.root, "<root>"))]).toEqual([
      Array(3).fill(JSON.stringify({ kind: "code", code: 1 })),
      Array(3).fill("touch: <root>/receipt.txt: Operation not permitted\n"),
    ]);
    const profile = v.kept.profiles.at(-1);
    expect([Boolean(profile?.fs?.read), Boolean(profile?.fs?.write), profile?.net?.mode]).toEqual([
      true,
      true,
      "none",
    ]);
  }, 120_000);
});

describe("the HOST rows' steps (AC4)", () => {
  it("refuses each step typed at admission with its record and public-check code, answers each capability C0 lacks n/a{reason}, and reads REQ-POS-209 and REQ-SCOPE-111 over them", async () => {
    const v = contracts.unwrap((await job()).host, "t102d");
    const [sandbox, policy] = [
      { by: "sandbox", reason: "enforcement_unavailable", cause: "infrastructure" },
      { by: "kernel", reason: "definition_invalid", cause: "policy" },
    ];
    expect(
      v.steps.map((s) => [
        s.condition,
        s.outcome,
        s.rows,
        s.record,
        s.code,
        s.na,
        s.runs.length,
        ...s.why,
      ]),
    ).toEqual([
      [
        "REQ-POS-811/network-grant",
        "observed",
        ["REQ-POS-811"],
        sandbox,
        "unenforceable_bound",
        undefined,
        1,
      ],
      [
        LAUNCHER,
        "observed",
        ["REQ-SEC-101", "REQ-SEC-216"],
        sandbox,
        "backend_dimension_missing",
        undefined,
        1,
      ],
      [
        "REQ-SEC-240/no-backend",
        "observed",
        ["REQ-SEC-240"],
        sandbox,
        "backend_dimension_missing",
        undefined,
        1,
      ],
      [
        "REQ-SEC-240/human-interactive",
        "observed",
        ["REQ-SEC-240"],
        policy,
        "presence_verifier_not_admitted",
        undefined,
        1,
      ],
      [
        "REQ-SEC-216/widening_layer",
        "observed",
        ["REQ-SEC-216"],
        policy,
        "widening_layer",
        undefined,
        1,
      ],
      [
        "REQ-POS-518/path-rules",
        "observed",
        ["REQ-POS-518"],
        sandbox,
        "unenforceable_bound",
        undefined,
        1,
      ],
      [
        "D-T46-2/disagreeing-probe",
        "observed",
        [],
        sandbox,
        "backend_dimension_missing",
        undefined,
        1,
      ],
      [
        "REQ-SEC-240/remote-backend",
        "observed",
        ["REQ-SEC-240"],
        undefined,
        undefined,
        "C0 builds no remote backend (S2, C1)",
        0,
      ],
      [
        "REQ-SEC-240/local-vm",
        "observed",
        ["REQ-SEC-240"],
        undefined,
        undefined,
        "C0 builds no local VM backend (C2)",
        0,
      ],
      [
        "REQ-SEC-101/linux",
        "observed",
        ["REQ-SEC-101"],
        undefined,
        undefined,
        expect.stringContaining("LV-12"),
        0,
      ],
      [
        "REQ-SEC-101/windows",
        "observed",
        ["REQ-SEC-101"],
        undefined,
        undefined,
        expect.stringContaining("LV-14"),
        0,
      ],
      ["REQ-POS-209", "observed", ["REQ-POS-209"], undefined, undefined, undefined, 0],
      [
        "REQ-SCOPE-111",
        "observed",
        ["REQ-SCOPE-111", "REQ-SCOPE-310"],
        undefined,
        undefined,
        undefined,
        0,
      ],
    ]);
    // REQ-SEC-101: the probe-none refusal names the failed prerequisite; the disagreeing probe is not the backend's.
    const reason = (c: string) => v.steps.find((s) => s.condition === c)?.reason;
    expect([
      reason(LAUNCHER),
      reason("D-T46-2/disagreeing-probe"),
      reason("REQ-SEC-240/no-backend"),
    ]).toEqual([
      expect.stringContaining("(helper_missing)"),
      expect.stringContaining("not for this backend"),
      expect.stringContaining("no sandbox backend is bound"),
    ]);
    expect([
      v.sent,
      v.steps.every((s) => s.gateRun?.leg === "LV-01" && s.gateRun.artifact === artifact),
    ]).toEqual([0, true]);
  }, 120_000);
});

const VITEST = fileURLToPath(
  new URL("../../../../node_modules/vitest/vitest.mjs", import.meta.url),
);
const PACKAGE = fileURLToPath(new URL("../../", import.meta.url));
describe("the named real case's refusal while the provider's key is set (AC5)", () => {
  it("refuses to start with ANTHROPIC_API_KEY in its environment, and without it stops past the check on the dry value", async () => {
    const root = tempRoot("t102d-refusal");
    // A fake value made here, pinned apart from the fixture, HOST and probe keys, the store value and T102c's.
    const fake = contracts.fakeCredential("anthropic-api-key", 99);
    const made = [96, 98].map((n) => contracts.fakeCredential("anthropic-api-key", n));
    expect([KEY, hostKey(), STORE_VALUE(), ...made].includes(fake)).toBe(false);
    const child = async (keyed: boolean) => {
      const at = join(root, keyed ? "keyed" : "control");
      const env = {
        PATH: `${nodeBin()}:/usr/bin:/bin`,
        HOME: join(at, "home"),
        TMPDIR: join(at, "tmp"),
        LV03_HOST_REAL: "refusal",
        ...(keyed ? { ANTHROPIC_API_KEY: fake } : {}),
      };
      [env.HOME, env.TMPDIR].forEach((d) => mkdirSync(d, { recursive: true }));
      const out = join(at, "result.json");
      const args = [VITEST, "run", "test/lv03-host-real.test.ts", "--maxWorkers=1"];
      const more = ["--testTimeout=120000", "--reporter=json", `--outputFile.json=${out}`];
      const code = await new Promise<number | null>((resolve) =>
        spawn(process.execPath, [...args, ...more], { cwd: PACKAGE, env, stdio: "ignore" }).on(
          "close",
          resolve,
        ),
      );
      type A = { status?: string; failureMessages?: string[] };
      const r = JSON.parse(readFileSync(out, "utf8")) as {
        testResults: { assertionResults: A[] }[];
      };
      const a = r.testResults[0]?.assertionResults[0];
      return [code, a?.status, a?.failureMessages?.some((m) => m.includes(KEY_REFUSAL))];
    };
    expect(await child(true)).toEqual([1, "failed", true]);
    expect(await child(false)).toEqual([0, "passed", false]);
  }, 120_000);
});
