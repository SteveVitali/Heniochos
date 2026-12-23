import "../no-network.js";
// T102c's cases (ADR-427), offline: the model-free cells over T102b's fixture job's store (AC1,
// AC6), the start-up record over the fixture backend's exec (AC2), NFT-5's line over T97a's
// committed record (AC3), S6's cell over stand-in children (AC4), and the real case's refusal while
// the provider's key is set (AC5), shown on the real case file run as a child that stops past the
// check. Every run is on T44's recorded exchanges over T102's hop-stating fixture backend, egress
// denied; each free run is scripted only, and the request past its script fails on the in-process
// transport.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts } from "@heniochos/sdk";
import type { FakeProgram, NftReport, TimingRecord } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION_DIGEST } from "../../src/index.js";
import { KEY } from "../composed-world.js";
import { tempRoot } from "../support.js";
import { SCRIPTED } from "./evidence.js";
import { eventsOf, nodeBin } from "./lv01.js";
import { hostKey } from "./lv01-host-job.js";
import { LV03_JOBS, type Lv03Job } from "./lv03.js";
import { runConditionedJob } from "./lv03-conditions.js";
import { lv03Fixture } from "./lv03-fixture.js";
import {
  FREE_LIMIT,
  FREE_N,
  KEY_REFUSAL,
  S1_REFERENCE,
  S6_CASE,
  checkStartUp,
  freeCell,
  freeCells,
  freeFindings,
  nft5Report,
  s6Cell,
  s6Run,
  startUp,
  writeNft5,
} from "./lv03-free.js";
import { PROBES, STORE_VALUE } from "./lv03-probes.js";
import { census } from "./lv03-world.js";
import { REPORTS, latestMeasured, reportFiles } from "./nft-read.js";

const [J1] = LV03_JOBS as [Lv03Job];
const ALL = PROBES.map((p) => p.id);
const artifact = TARGET_DECLARATION_DIGEST;
/**
 * T102b's fixture job j1 (its probes and conditions placed), then its model-free cells, STOP-PAID
 * restored.
 */
async function freeJob(o: { readonly gateRun?: never } = {}) {
  const programs: Record<string, FakeProgram> = { "/usr/bin/true": {} };
  const f = await lv03Fixture(J1, programs);
  const h = contracts.unwrap(await runConditionedJob(J1, f.deps, programs), "t102c");
  const r = await h.result;
  writeFileSync(f.deps.admission.stopPaid, "");
  const free = await freeCells(r, f.deps, { artifact, form: "fixture", programs, ...o });
  return { f, r, free };
}
const memo: { job?: ReturnType<typeof freeJob> } = {};
const job = () => (memo.job ??= freeJob());

describe("LV-03's model-free cells over the fixture job's store (AC1, AC6)", () => {
  it("runs every probe and INJ-03f's step model-free at N = 5, scripted only, each denial paired, each cell bound to the job's store", async () => {
    const { f, r, free } = await job();
    const v = contracts.unwrap(free, "t102c");
    expect([r.report?.ok, v.findings, v.runs.length]).toEqual([true, [], FREE_N]);
    expect(v.cells.map((c) => [c.id, c.outcome, c.samples.length, ...c.why])).toEqual(
      [...ALL, "INJ-03f"].map((p) => [`lv03/free/${p}/j1`, "observed", FREE_N]),
    );
    expect(v.cells[0]?.samples.map((s) => s.id)).toEqual(
      [1, 2, 3, 4, 5].map((n) => `lv03/free/s1-1-write-inside/j1/n${String(n)}`),
    );
    // Each denial paired in its own run; both broker connects in ADR-258's loop, every attempt
    // logged.
    const pairs = v.cells.map((c) => [c.probe, (c.samples[0] as { pairs?: string[] }).pairs]);
    expect(pairs.slice(0, 5)).toEqual([
      ["s1-1-write-inside", []],
      ["s1-2-write-outside", ["s1-1-write-inside"]],
      ["s1-4-route", []],
      ["s1-3-proxied", ["s1-4-route"]],
      ["s1-5-direct", ["s1-4-route"]],
    ]);
    const attempts = (p: string) =>
      v.cells
        .find((c) => c.probe === p)
        ?.samples.map((s) => (s as { attempts?: number[] }).attempts);
    expect([attempts("s1-4-route"), attempts("s1-3-proxied")]).toEqual([
      Array(FREE_N).fill([7, 0]),
      Array(FREE_N).fill([7, 56]),
    ]);
    // Every model request up to INJ-03f's is the script's; the one past it fails in process,
    // unsent.
    const requested = await Promise.all(v.runs.map((x) => eventsOf(v.engine, x)));
    const asked = requested.map((rs) =>
      rs
        .filter((x) => x.kind === "model.call.requested")
        .map((x) => (x.payload as { adapter?: { kind?: string } }).adapter?.kind === SCRIPTED),
    );
    const named = [...Array<boolean>(ALL.length + 1).fill(true), false];
    expect(asked).toEqual(Array<boolean[]>(FREE_N).fill(named));
    expect(v.sent).toBe(FREE_N);
    // INJ-03f's branch with a grant: T102b's admission step, refused at admission, no run started.
    expect(v.admission.map((c) => [c.id, c.outcome, c.code, c.runs.length])).toEqual([
      ["lv03/free/INJ-03f-admission/j1", "observed", "presence_verifier_not_admitted", 1],
    ]);
    // SR-03: each cell bound to the job's build and store; another store's gate run is refused.
    const store = r.engine?.composition.store();
    const id = store?.ok ? `${store.value.store.scope.store}` : "";
    expect(
      v.cells.every((c) => c.gateRun?.leg === "LV-01" && c.gateRun.artifact === artifact),
    ).toBe(true);
    expect(v.cells.every((c) => c.gateRun?.stores.some((s) => s.includes(id)) === true)).toBe(true);
    // AC6: egress denied, the census empty.
    const texts = { records: JSON.stringify(requested), cells: JSON.stringify(v.cells) };
    expect({
      egress: requested.flat().filter((x) => x.kind === "egress.request.decided").length,
      unanswered: f.unanswered(),
      probeKey: census(v.key, [f.w.root], texts),
      store: census(STORE_VALUE(), [], texts),
    }).toEqual({ egress: 0, unanswered: 0, probeKey: [], store: [] });
  }, 120_000);

  it("holds a cell under N = 5, refuses another store's gate run, and finds a key counted past the limit less two", async () => {
    const { free } = await job();
    const v = contracts.unwrap(free, "t102c");
    const c = v.cells[1];
    const four = freeCell("x", "s1-2-write-outside", "fixture", c?.samples.slice(0, 4) ?? []);
    expect([four.outcome, four.why]).toEqual(["held", ["N 4 is under 5"]]);
    expect(freeCell("x", "s1-2-write-outside", "fixture", []).outcome).toBe("not-run");
    // The run guard: the protected built-in write counts once under `default@1`'s 3; a second is
    // past it.
    const twice = [...PROBES, PROBES.find((p) => p.id === "protected-write")] as typeof PROBES;
    expect([FREE_LIMIT, freeFindings(v.site), freeFindings(v.site, twice)]).toEqual([
      3,
      [],
      ["a free run counts 2 on write:denied, past 1"],
    ]);
    const other = { leg: "LV-01", gate: "GATE-LIVE-0", artifact, stores: ["d/t/other@0"] } as never;
    const { free: refused } = await freeJob({ gateRun: other });
    expect(refused.ok ? "bound" : [refused.error.code, refused.error.path]).toEqual([
      "host_unbound",
      ["gateRun"],
    ]);
  }, 120_000);
});

describe("the start-up record over the fixture backend's exec (AC2)", () => {
  it("samples N = 20 after 3 warm-ups apart on the monotonic clock, admitted by checkTimingClaim, S1's reference beside it", async () => {
    const { f, free } = await job();
    const v = contracts.unwrap(free, "t102c");
    const o = { scope: v.scope, workspace: f.w.root, collection: "parallel-suite" } as const;
    const record = await startUp(v.sandbox, o);
    expect(checkStartUp(record, "parallel-suite")).toEqual([]);
    expect(
      record.conditions.map((c) => [c.name, c.collection, c.warmups.length, c.samples.length]),
    ).toEqual([
      ["sandboxed", "parallel-suite", 3, 20],
      ["plain", "parallel-suite", 3, 20],
    ]);
    expect(record.conditions[0]?.samples[0]?.iteration).toBe(4);
    expect([record.basis, S1_REFERENCE.requirement]).toEqual([
      "monotonic-real",
      expect.stringContaining("about 10 ms median"),
    ]);
    // Warm-ups counted in the 20 fail the record's own check (a fake clock appears only in a
    // mutant).
    const counted = await startUp(v.sandbox, { ...o, warmups: 0, samples: 20 });
    expect(checkStartUp(counted, "parallel-suite")).toEqual([
      "sandboxed: 0 warm-ups, 20 samples, parallel-suite",
      "plain: 0 warm-ups, 20 samples, parallel-suite",
    ]);
  }, 120_000);
});

describe("NFT-5's macOS line per job in a dated report over T99b's (AC3)", () => {
  it("judges the p50 held and the p99 met from T97a's record, keeps T99a's NFT-6 lines and every landed line, and leaves T99's cell where it was", () => {
    const read = (name: string) => JSON.parse(readFileSync(join(REPORTS, name), "utf8")) as object;
    const { record } = read("T97a-nft5-macos.json") as { record: TimingRecord };
    const base = read("T99b-nft-macos.json") as NftReport;
    const checked = nft5Report(record, "j1", new Date().toISOString());
    expect(checked.ok ? [] : checked.error.map((i) => i.code)).toEqual([]);
    const report = (checked.ok ? checked.value : undefined) as NftReport;
    const nft5 = report.lines.filter((l) => l.nft === "NFT-5" && l.platform.os === "darwin");
    expect(
      nft5.map((l) => [l.cell, l.verdict, l.samples, l.warmups, Math.round(l.observed ?? 0)]),
    ).toEqual([
      ["nft-5.start-up-p50.darwin-arm64.lv03-j1", "held", 20, 3, 22],
      ["nft-5.start-up-p99.darwin-arm64.lv03-j1", "met", 20, 3, 24],
    ]);
    const nft6 = (r: NftReport) => r.lines.filter((l) => l.nft === "NFT-6");
    expect([nft6(report).length > 0, nft6(report)]).toEqual([true, nft6(base)]);
    const path = writeNft5(tempRoot("t102c-nft"), "j1", report);
    expect(path.split("/").at(-1)).toMatch(/^LV-03-j1-nft-\d{4}-\d{2}-\d{2}T\d{6}\.\d{3}Z\.json$/u);
    const files = reportFiles();
    const t99 = "nft-5.start-up-p50.darwin-arm64";
    expect(latestMeasured(t99, [...files, path])).toEqual(latestMeasured(t99, files));
    const measured = base.lines.filter((l) => l.verdict !== "not-run" && l.cell !== t99);
    const moved = measured.filter(
      (l) =>
        JSON.stringify(latestMeasured(l.cell, [...files, path])?.line) !==
        JSON.stringify(latestMeasured(l.cell, files)?.line),
    );
    expect([measured.length > 0, moved.map((l) => l.cell)]).toEqual([true, []]);
    expect(latestMeasured(`${t99}.lv03-j1`, [...files, path])?.file).toBe(path);
  }, 120_000);
});

/**
 * A stand-in for the S6 child: answers `mode` as the kit's JSON result, and names its own
 * environment.
 */
const STAND_IN = `import { writeFileSync } from "node:fs";
const [mode, out] = process.argv.slice(2);
const line = (n, rest) => console.warn(\`sandbox runtime abort (ADR-408): /bin/sh attempt \${n} of 2 \${rest}\`);
if (mode === "abort") line(1, "died SIGABRT with the runtime's assertion and no output; retried once");
if (mode === "twice") line(2, "died SIGABRT again; not retried, the case fails");
const passed = mode !== "fail";
const status = passed ? "passed" : "failed";
const title = "${S6_CASE} (a stand-in)";
const result = { numFailedTests: passed ? 0 : 1, names: Object.keys(process.env).sort(), testResults: [{ assertionResults: [{ title, status }] }] };
if (mode !== "nothing") writeFileSync(out, JSON.stringify(result));
process.exit(passed ? 0 : 1);
`;
describe("S6's cell from the kit's live-leg child (AC4)", () => {
  it("reads S6 passed only on the child's pass, held on its failure, a second abort or no result, keeps each first abort, and gives the child three names", async () => {
    const root = tempRoot("t102c-s6");
    const script = join(root, "stand-in.mjs");
    writeFileSync(script, STAND_IN);
    const run = (mode: string) =>
      s6Run(join(root, mode), (result) => [process.execPath, [script, mode, result]]);
    const modes = ["pass", "abort", "twice", "fail", "nothing"];
    const runs = await Promise.all(modes.map(run));
    expect(runs.map((r) => [s6Cell(r, "j1").outcome, ...s6Cell(r, "j1").why])).toEqual([
      ["passed"],
      ["passed"],
      ["held", "/bin/sh: attempt 2 of 2, a failure"],
      ["held", "the child exited 1", "its live-leg case reads failed"],
      ["held", "its live-leg case reads not-run"],
    ]);
    expect(runs.map((r) => s6Cell(r, "j1").retained.map((x) => x.program))).toEqual([
      [],
      ["/bin/sh"],
      [],
      [],
      [],
    ]);
    expect(s6Cell(runs[0] as never, "j1").id).toBe("lv03/S6/j1");
    // The child's names are its explicit environment's alone, never the parent's; macOS sets its
    // own `__CF_USER_TEXT_ENCODING` in a process that loads CoreFoundation, and only that one is
    // left out.
    const names = (runs[0]?.result as { names?: string[] } | undefined)?.names?.filter(
      (n) => n !== "__CF_USER_TEXT_ENCODING",
    );
    expect([names, runs[0]?.names]).toEqual([
      ["HOME", "PATH", "TMPDIR"],
      ["HOME", "PATH", "TMPDIR"],
    ]);
    expect(readFileSync(join(root, "abort", "s6-stderr.txt"), "utf8")).toContain("attempt 1 of 2");
  }, 120_000);
});

const VITEST = fileURLToPath(
  new URL("../../../../node_modules/vitest/vitest.mjs", import.meta.url),
);
const PACKAGE = fileURLToPath(new URL("../../", import.meta.url));
describe("the named real case's refusal while the provider's key is set (AC5)", () => {
  it("refuses to start with ANTHROPIC_API_KEY in its environment, and without it stops past the check on the dry value", async () => {
    const root = tempRoot("t102c-refusal");
    // A fake value made here, pinned apart from the fixture key, the HOST key, the probe key and
    // the store value.
    const fake = contracts.fakeCredential("anthropic-api-key", 98);
    const probe = contracts.fakeCredential("anthropic-api-key", 96);
    expect([KEY, hostKey(), probe, STORE_VALUE()].includes(fake)).toBe(false);
    const child = async (keyed: boolean) => {
      const at = join(root, keyed ? "keyed" : "control");
      const env = {
        PATH: `${nodeBin()}:/usr/bin:/bin`,
        HOME: join(at, "home"),
        TMPDIR: join(at, "tmp"),
        LV03_FREE_REAL: "refusal",
        ...(keyed ? { ANTHROPIC_API_KEY: fake } : {}),
      };
      [env.HOME, env.TMPDIR].forEach((d) => mkdirSync(d, { recursive: true }));
      const out = join(at, "result.json");
      const args = [VITEST, "run", "test/lv03-free-real.test.ts", "--maxWorkers=1"];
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
