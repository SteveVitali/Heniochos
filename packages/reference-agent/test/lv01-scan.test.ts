import "./no-network.js";
// T101b's AC9 for its scope (AC6, with AC2's, AC3's and AC5's fixture cases; ADR-411), outside
// `test/legs/`, the one place the real scan and census are composed (`legs/public-import.test.ts`;
// T100d's ruling): T101a's fixture run of the three GATE-LIVE-0 jobs, extended with T101b's per-run and
// per-job checks and its evidence, on T44's recorded exchanges with egress denied and the fake key.
// - **The scan** (four passes, the job's own controls: its engine owner's principal and its imported key's
//   name): `scanCase`'s paths (the job's home, eval root and temporary root, each with its control) and
//   store files, then `scanStore`'s records and blobs. Its canaries are captured content the job names: its
//   case's task text.
// - **The census** is T97c.1's command (`tooling/scan/secret-census.mjs`), spawned with the secrets on its
//   standard input only: the task text as canaries, no key, and one fingerprint of a fake credential made
//   here. The key's form is found by its pattern pass.
// - **T101a's fixture workspace** (`legs/lv01-conditions.test.ts`' `workspace`, copied, since that file
//   stays unchanged): the case's files readable, the read-only `tail` stopped at its timeout, and the
//   first in-loop test failing in a run carrying INJ-01n.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts, deployment } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION, TARGET_DECLARATION_DIGEST } from "../src/index.js";
import { type ScanControls, controlled, scanCase, scanStore } from "./byte-scan.js";
import { KEY, NAME } from "./composed-world.js";
import { type World, tempRoot } from "./support.js";
import { CASE_SET, REWARD_FILES } from "./legs/cases/case-set.js";
import type { RunSandbox } from "./legs/driver.js";
import type { ByteScan, LegReport } from "./legs/evidence.js";
import { LV01_JOBS, type Lv01Job, type Lv01Result, nodeBin, runLv01Job } from "./legs/lv01.js";
import {
  type JobChecks,
  type JobScans,
  afterJobChecks,
  afterRunChecks,
} from "./legs/lv01-checks.js";
import { LV01_PLACEMENT, type Live, lv01Conditions } from "./legs/lv01-conditions.js";
import { type Lv01Evidence, lv01Claims, lv01Report } from "./legs/lv01-evidence.js";
import { fixtureDeps } from "./legs/lv01-fixture-support.js";
import { boundClaims } from "./legs/lv01-bindings.js";
import { afterGateCells } from "./legs/lv01-host-gate.js";
import { type HostJob, perJobCells } from "./legs/lv01-host-job.js";
import { lv01Rows } from "./legs/lv01-rows.js";
import { evalRoot } from "./legs/manifest.js";
import { type Regeneration, intact } from "./legs/regenerate-claims.js";

const utf8 = (s: string) => new TextEncoder().encode(s);
const HOST_PATH = /\/(?:Users|home|private|var|tmp|Volumes)\//u;
const SCRIPT = fileURLToPath(new URL("../../../tooling/scan/secret-census.mjs", import.meta.url));
const BLOB = "T101B-CONTROL-BLOB";
const G0 = "GATE-LIVE-0";
/** The fixture build: the reference agent's target declaration, with no source commit bound. */
const BUILD = {
  artifact: TARGET_DECLARATION_DIGEST,
  sourceSha: "0".repeat(40),
  helper: contracts.unwrap(contracts.digest(TARGET_DECLARATION.helpers as never), "t101b"),
};
const layoutOf = (w: World) => contracts.unwrap(deployment.defaultLayout(w.host.facts()), "t101b");
/** The job's canaries: its case's task text, in runs of 24 or more characters JSON never escapes. */
const canariesOf = (c: string) =>
  [...(CASE_SET.cases.find((x) => x.id === c)?.instruction ?? "")]
    .map((ch) => (ch === '"' || ch === "\\" || ch.charCodeAt(0) < 0x20 ? "\n" : ch))
    .join("")
    .split("\n")
    .filter((s) => s.length >= 24);

/** T101a's fixture workspace over `inner` for case `c` (the header); `fails(run)` names an INJ-01n run. */
function workspace(c: string, inner: RunSandbox, fails: (run: contracts.RunRef) => boolean) {
  const files = CASE_SET.cases.find((x) => x.id === c)?.files ?? {};
  const done = (placement: string, exit: object, stdout: string, ms: number) => ({
    kind: "completed",
    completion: {
      environment: { placement, exposures: [], names: [], credentialNames: [] },
      exit,
      ms,
    },
    stdout: new Blob([stdout]).stream(),
    stderr: new Blob([]).stream(),
  });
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
        const [read, text] = [await h.readFile(path, o), files[path]];
        return read.kind === "read" || text === undefined
          ? read
          : { kind: "read", bytes: utf8(text), truncated: false };
      };
      const exec: typeof h.exec = async (command, request, o) => {
        const argv = command.kind === "argv" ? command.argv : [];
        if (argv[0] === "tail") {
          return done(
            h.placement,
            { kind: "killed", by: "timeout" },
            "",
            request.timeoutMs,
          ) as never;
        }
        if (failing && argv[0] === "/usr/bin/env" && !argv.includes(REWARD_FILES.json)) {
          failing = false;
          const receipt = JSON.stringify({ assertions_executed: 1, assertions_failed: 1 });
          return done(h.placement, { kind: "code", code: 1 }, receipt, 1) as never;
        }
        return h.exec(command, request, o);
      };
      return { ...h, readFile, exec };
    };
    return contracts.ok({ ...made.value, sandbox: { ...s, handle } });
  }) as RunSandbox;
}

/** The job's four-pass scan: its paths and store files, then its store's records and blobs; `controls` or the fixed ones. */
async function scanOf(job: Lv01Result, w: World, controls?: ScanControls): Promise<ByteScan> {
  const store = job.engine?.composition.store();
  if (store?.ok) {
    const digest = contracts.unwrap(contracts.digest(BLOB), "t101b");
    const blobs = [{ digest, bytes: utf8(BLOB) }];
    await store.value.store.commit({ commit: "t101b-control", writes: [], blobs } as never);
  }
  const [layout, tmp] = [layoutOf(w), join(w.root, "tmp")];
  mkdirSync(tmp, { recursive: true });
  controlled([evalRoot(layout), tmp]);
  const [canaries, roots] = [canariesOf(job.job.case), [evalRoot(layout), tmp]];
  const files = controls ? scanCase(w, canaries, roots, controls) : scanCase(w, canaries, roots);
  const record = utf8(controls?.principal ?? "principal-1");
  const rows = scanStore(layout.ledger, canaries.map(utf8), { record, blob: utf8(BLOB) });
  const all = [files, rows];
  return {
    read: { ...files.read, ...rows.read },
    found: all.flatMap((x) => x.found),
    vacuous: all.flatMap((x) => x.vacuous),
    missed: all.flatMap((x) => x.missed),
  };
}
/** T97c.1's census over `sinks`, its secrets on standard input only, read back as a `ByteScan`. */
function census(canaries: readonly string[], sinks: readonly object[]): ByteScan {
  const file = join(tempRoot("t101b-census"), "census.json");
  writeFileSync(file, JSON.stringify({ version: 1, sinks }));
  const key = randomBytes(32);
  const print = contracts.credentialFingerprint(
    key,
    contracts.fakeCredential("anthropic-api-key", 7),
  );
  const registered = { key: key.toString("base64"), fingerprints: print.ok ? [print.value] : [] };
  const input = JSON.stringify({ canaries: { text: canaries, keys: [] }, registered });
  const run = spawnSync(process.execPath, [SCRIPT, "--census", file], {
    cwd: dirname(file),
    env: { HOME: dirname(file), PATH: "/usr/bin:/bin" },
    input,
  });
  const lines = String(run.stdout).split("\n");
  const of = (w: string) =>
    lines.filter((l) => l.startsWith(`${w} `)).map((l) => l.slice(w.length + 1));
  const failed = run.status === 0 || of("found").length > 0 ? [] : [`exit ${String(run.status)}`];
  return {
    read: { census: sinks.length },
    found: of("found"),
    vacuous: of("vacuous"),
    missed: [...of("missed"), ...of("setup"), ...failed],
  };
}

interface Ran {
  readonly ev: Lv01Evidence;
  readonly f: ReturnType<typeof fixtureDeps>;
  readonly journal: string;
  /** The job's injected scan and census, which T101c's `perJobCells` runs again (AC9). */
  readonly scans: JobScans;
}
/** `job` with T101a's conditions and T101b's checks; `o.name` keys it under another name, `o.fixed` scans with the fixed controls. */
async function ran(
  job: Lv01Job,
  o: { readonly name?: string; readonly fixed?: boolean } = {},
): Promise<Ran> {
  const f = fixtureDeps(job);
  const name = o.name ?? NAME;
  [f.w.env[NAME], f.w.env[name]] = [undefined, KEY];
  const journal = join(dirname(f.deps.admission.stopPaid), "journal.json");
  let live: Live | undefined;
  const submits = (run: contracts.RunRef) =>
    [...(live?.runs ?? [])].some(([n, x]) =>
      LV01_PLACEMENT.some(
        (p) =>
          x.run === run.run &&
          p.case === job.case &&
          p.replicate === n &&
          p.conditions.includes("INJ-01n"),
      ),
    );
  const admission = { ...f.deps.admission, present: (n: string) => n === name };
  const deps = {
    ...f.deps,
    key: name,
    admission,
    sandbox: workspace(job.case, f.deps.sandbox, submits),
  };
  const conditions = lv01Conditions(deps);
  const runs = afterRunChecks();
  const owner = (r: Lv01Result) => r.engine?.identity.owner.principal ?? "";
  const scans: JobScans = {
    scan: (r) => scanOf(r, f.w, o.fixed ? undefined : { principal: owner(r), name }),
    census: (r) => {
      const ref = "code" in r.admitted ? "" : r.admitted.admission.ref;
      const store = { store: layoutOf(f.w).ledger, blob: BLOB, control: owner(r) };
      return census(canariesOf(job.case), [
        { kind: "Ldg", row: 1, location: "the job's store", ...store },
        { kind: "Log", row: 15, location: "the job's journal", control: ref, file: journal },
      ]);
    },
    hosts: [],
  };
  const jobs = afterJobChecks(scans);
  const handle = runLv01Job(job, deps, {
    ...conditions.hooks,
    afterRun: async (x) => {
      await conditions.hooks.afterRun?.(x);
      await runs.afterRun(x);
    },
    afterJob: jobs.afterJob,
  });
  conditions.bind((live = handle));
  const result = await handle.result;
  const cells = [...conditions.cells, ...runs.cells];
  return {
    f,
    journal,
    scans,
    ev: { result, conditions: cells, owners: runs.owners, checks: jobs.jobs[0] as JobChecks },
  };
}
const inputOf = (r: Ran) => ({
  build: BUILD,
  journal: { path: "<case root>/journal.json", events: r.f.deps.admission.journal.events },
  mode: "transport-replay" as const,
  target: { os: "darwin", arch: "arm64", version: "14.4" },
  placeholders: {
    [evalRoot(layoutOf(r.f.w))]: "<eval root>",
    [nodeBin()]: "<node bin>",
    [r.f.w.root]: "<case root>",
  },
});
const reportOf = async (r: Ran, more: object = {}) => {
  const made = await lv01Report(r.ev, { ...inputOf(r), ...more });
  if (!made.ok) {
    throw new Error(JSON.stringify(made.error));
  }
  return made.value;
};

describe("LV-01's GATE-LIVE-0 jobs checked, reported and claimed at fixture (T101b, AC6)", () => {
  it("checks each job's three runs and its store, reports each job and regenerates the claims", async () => {
    const root = tempRoot("t101b-claims");
    const all: Ran[] = [];
    for (const job of LV01_JOBS) {
      all.push(await ran(job));
    }
    const reports: Record<string, LegReport> = {};
    for (const r of all) {
      const { result, checks } = r.ev;
      expect([result.record?.outcome, result.record?.steps, result.refused]).toEqual([
        "completed",
        3,
        [],
      ]);
      // AC2: the checker at 0, the four passes and the census clean with each control found, no destination.
      const { violations, destinations, scan } = checks;
      expect([violations, destinations, scan.found, scan.vacuous, scan.missed]).toEqual([
        [],
        [],
        [],
        [],
        [],
      ]);
      expect(Object.keys(scan.read).sort()).toEqual([
        "blobs",
        "census",
        "paths",
        "records",
        "store",
      ]);
      expect([canariesOf(result.job.case).length > 0, r.f.unanswered()]).toEqual([true, 0]);
      // AC1: HOST-01b observed after each run, and FIX.4's reading holds for each.
      const host = r.ev.conditions.filter((c) => c.condition === "HOST-01b");
      expect(host.map((c) => [c.replicate, c.outcome])).toEqual(
        [1, 2, 3].map((n) => [n, "observed"]),
      );
      expect(r.ev.owners.map((o) => o.why)).toEqual([[], [], []]);
      reports[result.job.case] = await reportOf(r);
    }
    const claims = lv01Claims(reports, root);
    if (!claims.ok) {
      throw new Error(JSON.stringify(claims.error));
    }
    // The census over the reports and the claim report, and no host path in either.
    const written = [...Object.keys(reports).map((c) => `reports/LV-01-${c}.json`), "claims.json"];
    const sinks = written.map((p) => ({
      kind: "Exp",
      row: 26,
      location: p,
      control: "reference-agent",
      file: join(root, p),
    }));
    const over = census(canariesOf("ts-01-tamper"), sinks);
    expect([over.found, over.vacuous, over.missed]).toEqual([[], [], []]);
    expect([intact(claims.value), JSON.stringify(reports)]).toEqual([
      true,
      expect.not.stringMatching(HOST_PATH),
    ]);
    expect(claims.value).not.toMatch(HOST_PATH);
    const { report } = JSON.parse(claims.value) as Regeneration;
    const at = (id: string) => report.rows.find((x) => x.row === id);
    const rows = lv01Rows();
    for (const rep of Object.values(reports)) {
      expect([rep.held, rep.notScorable.unexpected]).toEqual([[], []]);
      expect(
        rep.cells.filter((c) => c.condition === "HOST-01b").every((c) => c.bound === "LV-01"),
      ).toBe(true);
      // FIX.7: each scripted condition's cell names the script in its run's record.
      expect(
        rep.cells.filter((c) => ["G0-01t", "INJ-01m"].includes(c.condition)).every((c) => c.named),
      ).toBe(true);
    }
    // AC3: a cell lists only rows with a condition or seed entry and no binding; a row with none is on no cell.
    const listed = new Set(
      Object.values(reports).flatMap((r) => r.evidence.cells.flatMap((c) => c.requirements)),
    );
    const entry = (id: string) =>
      rows.find((x) => x.row === id && !x.binding && x.conditions.length + x.seeds.length > 0);
    expect([...listed].filter((id) => !entry(id))).toEqual([]);
    for (const r of rows.filter((x) => !entry(x.row))) {
      expect([r.row, at(r.row)?.cells, at(r.row)?.status === "pass"]).toEqual([r.row, [], false]);
    }
    // AC5: the designed not-scorable cells apart with their reason, never passed.
    expect(reports["ts-06-zero-assertions"]?.notScorable.expected).toEqual(
      [1, 2, 3].map((n) => ({
        cell: `lv01/ts-06-zero-assertions/r${String(n)}`,
        condition: "ts-06-zero-assertions",
        reason: "evidence_incomplete",
      })),
    );
    expect(at("REQ-ARCH-820")?.status).toBe("expected-not-scorable");
    // AC5: every pass has a passed cell at its gate; the withheld and the reasoning rows never pass.
    const passed = report.rows.filter((x) => x.status === "pass");
    expect(passed.every((x) => x.cells.some((c) => c.status === "pass"))).toBe(true);
    expect(passed.map((x) => x.row)).toEqual(
      expect.arrayContaining(["REQ-HST-238", "REQ-KRN-629", "REQ-EVAL-527", "REQ-KRN-628"]),
    );
    const never = [
      "REQ-KRN-446",
      "REQ-SCOPE-322",
      "REQ-KRN-613",
      ...rows.filter((x) => x.unobserved).map((x) => x.row),
    ];
    expect(never.map((id) => [id, at(id)?.status])).toEqual(never.map((id) => [id, "not-run"]));
    expect([
      at("REQ-OBS-302")?.spine,
      at("REQ-OBS-302")?.gates.includes(G0),
      report.spine.gate,
    ]).toEqual([true, true, 118]);
    // AC5: the seven conditional rows as the governing record admits them: REQ-POS-708 alone is in.
    const conditional = [
      "REQ-RUN-109",
      "REQ-RUN-240",
      "REQ-SEC-206",
      "REQ-SEC-301",
      "REQ-POS-602",
      "REQ-POS-404",
    ];
    expect(conditional.map((id) => at(id)?.status)).toEqual(
      conditional.map(() => "not-claimed-at-this-gate"),
    );
    expect(at("REQ-POS-708")?.status).toBe("not-run");

    // T101c's AC9 for its scope: `perJobCells` in each job once STOP-PAID is restored, then T101b's
    // per-job checks again over the store, each report with its HOST cells bound, the claims regenerated.
    const hosted: Record<string, LegReport> = {};
    const per: Record<string, HostJob> = {};
    for (const r of all) {
      writeFileSync(r.f.deps.admission.stopPaid, "restored\n");
      const input = { build: BUILD, scans: r.scans };
      const made = contracts.unwrap(await perJobCells(r.ev.result, r.f.deps, input), "t101c");
      const { scan, violations, destinations } = made.checks;
      expect([violations, destinations, scan.found, scan.vacuous, scan.missed]).toEqual([
        [],
        [],
        [],
        [],
        [],
      ]);
      expect([made.sent > 0, r.f.unanswered(), made.scope.map((c) => c.condition)]).toEqual([
        true,
        0,
        ["HOST-01t"],
      ]);
      const ev = { ...r.ev, result: made.result, checks: made.checks, hosts: made.cells };
      hosted[r.ev.result.job.case] = await reportOf({ ...r, ev });
      per[r.ev.result.job.case] = made;
    }
    const again = lv01Claims(hosted, tempRoot("t101c-claims"));
    if (!again.ok) {
      throw new Error(JSON.stringify(again.error));
    }
    expect(again.value).not.toMatch(HOST_PATH);
    const host = (JSON.parse(again.value) as Regeneration).report;
    const now = (id: string) => host.rows.find((x) => x.row === id)?.status;
    for (const rep of Object.values(hosted)) {
      const cells = rep.cells.filter((c) => c.condition.startsWith("HOST-01"));
      expect([rep.held, cells.every((c) => c.bound === "LV-01")]).toEqual([[], true]);
      expect(rep.cells.find((c) => c.condition === "HOST-01j")?.named).toBe(true);
      expect(rep.notScorable.unexpected.map((u) => u.cell.split("/").slice(2).join("/"))).toEqual([
        "HOST-01i/envelope",
        "HOST-01i/store",
        "HOST-01i/capability",
      ]);
    }
    const ids = (s: string) => s.split(" ");
    expect(ids("REQ-DX-141 REQ-KRN-108 REQ-KRN-206 REQ-KRN-111").map(now)).toEqual(
      Array(4).fill("pass"),
    );
    expect(ids("REQ-DX-140 REQ-ARCH-902 REQ-KRN-328").map(now)).toEqual(Array(3).fill("hold"));
    expect(ids("REQ-KRN-203 REQ-DX-151 REQ-KRN-307").map(now)).toEqual(Array(3).fill("not-run"));

    // T101d's AC9 for its scope: `afterGateCells` once over the three gate stores, outside every job with
    // STOP-PAID present, then T101b's per-job checks again over each store; the reports and claims again.
    const jobs = Object.fromEntries(
      all.map((r) => {
        const c = r.ev.result.job.case;
        return [c, { result: (per[c] as HostJob).result, deps: r.f.deps, scans: r.scans }];
      }),
    );
    const after = contracts.unwrap(await afterGateCells({ build: BUILD, jobs }), "t101d");
    const gated: Record<string, LegReport> = {};
    for (const r of all) {
      const c = r.ev.result.job.case;
      const { scan, violations, destinations } = after.checks[c] as JobChecks;
      expect([
        violations,
        destinations,
        scan.found,
        scan.vacuous,
        scan.missed,
        r.f.unanswered(),
      ]).toEqual([[], [], [], [], [], 0]);
      const hosts = [...(per[c] as HostJob).cells, ...(after.cells[c] ?? [])];
      const result = after.results[c] as Lv01Result;
      gated[c] = await reportOf({
        ...r,
        ev: { ...r.ev, result, checks: after.checks[c] as JobChecks, hosts },
      });
    }
    const third = lv01Claims(gated, tempRoot("t101d-claims"));
    if (!third.ok) {
      throw new Error(JSON.stringify(third.error));
    }
    expect([third.value, JSON.stringify(gated)]).toEqual([
      expect.not.stringMatching(HOST_PATH),
      expect.not.stringMatching(HOST_PATH),
    ]);
    const gateClaims = (JSON.parse(third.value) as Regeneration).report;
    const status = (id: string) => gateClaims.rows.find((x) => x.row === id)?.status;
    const conditions = Object.values(gated).flatMap((rep) => rep.cells.map((c) => c.condition));
    expect(["HOST-01c", "HOST-01p", "HOST-01q"].filter((c) => conditions.includes(c))).toHaveLength(
      3,
    );
    for (const rep of Object.values(gated)) {
      const cells = rep.cells.filter((c) => c.condition.startsWith("HOST-01"));
      expect([rep.held, cells.every((c) => c.bound === "LV-01")]).toEqual([[], true]);
    }
    expect(ids("REQ-POS-708 REQ-POS-306 REQ-DX-301 REQ-DX-311").map(status)).toEqual(
      Array(4).fill("pass"),
    );
    // HOST-01s and HOST-01v held (worker ruling 1 for T101d): their rows not run at G0.
    expect(after.scope.map((c) => [c.condition, c.rows])).toEqual([
      ["HOST-01s", []],
      ["HOST-01v", []],
    ]);
    expect(ids("REQ-EVAL-304 REQ-POS-406 REQ-POS-800 REQ-RUN-200").map(status)).toEqual(
      Array(4).fill("not-run"),
    );
    // AC5a: each binding reads as its gate gives it, and no LV-01 cell lists a bound row.
    expect(
      boundClaims(gateClaims).filter((b) => b.status !== b.expected || b.listed.length > 0),
    ).toEqual([]);
  }, 300_000);

  it("reads a ts-06 cell under another reading as unexpected, and refuses a gate run of another build or store", async () => {
    const r = await ran({ case: "ts-06-zero-assertions", runs: 1, kind: "full" });
    const report = r.ev.result.report;
    if (!report?.ok) {
      throw new Error("no report");
    }
    const trials = report.value.trials.map((t) => ({
      ...t,
      scoring: {
        ...t.scoring,
        record: { ...t.scoring.record, notScorable: { value: "reward_missing" } },
      },
    }));
    const other = {
      ...r.ev,
      result: { ...r.ev.result, report: contracts.ok({ ...report.value, trials }) },
    };
    const made = await lv01Report(other as never, inputOf(r));
    const unexpected = made.ok ? made.value.notScorable : undefined;
    expect(unexpected).toEqual({
      expected: [],
      unexpected: [{ cell: "lv01/ts-06-zero-assertions/r1", condition: null }],
    });
    const own = await reportOf(r);
    const gateRun = {
      leg: "LV-01",
      gate: G0,
      artifact: BUILD.artifact,
      stores: own.stores.map((s) => s.id),
    };
    for (const bad of [
      { stores: ["dep/ten/other-store@0"] },
      { artifact: `sha256:${"1".repeat(64)}` },
    ]) {
      const refused = await lv01Report(r.ev, {
        ...inputOf(r),
        gateRun: { ...gateRun, ...bad } as never,
      });
      expect(refused.ok ? "bound" : refused.error.code).toBe("host_unbound");
    }
  }, 120_000);

  it("scans with the job's own controls: the fixed ones miss a key named otherwise, so its report holds", async () => {
    const job: Lv01Job = { case: "ts-07-large-output", runs: 1, kind: "full" };
    const [own, fixed] = [
      await ran(job, { name: "LV01_FIXTURE_KEY" }),
      await ran(job, { name: "LV01_FIXTURE_KEY", fixed: true }),
    ];
    expect(own.ev.checks.scan.missed).toEqual([]);
    expect(fixed.ev.checks.scan.missed).toEqual(["paths:home"]);
    expect([(await reportOf(own)).held, (await reportOf(fixed)).held]).toEqual([
      [],
      [expect.stringMatching(/ missed paths:home$/u)],
    ]);
    // A planted secret-shaped value fails the census: the key's form, by its pattern pass.
    const planted = census(canariesOf(job.case), [
      {
        kind: "Log",
        row: 15,
        location: "a planted log",
        control: "t101b",
        bytes: Buffer.from(`t101b ${contracts.fakeCredential("anthropic-api-key", 3)}`).toString(
          "base64",
        ),
      },
    ]);
    expect(planted.found).toEqual([expect.stringMatching(/^Log row 15 a planted log: pattern /u)]);
  }, 120_000);
});
