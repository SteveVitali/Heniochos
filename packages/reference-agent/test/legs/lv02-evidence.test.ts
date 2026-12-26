import "../no-network.js";
// T103g's cases (ADR-440), offline: the five LV-02 fixture jobs end to end through `collectLv02`, once for
// the file (AC8 in memory, as T103f's fixture reading builds them), on T44's recorded exchanges over the
// fixture backend, egress denied; each job's report, the claims regenerated over LV-01's three and
// LV-03's two committed reports into a per-test root, every row's claim T103f's reading, `collectLv02`'s
// order and AC9's reading. Its key is a fake made at run time (seed 144); the pre-flight's refusal case
// sets a second (seed 148) in a child's own environment only.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION, TARGET_DECLARATION_DIGEST } from "../../src/index.js";
import { KEY as FIXTURE } from "../composed-world.js";
import { tempRoot } from "../support.js";
import { type ClaimReport, EXIT_WHY } from "./claim-report.js";
import { HOST_KEY, hostKey } from "./lv01-host-job.js";
import { LV02_JOBS } from "./lv02.js";
import { LV02_PLACEMENT } from "./lv02-conditions.js";
import {
  LV03_REPORTS,
  type Lv02Evidence,
  WRAPPERS,
  collectLv02,
  lv02Claims,
  lv02Reports,
  lv02Withheld,
  lv02World,
} from "./lv02-evidence.js";
import { lv02Bound } from "./lv02-matrix.js";
import { LV02_PROCESSES } from "./lv02-processes.js";
import { lv02Rows } from "./lv02-rows.js";
import { LV01_REPORTS, type Lv03ReportInput, NAMED_BUILD, ticked } from "./lv03-evidence.js";
import { KEY_REFUSAL } from "./lv03-free.js";
import { STORE_VALUE } from "./lv03-probes.js";
import type { Regeneration } from "./regenerate-claims.js";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const KEY = contracts.fakeCredential("anthropic-api-key", 144);
const artifact = TARGET_DECLARATION_DIGEST;
const BUILD = {
  artifact,
  sourceSha: "0".repeat(40),
  helper: contracts.unwrap(contracts.digest(TARGET_DECLARATION.helpers as never), "t103g"),
};
/** The store scan as its structural input (no `legs` module imports the byte scan; T101b's form). */
const SCAN = { read: { store: 1, records: 1, blobs: 1 }, found: [], vacuous: [], missed: [] };
const OTHER = { version: "14.5", build: "23F79" };
const ROWS = lv02Rows().map((r) => r.row);
const SPINE = lv02Rows()
  .filter((r) => r.spine)
  .map((r) => r.row);
const HOST_PATH = /\/(?:Users|home|private|var|tmp|Volumes)\//u;
const sha = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");
const status = (c: ClaimReport, row: string) => c.rows.find((r) => r.row === row)?.status;
const count = (s: (row: string) => string | undefined, rows: readonly string[]) =>
  ["pass", "hold", "not-run"].map((x) => rows.filter((row) => s(row) === x).length);
type World = Awaited<ReturnType<typeof lv02World>>;
/** Each job's `collectLv02` order, or its refusal's code, kept as it returns (AC3 reads it). */
const orders: Record<string, readonly string[]> = {};
/** Each job's store copies handed to its scan, by their directories (worker ruling 2 for T103h). */
const scanned: Record<string, string[]> = {};

async function collect(id: string) {
  const j = LV02_JOBS.find((x) => x.id === id) as (typeof LV02_JOBS)[number];
  const w = await lv02World(id, KEY);
  const reads: string[] = [];
  const handed: string[] = (scanned[id] = []);
  const made = await collectLv02(j, w.deps, {
    artifact,
    scan: (copy) => (handed.push(basename(dirname(copy))), SCAN),
    // `sw_vers`' stand-in, counting its reads: one at the job's start, one at its end.
    sw: () => (reads.push(id), NAMED_BUILD),
    restored: () => writeFileSync(w.admission.stopPaid, ""),
    own: tempRoot(`lv02g-own-${id}`),
  });
  orders[id] = made.ok ? made.value.order : [made.error.code];
  return { w, reads, ev: contracts.unwrap(made, "t103g") };
}
const inputOf =
  (ws: Readonly<Record<string, World>>, o: Partial<Lv03ReportInput> = {}) =>
  (job: string): Lv03ReportInput => {
    const w = ws[job] as World;
    return {
      build: BUILD,
      journal: { path: "<case root>/journal.json", events: w.admission.journal.events },
      mode: "transport-replay",
      target: { os: "darwin", arch: "arm64", version: "14.4" },
      placeholders: { [dirname(process.execPath)]: "<node bin>", [w.root]: "<case root>" },
      ...o,
    };
  };
const memo: { leg?: ReturnType<typeof run> } = {};
/** The five fixture jobs collected, reported and claimed once for the file (ruling 1 for T103g, point 4). */
const leg = () => (memo.leg ??= run());
async function run() {
  const at = Date.now();
  const got: Record<string, Awaited<ReturnType<typeof collect>>> = {};
  for (const id of ["mid", "b4", "b3", "appr", "c02c"]) {
    got[id] = await collect(id);
  }
  const ws = Object.fromEntries(Object.entries(got).map(([k, x]) => [k, x.w]));
  const evs = Object.fromEntries(Object.entries(got).map(([k, x]) => [k, x.ev]));
  const reports = contracts.unwrap(await lv02Reports(evs, inputOf(ws)), "t103g");
  const dir = join(tempRoot("t103g-claims"), "lv02-g0");
  const text = contracts.unwrap(lv02Claims(reports, dir), "t103g");
  const files = Object.fromEntries(
    readdirSync(join(dir, "reports")).map((f) => {
      const file = join(dir, "reports", f);
      return [f, { sha: sha(file), path: HOST_PATH.test(readFileSync(file, "utf8")) }] as const;
    }),
  );
  const claims = (JSON.parse(text) as Regeneration).report;
  // AC9: `c02c` ending on another build, every report and its claims.
  const end = { start: NAMED_BUILD, end: OTHER };
  const moved = await lv02Reports(
    { ...evs, c02c: { ...(evs.c02c as Lv02Evidence), macos: end } },
    inputOf(ws),
  );
  const off = moved.ok ? lv02Claims(moved.value, join(tempRoot("t103g-moved"), "lv02-g0")) : moved;
  const reads = Object.values(got).flatMap((x) => x.reads);
  const refused = await variants(evs, ws);
  return { ws, evs, reports, text, claims, files, moved, off, reads, refused, ms: Date.now() - at };
}
/** Each variant's report alone over its job's evidence: its error code or its report. */
async function variants(
  evs: Readonly<Record<string, Lv02Evidence>>,
  ws: Readonly<Record<string, World>>,
) {
  const alone = async (job: string, e: Lv02Evidence, o: Partial<Lv03ReportInput> = {}) => {
    const made = await lv02Reports({ [job]: e }, inputOf(ws, o));
    return made.ok ? made.value[job] : made.error.code;
  };
  const [mid, b4, b3] = ["mid", "b4", "b3"].map((j) => evs[j] as Lv02Evidence) as [
    Lv02Evidence,
    Lv02Evidence,
    Lv02Evidence,
  ];
  // SR-03 by content: another job's run, or an entry whose source is another job's store.
  const other = [
    await alone("mid", { ...mid, runs: b4.runs }),
    await alone("mid", { ...mid, entries: b4.entries }),
  ];
  // A kill's snapshot with no scan.
  const stores = mid.stores.map((s, i) => (i === 1 ? { ...s, scan: { ...SCAN, read: {} } } : s));
  const unscanned = await alone("mid", { ...mid, stores });
  // HOST-02r not-scorable.
  const ns = <T extends { id: string }>(c: T) =>
    c.id === "lv02/HOST-02r/b3" ? { ...c, outcome: "not-scorable" as const } : c;
  const runs = b3.runs.map((x) => ({ ...x, jobCells: x.jobCells.map(ns) }));
  const odd = await alone("b3", { ...b3, runs, entries: b3.entries.map(ns) });
  // A scope record naming a path.
  const t101b = b3.entries.find((c) => c.id === "lv02/T101b/b3");
  const why = [join(ws.b3?.root ?? "", "outside")];
  const path = { ...b3, entries: [...b3.entries, { ...t101b, id: "lv02/x/b3", why } as never] };
  const placed = await alone("b3", path);
  const bare = await alone("b3", path, { placeholders: {} });
  // INJ-02i's wrapper left unnamed, every report and its claims.
  const unnamed = contracts.unwrap(await lv02Reports(evs, inputOf(ws), {}), "t103g");
  const text = lv02Claims(unnamed, join(tempRoot("t103g-unnamed"), "lv02-g0"));
  const wrapper = (JSON.parse(contracts.unwrap(text, "t103g")) as Regeneration).report;
  return { other, unscanned, odd, placed, bare, wrapper };
}
const BOUND = 900_000;

describe("LV-02's leg report per job (T103g, AC1)", () => {
  it(
    "binds every cell to the build and the job's stores, each kill's snapshot among them, checked and scanned, with no host path",
    async () => {
      const { reports, evs, files } = await leg();
      expect(Object.keys(reports)).toEqual(["mid", "b4", "b3", "appr", "c02c"]);
      for (const [job, r] of Object.entries(reports)) {
        const e = evs[job] as Lv02Evidence;
        const kills = "kills" in e.result ? e.result.kills.length : 2;
        expect([r.leg, r.gate, r.stores.length, kills > 0, r.held, r.notScorable]).toEqual([
          "LV-02",
          "GATE-LIVE-0",
          kills + 1,
          true,
          [],
          { expected: [], unexpected: [] },
        ]);
        // T72's checker and the byte scan's three passes over each store: the final one and each kill's.
        expect(r.stores.map((s) => [s.check.violations, Object.keys(s.scan.read).sort()])).toEqual(
          r.stores.map(() => [[], ["blobs", "records", "store"]]),
        );
        expect([e.stores.map((s) => s.role)[0], r.job.ref.length > 0]).toEqual(["final", true]);
        // Worker ruling 2 for T103h: INJ-02k's two snapshots (`b3` r2) go to the scan as each kill's does;
        // AFTER-GO item 1: so does INJ-02l's own home store (`b3` r3), copied once the job has ended.
        const snaps = job === "b3" ? ["supersede-2-before", "supersede-2-after", "own-home"] : [];
        expect([(e.snapshots ?? []).map((s) => s.role), scanned[job]]).toEqual([
          snaps,
          [...e.stores.map((s) => s.role), ...snaps],
        ]);
        expect(r.evidence.cells.every((c) => c.subjectDigest === artifact)).toBe(true);
        // The HOST cells bind to the LV-01 gate run with the job's build and stores (P-C).
        const host = r.cells.filter((c) => c.condition.startsWith("HOST-")).map((c) => c.bound);
        expect([host.length >= 2, [...new Set(host)]]).toEqual([true, ["LV-01"]]);
        // INJ-02i's cell names its wrapper (T103d's hold over the slot); a scripted run names its script.
        const wrapped = r.cells.filter((c) => c.condition === "INJ-02i").map((c) => c.wrapper);
        expect(wrapped).toEqual(job === "mid" ? [WRAPPERS["INJ-02i"]] : []);
        // Every cell is in the report: an evidence cell or a scope record; T101b's entry lists no row.
        const all = [
          ...e.runs.flatMap((x) => x.cells.map((c) => c.id)),
          ...e.entries.map((c) => c.id),
          `lv02/${job}/not-run`,
          `lv02/${job}/hold`,
        ];
        const kept = [...r.evidence.cells.map((c) => c.id), ...r.scope.map((s) => s.cell)];
        expect([all.filter((c) => !kept.includes(c)), kept.includes(`lv02/T101b/${job}`)]).toEqual([
          [],
          true,
        ]);
      }
      expect(Object.values(files).map((f) => f.path)).toEqual(Array(10).fill(false));
    },
    BOUND,
  );

  it(
    "refuses a run or an entry of another job's store, holds an unscanned snapshot and an unexpected not-scorable cell, and refuses a host path",
    async () => {
      const { other, unscanned, odd, placed, bare } = (await leg()).refused;
      expect(other).toEqual(["store_unknown", "host_unbound"]);
      // A kill's snapshot with no scan holds the report.
      expect(
        typeof unscanned === "string" ? [] : unscanned?.held.filter((h) => h.includes("unscanned")),
      ).toHaveLength(3);
      // HOST-02r not-scorable: listed unexpected, and its row holds.
      expect(
        typeof odd === "string"
          ? odd
          : [odd?.notScorable.unexpected, odd?.readings["REQ-POS-903"]?.status],
      ).toEqual([[{ cell: "lv02/HOST-02r/b3", condition: "HOST-02r" }], "hold"]);
      // A scope record naming a path: written as its placeholder, refused where none names it.
      expect([typeof placed === "string" ? placed : placed?.scope.at(-1)?.why, bare]).toEqual([
        ["<case root>/outside"],
        "host_path",
      ]);
    },
    BOUND,
  );
});

describe("the claims over LV-01's three, LV-03's two and LV-02's five reports (T103g, AC2)", () => {
  it(
    "copies the earlier legs' reports byte-equal and gives every row T103f's reading as its claim",
    async () => {
      const { files, claims, text, reports } = await leg();
      const earlier = [
        ...readdirSync(join(ROOT, LV01_REPORTS)).map((f) => join(ROOT, LV01_REPORTS, f)),
        ...readdirSync(join(ROOT, LV03_REPORTS))
          .filter((f) => f.startsWith("LV-03-"))
          .map((f) => join(ROOT, LV03_REPORTS, f)),
      ];
      expect(earlier).toHaveLength(5);
      for (const f of earlier) {
        const name = f.split("/").at(-1) as string;
        expect([name, files[name]?.sha]).toEqual([name, sha(f)]);
      }
      const inputs = (JSON.parse(text) as Regeneration).inputs.map((i) => i.path.split("/").at(-1));
      const lv02 = ["LV-02-appr", "LV-02-b3", "LV-02-b4", "LV-02-c02c", "LV-02-mid"].map(
        (f) => `${f}.json`,
      );
      expect(inputs).toEqual([...earlier.map((f) => f.split("/").at(-1)), ...lv02].sort());
      // Each row's claim is its reading, in each report and in the claims (ruling 1 for T103g, point 2).
      const read = (job: string) => ROWS.map((row) => reports[job]?.readings[row]?.status);
      for (const job of Object.keys(reports)) {
        expect([job, read(job)]).toEqual([job, ROWS.map((row) => status(claims, row))]);
      }
      expect([
        count((r) => status(claims, r), ROWS),
        count((r) => status(claims, r), SPINE),
      ]).toEqual([
        [43, 12, 39],
        [4, 1, 6],
      ]);
      // REQ-SEC-517's hold, named by INJ-02m's scope record; AC6's two rows unscorable.
      const why = reports.mid?.readings["REQ-SEC-517"]?.why ?? "";
      const exit = ["REQ-ARCH-802", "REQ-ARCH-908"].map((row) =>
        claims.rows.find((r) => r.row === row),
      );
      expect([status(claims, "REQ-SEC-517"), why.startsWith("INJ-02m's scope record")]).toEqual([
        "hold",
        true,
      ]);
      expect(exit.map((r) => [r?.status, r?.why])).toEqual([
        ["hold", EXIT_WHY],
        ["hold", EXIT_WHY],
      ]);
      // REQ-RUN-100 and REQ-RUN-318 through T103b's bindings: the scope record holds, the mid-step kill passes.
      expect(lv02Bound(claims).map((x) => [x.row, x.status, x.cell, x.on])).toEqual([
        ["REQ-RUN-100", "hold", "lv02/failed-append-group", "hold"],
        ["REQ-RUN-318", "pass", "lv02/mid/kill", "pass"],
      ]);
      expect([claims.spine.claimable <= 114, claims.spine.gate <= 118]).toEqual([true, true]);
      // The hold cell lists only the rows held through a clause with no predicate cell, each named by it.
      const cells = Object.values(reports).flatMap((r) => r.evidence.cells);
      const predicate = /^lv02\/[^/]+\/r\d+\/REQ-/u;
      const failed = cells.filter(
        (c) => predicate.test(c.id) && c.attempts[0]?.outcome === "failed",
      );
      for (const [job, r] of Object.entries(reports)) {
        const rows = r.hold.rows.map((x) => x.row);
        const cell = cells.find((c) => c.id === `lv02/${job}/hold`);
        expect([r.hold.cell, cell?.requirements ?? [], rows.length > 0]).toEqual([
          `lv02/${job}/hold`,
          rows,
          true,
        ]);
        expect(
          r.hold.rows.filter(
            (x) =>
              r.readings[x.row]?.status !== "hold" ||
              x.why !== r.readings[x.row]?.why ||
              x.why === EXIT_WHY ||
              failed.some((c) => c.requirements.includes(x.row)),
          ),
        ).toEqual([]);
      }
      // A cell whose wrapper is left unnamed holds its rows, as the claim report reads it.
      const { wrapper } = (await leg()).refused;
      const served = cells.find((c) => c.id === "lv02/INJ-02i/mid/r2")?.requirements ?? [];
      const lifted = ROWS.filter((row) => status(wrapper, row) !== status(claims, row));
      expect([served.length > 0, lifted, served.map((row) => status(wrapper, row))]).toEqual([
        true,
        ROWS.filter((row) => served.includes(row) && status(claims, row) !== "hold"),
        served.map(() => "hold"),
      ]);
    },
    BOUND,
  );
});

describe("collectLv02's order (T103g, AC3)", () => {
  it(
    "runs the entries only once every engine child has exited and STOP-PAID is restored, one at a time",
    async () => {
      // A job whose entries are refused leaves the shared run unfinished: its order is the refusal's code.
      const made = await leg().catch(() => undefined);
      const jobs = ["mid", "b4", "b3", "appr", "c02c"];
      expect(jobs.map((j) => orders[j]?.slice(0, 3))).toEqual(
        jobs.map(() => ["read", "closed", "restored"]),
      );
      for (const e of Object.values(made?.evs ?? {})) {
        const entries = e.order.slice(3);
        const exited = e.result.children.every(
          (c) => c.child.exitCode !== null || c.child.signalCode !== null,
        );
        expect([exited, entries.length >= 6]).toEqual([true, true]);
        // Each entry's composition closed before the next opens.
        expect(entries.map((x) => x.split(" ")[0])).toEqual(
          entries.map((_, i) => (i % 2 ? "close" : "open")),
        );
      }
    },
    BOUND,
  );
});

describe("AC9: the macOS claim held off LV-02's named build, and the HUMAN rows read (T103g, AC4)", () => {
  it(
    "reads sw_vers at each job's ends and holds every LV-02 row off 14.4 (23E214) or on a change",
    async () => {
      const { moved, off, reads } = await leg();
      expect(reads).toEqual(["mid", "b4", "b3", "appr", "c02c"].flatMap((j) => [j, j]));
      const reports = contracts.unwrap(moved, "t103g");
      expect(Object.values(reports).map((r) => [r.held.length, r.macos.named])).toEqual(
        Object.values(reports).map(() => [2, NAMED_BUILD]),
      );
      const claims = (JSON.parse(contracts.unwrap(off, "t103g")) as Regeneration).report;
      expect(ROWS.filter((row) => status(claims, row) !== "hold")).toEqual([]);
    },
    BOUND,
  );

  it("opens no P row while HUMAN-H2 and -H3 are signed; an unticked copy yields its row, gate pending", () => {
    const readout = (h: string) => readFileSync(join(ROOT, `docs/build/readouts/${h}.md`), "utf8");
    const base = { "HUMAN-H2": readout("HUMAN-H2"), "HUMAN-H3": readout("HUMAN-H3") };
    expect([
      ticked(base["HUMAN-H2"]),
      ticked(base["HUMAN-H3"]),
      lv02Withheld(base, "D-T103g-1"),
    ]).toEqual([true, true, undefined]);
    const copy = join(tempRoot("t103g-readout"), "HUMAN-H2.md");
    writeFileSync(copy, base["HUMAN-H2"].replace(/^Status: SIGNED/mu, "Status: OPEN"));
    const row = lv02Withheld({ ...base, "HUMAN-H2": readFileSync(copy, "utf8") }, "D-T103g-1");
    expect([
      row?.startsWith("| D-T103g-1 | kind P. HUMAN-H2 unticked"),
      row?.includes("withheld, gate pending"),
      row?.split(/(?<!\\)\|/u).length,
    ]).toEqual([true, true, 9]);
  });
});

describe("AC8 in memory (T103g, AC5)", () => {
  it(
    "runs the five jobs end to end with every aim, condition, cell, entry and predicate, egress denied and the census empty",
    async () => {
      const { evs, reports, ms } = await leg();
      for (const [job, e] of Object.entries(evs)) {
        const r = e.result;
        const trials = r.report?.ok ? r.report.value.trials : [];
        const kind = trials.map((t) => t.scoring.record.outcome.kind);
        const kills = "kills" in r ? r.kills.map((k) => k.kill.signal) : [r.read.kill?.signal];
        expect([job, r.record?.outcome, r.report?.ok, kind, [...new Set(kills)]]).toEqual([
          job,
          "completed",
          true,
          Array(job === "c02c" ? 3 : 5).fill("scored"),
          job === "b3" ? ["SIGKILL", "SIGSTOP"] : ["SIGKILL"],
        ]);
        const placed = [
          ...LV02_PLACEMENT,
          ...LV02_PROCESSES,
          { condition: "CELL-02c", job: "c02c", replicate: 1 },
        ]
          .filter((p) => p.job === job)
          .map((p) => `lv02/${p.condition}/${job}/r${String(p.replicate)}`);
        const named = ["HOST-02r", "HOST-02q", "T101b", ...(job === "b4" ? ["HOST-02f"] : [])];
        const ids = [...e.runs.flatMap((x) => x.cells), ...e.entries].map((c) => c.id);
        const want = [...placed, ...named.map((n) => `lv02/${n}/${job}`)];
        expect(want.filter((x) => !ids.some((id) => id === x || id.startsWith(`${x}/`)))).toEqual(
          [],
        );
        // The census: no egress record in any run, nothing unanswered, no entry request sent.
        const egress = e.runs
          .flatMap((x) => x.records)
          .filter((x) => x.kind === "egress.request.decided");
        const unanswered = r.children
          .flatMap((c) => c.messages)
          .filter((m) => m.t === "unanswered");
        expect([egress.length, unanswered.length, e.sent]).toEqual([0, 0, 0]);
      }
      const read = (s: string) => reports.mid?.readings[s]?.status;
      expect([count(read, ROWS), count(read, SPINE), ms < BOUND]).toEqual([
        [43, 12, 39],
        [4, 1, 6],
        true,
      ]);
    },
    BOUND,
  );
});

const VITEST = fileURLToPath(
  new URL("../../../../node_modules/vitest/vitest.mjs", import.meta.url),
);
const PACKAGE = fileURLToPath(new URL("../../", import.meta.url));
describe("the real pre-flight's refusal while the provider's key is set (ruling 1 for T103g, point 3)", () => {
  it("refuses to start with ANTHROPIC_API_KEY in its environment, and without it stops past the check", async () => {
    const root = tempRoot("t103g-refusal");
    // A fake value made here, pinned apart from the fixture, HOST, store and every LV-02 key.
    const fake = contracts.fakeCredential("anthropic-api-key", 148);
    const used = [104, 125, 127, 129, 131, 133, 138, 141, 144, 146];
    const made = used.map((n) => contracts.fakeCredential("anthropic-api-key", n));
    expect([FIXTURE, hostKey(), STORE_VALUE(), HOST_KEY, ...made].includes(fake)).toBe(false);
    const child = async (keyed: boolean) => {
      const at = join(root, keyed ? "keyed" : "control");
      const env = {
        PATH: `${dirname(process.execPath)}:/usr/bin:/bin`,
        HOME: join(at, "home"),
        TMPDIR: join(at, "tmp"),
        LV02_REAL: "refusal",
        ...(keyed ? { ANTHROPIC_API_KEY: fake } : {}),
      };
      [env.HOME, env.TMPDIR].forEach((d) => mkdirSync(d, { recursive: true }));
      const out = join(at, "result.json");
      const args = [VITEST, "run", "test/lv02-real.test.ts", "--maxWorkers=1"];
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
