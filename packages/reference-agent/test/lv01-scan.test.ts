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
// - **T101f's AC9 for its scope** (AC6; ADR-414) closes the first case: each job reported again with its
//   predicate cells, the claims regenerated, and REQ-ARCH-910's reading in each job into a dated report.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts, deployment, model } from "@heniochos/sdk";
import { checkNftReport, monotonicClock } from "@heniochos/testkit";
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
  storeRecords,
} from "./legs/lv01-checks.js";
import { LV01_PLACEMENT, type Live, lv01Conditions } from "./legs/lv01-conditions.js";
import { type Lv01Evidence, lv01Claims, lv01Report } from "./legs/lv01-evidence.js";
import { fixtureDeps } from "./legs/lv01-fixture-support.js";
import { boundClaims } from "./legs/lv01-bindings.js";
import { CLAIM_STATUSES } from "./legs/claim-report.js";
import { afterGateCells } from "./legs/lv01-host-gate.js";
import {
  type HostJob,
  hostEngine,
  hostRun,
  jobDefinition,
  later,
  perJobCells,
} from "./legs/lv01-host-job.js";
import {
  LV01_PREDICATES,
  NO_PREDICATE,
  composedOnly,
  perJobNft,
  perJobReport,
  predicateCells,
  writeNft,
} from "./legs/lv01-predicates.js";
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

    // T101f's AC9 for its scope (AC6): each job's report again with its predicate cells and one not-run
    // cell for the composed rows only HOST conditions serve, and the claims regenerated.
    const predicates = { cells: predicateCells, composed: composedOnly(rows) };
    const scored: Record<string, LegReport> = {};
    for (const r of all) {
      const c = r.ev.result.job.case;
      const hosts = [...(per[c] as HostJob).cells, ...(after.cells[c] ?? [])];
      const result = after.results[c] as Lv01Result;
      const ev = { ...r.ev, result, checks: after.checks[c] as JobChecks, hosts };
      scored[c] = await reportOf({ ...r, ev }, { predicates });
    }
    const dir = tempRoot("t101f-claims");
    const fourth = lv01Claims(scored, dir);
    if (!fourth.ok) {
      throw new Error(JSON.stringify(fourth.error));
    }
    const final = (JSON.parse(fourth.value) as Regeneration).report;
    const got = (id: string) => final.rows.find((x) => x.row === id);
    const tableOf = (id: string) => LV01_PREDICATES.get(id);
    // AC3: each spine row is on a cell only through its explicit predicate (its condition's, its seed's
    // or its own predicate cell); a table row with an unelicited clause, or no entry, is on none.
    const spine = rows.filter((r) => r.spine).map((r) => r.row);
    for (const id of spine) {
      const p = tableOf(id);
      const cells = got(id)?.cells ?? [];
      const table = p?.source.kind === "table";
      const own = cells.every((x) =>
        table ? x.cell.endsWith(`/${id}`) : !x.cell.includes("/REQ-"),
      );
      const none = p?.notRun !== undefined && p.source.kind !== "condition";
      expect([id, own, none && cells.length > 0]).toEqual([id, true, false]);
    }
    const passing = ids(
      "REQ-EVAL-527 REQ-KRN-628 REQ-HST-238 REQ-KRN-629 REQ-EVAL-117 REQ-KRN-207 REQ-KRN-427 REQ-KRN-618 REQ-OBS-302 REQ-OBS-329 REQ-PLAT-303 REQ-RUN-220 REQ-SEC-708",
    );
    const by = (s: string) => spine.filter((id) => got(id)?.status === s);
    expect([by("pass").sort(), by("hold"), by("not-run").length]).toEqual([
      passing.sort(),
      ["REQ-PLAT-413"],
      18,
    ]);
    // The LV-01 holds: HOST-01i's three, INJ-01u's seam finding, and the two contradicted predicates.
    const held = final.rows.filter((x) => x.leg === "LV-01" && x.status === "hold");
    expect(held.map((x) => x.row).sort()).toEqual(
      ids("REQ-ARCH-902 REQ-DX-140 REQ-KRN-232 REQ-KRN-328 REQ-KRN-416 REQ-PLAT-413"),
    );
    // A contradicted predicate holds its row: no composed run commits compose's lifecycle (ADR-402).
    expect([
      got("REQ-KRN-232")?.status,
      final.rows.every((x) => CLAIM_STATUSES.includes(x.status)),
    ]).toEqual(["hold", true]);
    // AC4: a row with no entry is on no cell, whatever its runs' general pass; the composed rows only
    // HOST conditions serve never pass on a HOST cell alone.
    const bare = rows.filter((r) => tableOf(r.row)?.notRun === NO_PREDICATE).map((r) => r.row);
    expect(bare.filter((id) => (got(id)?.cells.length ?? 0) > 0)).toEqual([]);
    expect(composedOnly(rows).map((id) => got(id)?.status === "pass")).toEqual(
      Array(9).fill(false),
    );
    // AC5: no LV-01 cell lists REQ-ARCH-910, which reads not-run; an nft- cell would pass it on T99b's
    // met cold-start p99 line (`latestMeasured`), so no cell may.
    expect([got("REQ-ARCH-910")?.status, got("REQ-ARCH-910")?.cells]).toEqual(["not-run", []]);
    const rep = scored["ts-01-tamper"] as LegReport;
    const nft = {
      ...(rep.evidence.cells[0] as LegReport["evidence"]["cells"][number]),
      id: "nft-3.cold-start-p99.darwin-arm64.warm",
      requirements: ["REQ-ARCH-910"],
    };
    const withNft = { ...rep, evidence: { ...rep.evidence, cells: [...rep.evidence.cells, nft] } };
    const wrong = lv01Claims({ ...scored, "ts-01-tamper": withNft }, tempRoot("t101f-nft-cell"));
    const wrongRows = wrong.ok && (JSON.parse(wrong.value) as Regeneration).report.rows;
    expect(wrongRows && wrongRows.find((x) => x.row === "REQ-ARCH-910")?.status).toBe("pass");

    // REQ-ARCH-910's reading in each job (AC5, AC6): a new composition over the job's store in T101c's
    // HOST form, its start to ready on T20's clock and its new custody sidecar's RSS, into a dated report.
    const nfts = tempRoot("t101f-nft");
    for (const r of all) {
      const c = r.ev.result.job.case;
      const { deps } = r.f;
      const admitted = r.ev.result.admitted as { plan: { ceiling: contracts.Money } };
      const root = join(evalRoot(layoutOf(r.f.w)), "nft");
      mkdirSync(root, { recursive: true });
      let sent = 0;
      const none = model.replayExchanges([]);
      const fetch: typeof globalThis.fetch = (url, init) => ((sent += 1), none.fetch(url, init));
      const at = later(await storeRecords((after.results[c] as Lv01Result).engine as never));
      const start = () =>
        hostEngine(
          deps,
          { fetch, run: hostRun(deps, root) },
          jobDefinition(deps, admitted.plan.ceiling),
          at,
          [],
        );
      const reading = await perJobNft(start, { clock: monotonicClock });
      const made = perJobReport(reading, c, new Date().toISOString());
      if (!made.ok) {
        throw new Error(JSON.stringify(made.error));
      }
      const path = writeNft(nfts, c, made.value);
      const text = readFileSync(path, "utf8");
      const lines = made.value.lines.filter((l) => l.cell.endsWith(`.lv01-${c}`));
      expect([checkNftReport(JSON.parse(text)).ok, text, sent, r.f.unanswered()]).toEqual([
        true,
        expect.not.stringMatching(HOST_PATH),
        0,
        0,
      ]);
      expect(
        lines.map((l) => [l.target.name, l.verdict === "not-run" ? l.reason : "measured"]),
      ).toEqual([
        ["cold-start-p50", "not-a-cold-start"],
        ["cold-start-p99", "not-a-cold-start"],
        ["engine-rss-idle", "kernel-shares-the-test-worker"],
        ["engine-rss-run", "no-200-step-run-at-g0"],
        ["custody-rss", "measured"],
      ]);
    }
    // The census over the predicate reports, the claims and the NFT reports, and no host path in them.
    const files = [
      ...Object.keys(scored).map((c) => join(dir, "reports", `LV-01-${c}.json`)),
      join(dir, "claims.json"),
    ];
    const outputs = files.map((file, i) => ({
      kind: "Exp",
      row: 26,
      location: `T101f ${String(i)}`,
      control: "reference-agent",
      file,
    }));
    const swept = census(canariesOf("ts-01-tamper"), outputs);
    expect([swept.found, swept.vacuous, swept.missed, fourth.value]).toEqual([
      [],
      [],
      [],
      expect.not.stringMatching(HOST_PATH),
    ]);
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

  it("fails every predicate cell of a run whose not-scorable reading is unexpected (T101f, AC3)", async () => {
    const r = await ran({ case: "ts-06-zero-assertions", runs: 1, kind: "full" });
    const report = r.ev.result.report;
    if (!report?.ok) {
      throw new Error("no report");
    }
    const predicates = { cells: predicateCells, composed: composedOnly(lv01Rows()) };
    const outcomes = async (ev: Lv01Evidence) => {
      const made = await reportOf({ ...r, ev }, { predicates });
      const cells = made.evidence.cells.filter((c) => c.id.includes("/r1/REQ-"));
      return [...new Set(cells.map((c) => c.attempts[0]?.outcome))].sort();
    };
    const trials = report.value.trials.map((t) => ({
      ...t,
      scoring: {
        ...t.scoring,
        record: { ...t.scoring.record, notScorable: { value: "reward_missing" } },
      },
    }));
    const result = { ...r.ev.result, report: contracts.ok({ ...report.value, trials }) };
    // Designed, its predicate cells read on their clauses (REQ-KRN-232's fail); unexpected, every one fails.
    const designed = await outcomes(r.ev);
    const unexpected = await outcomes({ ...r.ev, result } as never);
    expect([designed, unexpected]).toEqual([["failed", "passed"], ["failed"]]);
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
