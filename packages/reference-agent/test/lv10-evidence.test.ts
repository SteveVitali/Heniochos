import "./legs/loopback.js";
// T105h's cases (ADR-466), offline: LV-10's seven fixture jobs end to end through `collectLv10`, once for the
// file (AC8 in memory), each with its placed conditions and entries; each job's report over every store it
// names, checked and byte-scanned; the claims regenerated over LV-01's three, LV-03's two, LV-02's five and
// LV-05's four committed reports into a per-test root, every row's claim T105g's reading. It sits outside
// `test/legs/`, since it runs the byte scan. `cost`'s refused requests cross to the run's own broker over
// loopback, so it takes the loopback-only guard. No case moves the host's `Date`, so `wall` r2 waits out
// its `edit`'s own 30 s. Prints counts, codes and row ids only.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION, TARGET_DECLARATION_DIGEST } from "../src/index.js";
import { KEY, NAME } from "./composed-world.js";
import { copyScan } from "./copy-scan.js";
import { canariesOf } from "./job-support.js";
import type { ClaimReport } from "./legs/claim-report.js";
import { CATALOGUE } from "./legs/driver.js";
import type { ByteScan } from "./legs/evidence.js";
import { HAIKU_TARIFF } from "./legs/haiku.js";
import { TARIFF } from "./legs/lv01-fixture-support.js";
import { holdKey } from "./legs/lv02-kill.js";
import type { Lv02Result } from "./legs/lv02.js";
import { NAMED_BUILD, decisionsOf, ticked } from "./legs/lv03-evidence.js";
import { census } from "./legs/lv03-world.js";
import { LV10_JOBS, type Lv10Job, type Lv10Key } from "./legs/lv10.js";
import { binKey, seamStep, trialConditions } from "./legs/lv10-bin.js";
import { LV10_PLACEMENT, cancelHooks, conditionsOn } from "./legs/lv10-cancel.js";
import { type Lv10Collect, type Lv10Evidence, collectLv10 } from "./legs/lv10-collect.js";
import { fixtureKey, invalidKey } from "./legs/lv10-errors.js";
import {
  LV10_EARLIER,
  type Lv10Report,
  type Lv10ReportInput,
  lv10Claims,
  lv10Reports,
  lv10Withheld,
  withEntries,
} from "./legs/lv10-evidence.js";
import {
  type Ended,
  type Handle,
  lv10Fixture,
  lv10Journal,
  outlasting,
  timingOut,
} from "./legs/lv10-fixture.js";
import { DIRECTORY, guardHooks, riderHooks } from "./legs/lv10-guards.js";
import { lv10Bound } from "./legs/lv10-predicates.js";
import { LV10_NOT_AT_G0 } from "./legs/lv10-records.js";
import { noticedRequests, toBroker, unstopped, withRiders } from "./legs/lv10-riders.js";
import { lv10Rows } from "./legs/lv10-rows.js";
import type { Regeneration } from "./legs/regenerate-claims.js";
import { tempRoot } from "./support.js";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const artifact = TARGET_DECLARATION_DIGEST;
const BUILD = {
  artifact,
  sourceSha: "0".repeat(40),
  helper: contracts.unwrap(contracts.digest(TARGET_DECLARATION.helpers as never), "t105h"),
};
const BOUND = 900_000;
const HOST_PATH = /\/(?:Users|home|private|var|tmp|Volumes)\//u;
const OTHER = { version: "14.5", build: "23F79" };
const G0 = "GATE-LIVE-0";
const JOBS = LV10_JOBS.map((j) => j.id);
const jobOf = (id: Lv10Key) => LV10_JOBS.find((j) => j.id === id) as Lv10Job;
const noop = () => undefined;
const sha = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");

type Fixture = Awaited<ReturnType<typeof lv10Fixture>>;
type Notices = NonNullable<Lv10ReportInput["notices"]>;
interface Got {
  readonly ev: Lv10Evidence;
  readonly roots: readonly string[];
  readonly events: Lv10ReportInput["journal"]["events"];
  readonly unanswered: number;
  readonly notices: Notices;
}
const FORM = { artifact, sw: () => NAMED_BUILD };
/** One in-process job collected at fixture, its deps and hooks its own part's, its entries' store kept. */
async function collected(
  j: Lv10Job,
  more: (f: Fixture) => Partial<Lv10Collect> & { readonly deps?: object } = () => ({}),
): Promise<Got> {
  const f = await lv10Fixture(j);
  const notices = new Map<number, Awaited<ReturnType<typeof noticedRequests>>>();
  const { deps, ...o } = more(f);
  const made = await collectLv10(
    j,
    { ...f.deps, ...deps },
    {
      ...FORM,
      restored: () => writeFileSync(f.deps.admission.stopPaid, ""),
      whileOpen: async (engine, { replicate, records }) => {
        if (j.id === "step" && replicate === 1) {
          // Its two requests are the job's first two.
          notices.set(replicate, await noticedRequests(engine, records, f.bodies.slice(0, 2)));
        }
      },
      ...o,
    },
  );
  return {
    ev: await withEntries(contracts.unwrap(made, "t105h")),
    roots: [f.w.root, dirname(f.deps.admission.stopPaid)],
    events: f.deps.admission.journal.events,
    unanswered: f.unanswered(),
    notices,
  };
}
/** `cost`: r3's and r5's refused requests cross to their broker, and INJ-10j's run is at Haiku 5.5's rates. */
function cost(f: Fixture) {
  const conditions = conditionsOn("cost");
  let held: Handle = {};
  const { transport } = toBroker({
    get held() {
      return held;
    },
    ...{ replicates: [3, 5], tariff: TARIFF, answer: f.deps.transport },
  });
  const tariff = {
    ...TARIFF,
    // Read as each run is charged, since a collected job is given one tariff (T105c's form is a getter over it).
    get rates() {
      const isJ = conditions.get(held.h?.runs.size ?? 0) === "INJ-10j";
      return isJ ? HAIKU_TARIFF.rates : TARIFF.rates;
    },
  };
  const hooks = (h: Handle) => {
    held = h;
    return withRiders(conditions, riderHooks(f.deps, conditions));
  };
  return { deps: { transport, tariff }, hooks };
}
async function childCollected(): Promise<Got> {
  const root = tempRoot("t105h-c10b");
  mkdirSync(join(root, "tmp"), { recursive: true });
  const allowed = { PATH: "/usr/bin:/bin", HOME: join(root, "home"), TMPDIR: join(root, "tmp") };
  const admission = await lv10Journal(tempRoot("t105h-journal"));
  const key = holdKey({ [NAME]: KEY }, NAME);
  const deps = { root, key, allowed, admission, dir: join(root, "logs"), now: () => 0, ms: 60_000 };
  const restored = () => writeFileSync(admission.stopPaid, "");
  const made = await collectLv10(jobOf("c10b"), deps, { ...FORM, restored });
  const ev = contracts.unwrap(made, "t105h");
  const said = (ev.result as Lv02Result).children.flatMap((c) => c.messages);
  const unanswered = said.filter((m) => m.t === "unanswered").length;
  const { events } = admission.journal;
  return { ev, roots: [root], events, unanswered, notices: new Map() };
}
/** The seven jobs, by id, one at a time, as the leg runs them. */
async function jobs(): Promise<Readonly<Record<Lv10Key, Got>>> {
  const ends: Ended[] = [];
  const failing = timingOut(DIRECTORY, noop);
  const placed = conditionsOn("wall");
  return {
    step: await collected(jobOf("step"), (f) => ({
      hooks: () => withRiders(conditionsOn("step"), riderHooks(f.deps, conditionsOn("step"))),
    })),
    guards: await collected(jobOf("guards"), () => ({
      hooks: () =>
        guardHooks(conditionsOn("guards"), {
          "differing-errors": failing,
          "no-progress": failing,
        }),
    })),
    token: await collected(jobOf("token")),
    cost: await collected(jobOf("cost"), cost),
    wall: await collected(jobOf("wall"), () => ({
      hooks: () => ({
        injection: (_case, replicate) =>
          placed.get(replicate) === "INJ-10q" ? unstopped({ hold: noop, pass: noop }) : undefined,
      }),
    })),
    c10b: await childCollected(),
    cancel: await collected(jobOf("cancel"), () => ({
      step: (condition) => seamStep(condition),
      hooks: cancelHooks(trialConditions(), { sandbox: { "mid-tool": outlasting(ends) } }),
    })),
  };
}

const KEYS = [KEY, fixtureKey(), invalidKey(), binKey()];
/** Each store's scan, by its copy: run once, whatever reports read it. */
const scans = new Map<string, Promise<ByteScan>>();
const scanned = (copy: string, c: string) => {
  const scan = scans.get(copy) ?? copyScan(copy, [...KEYS, ...canariesOf(c)]);
  scans.set(copy, scan);
  return scan;
};
type Evidence = Readonly<Record<string, Lv10Evidence>>;
type Inputs = Readonly<Record<string, Got>>;
const inputOf =
  (got: Inputs, o: Partial<Lv10ReportInput> = {}) =>
  (job: string): Lv10ReportInput => {
    const g = got[job] as Got;
    const [root = ""] = g.roots;
    return {
      build: BUILD,
      journal: { path: "<case root>/journal.json", events: g.events },
      mode: "transport-replay",
      target: { os: "darwin", arch: "arm64", version: "14.4" },
      placeholders: {
        [dirname(process.execPath)]: "<node bin>",
        [root]: "<case root>",
        [tmpdir()]: "<tmp>",
      },
      scan: ({ copy }) => scanned(copy, g.ev.job.case),
      notices: g.notices,
      ...o,
    };
  };
/** `reports`' claims regenerated in a root of their own, and each file's hash and any host path in it. */
function claimed(reports: Readonly<Record<string, Lv10Report>>, label: string) {
  const dir = join(tempRoot(`t105h-${label}`), "lv10-g0");
  const text = contracts.unwrap(lv10Claims(reports, dir), "t105h");
  const files = readdirSync(join(dir, "reports")).map((f) => {
    const file = join(dir, "reports", f);
    return { f, sha: sha(file), path: HOST_PATH.test(readFileSync(file, "utf8")) };
  });
  const { report: claims, inputs } = JSON.parse(text) as Regeneration;
  return { files, claims, inputs: inputs.map((x) => basename(x.path)) };
}
/** AC3's two: `token`'s build changed within the job, and `step` off the named build at both ends. */
const BUILDS: Readonly<Record<string, readonly [Lv10Key, Lv10Evidence["macos"]]>> = {
  moved: ["token", { start: NAMED_BUILD, end: OTHER }],
  off: ["step", { start: OTHER, end: OTHER }],
};
/** Every report and claim with `BUILDS`' `label` in place: each report's held lines and the claims. */
async function heldOn(evs: Evidence, got: Inputs, label: string) {
  const [job, macos] = BUILDS[label] as (typeof BUILDS)[string];
  const given = { ...evs, [job]: { ...(evs[job] as Lv10Evidence), macos } };
  const r = contracts.unwrap(await lv10Reports(given, inputOf(got)), "t105h");
  return { held: Object.values(r).map((x) => x.held.length), claims: claimed(r, label).claims };
}
/** Each changed job reported alone: its refusal, or what its report lacks and holds. */
async function variants(evs: Evidence, got: Inputs) {
  const alone = async (
    id: Lv10Key,
    change: (e: Lv10Evidence) => Partial<Lv10Evidence> = () => ({}),
    o: Partial<Lv10ReportInput> = {},
  ) => {
    const e = evs[id] as Lv10Evidence;
    const r = await lv10Reports({ [id]: { ...e, ...change(e) } }, inputOf(got, o));
    return r.ok ? r.value[id] : [r.error.code, ...(r.error.path ?? [])];
  };
  const { step, token } = evs as Readonly<Record<Lv10Key, Lv10Evidence>>;
  const host = (more: object) => ({
    cells: step.cells.map((c) => (c.gateRun ? { ...c, gateRun: { ...c.gateRun, ...more } } : c)),
  });
  // Kill 1's copy and kill 2's, each under the other's name.
  const other: Readonly<Record<string, string>> = { "kill-1": "kill-2", "kill-2": "kill-1" };
  const swapped = (e: Lv10Evidence) => ({
    stores: e.stores.map((x) => ({ ...x, role: other[x.role] ?? x.role })),
  });
  const refusal = contracts.refusal("not_admitted", "a job with no admission", ["job"]);
  // A fixed path: a turbo run passes no TMPDIR, and the bare `/tmp` it leaves names nothing under a root.
  const pathed = { ...NAMED_BUILD, version: "/tmp/t105h" };
  const planted = await copyScan(token.stores[1]?.copy ?? "", ["principal-1"]);
  return {
    planted,
    hit: await alone("token", undefined, { scan: () => planted }),
    live: await alone("wall", undefined, { mode: "real-provider" }),
    refused: [
      await alone("step", () => ({ runs: token.runs })),
      await alone("step", () => ({ stores: token.stores })),
      await alone("step", (e) => ({ stores: e.stores.filter((x) => x.role !== "entries") })),
      await alone("c10b", swapped),
      await alone("step", () => host({ stores: [token.stores[0]?.digest] })),
      await alone("step", () => host({ artifact: BUILD.helper })),
      await alone("wall", (e) => ({ result: { ...e.result, admitted: refusal } })),
      await alone("wall", (e) => ({ macos: { ...e.macos, end: pathed } }), { placeholders: {} }),
    ],
    lacking: [
      await alone("cost", () => ({ cells: [] })),
      await alone("token", (e) => ({ cells: e.cells.slice(1) })),
      await alone("cancel", (e) => ({ runs: e.runs.slice(1) })),
      await alone("c10b", (e) => ({ stores: e.stores.filter((x) => x.role !== "kill-2") })),
    ],
  };
}
/** Everything the cases read of the stores, taken while their roots stand: a root goes with its test. */
async function run() {
  const at = Date.now();
  const got = await jobs();
  const evs: Evidence = Object.fromEntries(JOBS.map((id) => [id, got[id].ev]));
  const reports = contracts.unwrap(await lv10Reports(evs, inputOf(got)), "t105h");
  const found = JOBS.map((id) => {
    const texts = { report: JSON.stringify(reports[id]), evidence: JSON.stringify(evs[id]) };
    // The job's own roots, and each store's directory where a step or an entry had a world of its own.
    const roots = [...new Set([...got[id].roots, ...got[id].ev.stores.map((s) => dirname(s.db))])];
    return [id, KEYS.flatMap((k) => census(k, roots, texts))];
  });
  return {
    ...{ got, evs, reports, found, ...claimed(reports, "claims") },
    changed: await variants(evs, got),
    ...{ moved: await heldOn(evs, got, "moved"), off: await heldOn(evs, got, "off") },
    ms: Date.now() - at,
  };
}
let made: ReturnType<typeof run> | undefined;
/** The seven jobs collected, reported and claimed once for the file. */
const leg = () => (made ??= run());

const ROWS = lv10Rows();
const SPINE = ROWS.filter((r) => r.spine).map((r) => r.row);
const LATER = ["REQ-KRN-119", "REQ-RUN-309"];
const req = (rows: readonly string[]) => rows.map((r) => `REQ-${r}`).sort();
/** T105g's twelve held rows (ADR-465): seven a seam finding holds, four as read, and the exit row. */
const HOLD = req([
  ...["KRN-104", "KRN-117", "KRN-120", "OBS-308", "OBS-314", "POS-201", "POS-302"],
  ...["KRN-734", "OBS-306", "OBS-325", "RUN-317", "POS-102"],
]);
const PASS = req([
  ...["ARCH-122", "ARCH-212", "DX-319", "DX-320", "KRN-103", "KRN-105", "KRN-114", "KRN-134"],
  ...["KRN-308", "KRN-419", "KRN-420", "KRN-511", "KRN-557", "PLAT-414", "POS-1115", "POS-1300"],
  ...["POS-200", "POS-401", "POS-700", "SCOPE-303", "SCOPE-311"],
]);
const status = (c: ClaimReport, row: string) => c.rows.find((r) => r.row === row)?.status;
/** The rows of `from` that `claims` reads `s`, in order. */
const rowsAt = (claims: ClaimReport, s: string, from = ROWS.map((r) => r.row)) =>
  from.filter((row) => status(claims, row) === s).sort();

/** Each job's stores by name: every one `collectLv10` returned, then the job's own as its entries left it. */
const STORES: Readonly<Record<Lv10Key, readonly string[]>> = {
  step: ["job", "seed-required-instruction", "entries"],
  guards: ["job"],
  token: ["job", "INJ-10e-unknown-model", "INJ-10e-invalid-key", "entries"],
  cost: ["job", "entries"],
  wall: ["job"],
  c10b: ["job", "kill-1", "kill-2", "kill-3"],
  cancel: ["job", "bin-SIGINT", "bin-wait-expired", "bin-reader-closed"],
};

/** Each job's entries, written here apart from the table `collectLv10` and the completeness check both read. */
const ENTERED: Readonly<Partial<Record<Lv10Key, readonly string[]>>> = {
  step: ["HOST-10v", "seed-static-prefix", "seed-required-instruction"].map(
    (e) => `lv10/${e}/step`,
  ),
  token: ["INJ-10e/unknown-model", "INJ-10e/invalid-key", "HOST-10h/token"].map((e) => `lv10/${e}`),
  cost: ["lv10/seed-unpriced/cost", "lv10/HOST-10r/cost"],
};

describe("LV-10's leg report per job (AC1)", () => {
  it(
    "binds every cell to the build and the job's stores, each store named, checked and scanned, each HOST cell to its job's digest, with no host path",
    async () => {
      const { reports, evs, files } = await leg();
      expect(Object.keys(reports)).toEqual(JOBS);
      for (const [job, r] of Object.entries(reports)) {
        const e = evs[job] as Lv10Evidence;
        console.log(
          `AC1 ${job}: ${String(r.evidence.cells.length)} cells, ${String(r.scope.length)} scope records, ${String(r.stores.length)} stores`,
        );
        expect([job, r.leg, r.gate, r.held]).toEqual([job, "LV-10", G0, []]);
        expect(r.roles.map((x) => x.role)).toEqual(STORES[job as Lv10Key]);
        expect(r.roles.map((x) => x.digest)).toEqual(e.stores.map((s) => s.digest));
        // Every store is read by a run or an entry of its job, and none is left unread.
        expect(r.roles.filter((x) => x.reads.length === 0)).toEqual([]);
        for (const s of r.stores) {
          expect([s.check.violations, s.check.records > 0]).toEqual([[], true]);
          expect(Object.keys(s.scan.read).sort()).toEqual(["blobs", "records", "store"]);
          expect([s.scan.found, s.scan.vacuous, s.scan.missed]).toEqual([[], [], []]);
        }
        expect(r.evidence.cells.filter((c) => c.subjectDigest !== artifact)).toEqual([]);
        const own = { leg: "LV-01", gate: G0, artifact, stores: [e.stores[0]?.digest] };
        const hosts = e.cells.flatMap((c) => (c.gateRun ? [c.gateRun] : []));
        expect(hosts).toEqual(hosts.map(() => own));
      }
      // Each cell of a scripted condition names the script by its run's record, and each wrapper's its use.
      const cells = Object.values(reports).flatMap((r) => r.cells);
      const enters = (c: string, by: string) =>
        CATALOGUE.find((e) => e.id === c)?.enters.includes(by as never) === true;
      expect(cells.filter((c) => enters(c.condition, "model-script") && !c.named)).toEqual([]);
      expect(cells.filter((c) => enters(c.condition, "model-wrapper") && !c.wrapper)).toEqual([]);
      const bound = cells.filter((c) => c.condition.startsWith("HOST-")).map((c) => c.bound);
      expect([bound.length, [...new Set(bound)]]).toEqual([3, ["LV-01"]]);
      expect([files.length, files.filter((x) => x.path)]).toEqual([21, []]);
    },
    BOUND,
  );

  it(
    "refuses a cell on another job's store, a kill's copy or an entry's store that is not its run's, a HOST cell of another build or store, a job with no admission and a host path; a scan's find holds its report",
    async () => {
      const { refused, planted, hit } = (await leg()).changed;
      expect(refused).toEqual([
        ["store_unknown", "stores", "job"],
        ["store_unknown", "stores", "job"],
        ["store_unknown", "stores", "entries"],
        ["store_unknown", "stores", "kill-2"],
        ["host_unbound", "cells", "lv10/HOST-10v/step"],
        ["host_unbound", "cells", "lv10/HOST-10v/step"],
        ["job_unfinished", "job"],
        ["host_path", "placeholders"],
      ]);
      // The scan finds what a store does hold, and the report it is given holds on it.
      expect(planted.found.length).toBeGreaterThan(0);
      const { held } = hit as Lv10Report;
      expect(held.filter((h) => h.includes(" canary ")).length).toBeGreaterThan(0);
    },
    BOUND,
  );

  it(
    "labels a live report's stamps as wall times, but for `wall` r2's, read from the `Date` INJ-10q holds",
    async () => {
      const { cells } = ((await leg()).changed.live as Lv10Report).evidence;
      const bases = [1, 2, 3, 4, 5].map((r) => {
        const own = cells.filter((c) => c.id.startsWith(`lv10/wall/r${String(r)}/`));
        return [...new Set(own.map((c) => c.attempts[0]?.clocks.timeBasis))];
      });
      const wall = ["wall-real"];
      expect(bases).toEqual([wall, ["fake"], wall, wall, wall]);
    },
    BOUND,
  );
});

describe("the claims over the fourteen earlier reports and LV-10's seven (AC2)", () => {
  it(
    "copies each earlier report byte-equal and claims every row at T105g's reading: 21 pass, 26 not-run and 12 hold, and 4, 5 and 5 of the spine's 14",
    async () => {
      const { reports, files, claims, inputs } = await leg();
      const earlier = LV10_EARLIER.flatMap(([at, prefix]) =>
        readdirSync(at)
          .filter((f) => f.startsWith(prefix) && f.endsWith(".json"))
          .map((f) => join(at, f)),
      );
      expect(earlier).toHaveLength(14);
      const kept = files.filter((x) => !x.f.startsWith("LV-10-"));
      expect(kept.map((x) => [x.f, x.sha])).toEqual(
        earlier.map((f) => [basename(f), sha(f)]).sort(([a = ""], [b = ""]) => (a < b ? -1 : 1)),
      );
      const own = JOBS.map((job) => `LV-10-${job}.json`);
      expect(inputs).toEqual([...earlier.map((f) => basename(f)), ...own].sort());
      const all = [...ROWS.map((r) => r.row), ...LATER];
      for (const [job, r] of Object.entries(reports)) {
        const read = all.map((row) => [row, r.readings[row]?.status]);
        expect([job, read]).toEqual([job, all.map((row) => [row, status(claims, row)])]);
      }
      // A cell lists a row once: LV-01's bound rows come through their binding, never through T104f's rule.
      const cells = Object.values(reports).flatMap((r) => r.evidence.cells);
      const twice = cells.filter((c) => new Set(c.requirements).size < c.requirements.length);
      expect(twice.map((c) => c.id)).toEqual([]);
      const counts = (from?: readonly string[]) =>
        ["pass", "not-run", "hold"].map((s) => rowsAt(claims, s, from as string[]).length);
      console.log(`AC2: ${JSON.stringify([counts(), counts(SPINE), claims.spine])}`);
      expect([rowsAt(claims, "pass"), rowsAt(claims, "hold")]).toEqual([PASS, HOLD]);
      expect([ROWS.length, counts(), counts(SPINE)]).toEqual([59, [21, 26, 12], [4, 5, 5]]);
      expect(rowsAt(claims, "not-claimed-at-this-gate", LATER)).toEqual(LATER);
      expect([claims.spine.gate, claims.spine.claimable]).toEqual([118, 114]);
      // Each held row but the exit row and the seams' is on a cell the reports carry, with its reason.
      const why = reports.step?.hold.rows.filter((x) => x.why === "") ?? [];
      const onHold = reports.step?.hold.rows.map((x) => x.row).sort();
      expect([onHold, why]).toEqual([HOLD.filter((r) => r !== "REQ-POS-102"), []]);
    },
    BOUND,
  );

  it(
    "claims LV-01's four bound rows on LV-10's own cells, each not-run on LV-01's alone",
    async () => {
      const { claims } = await leg();
      expect(
        lv10Bound(claims).map((b) => [b.row, b.cell, b.status, b.on, b.expected, b.listed]),
      ).toEqual(
        [
          ["REQ-KRN-129", "lv10/step/ceiling"],
          ["REQ-KRN-129", "lv10/token/ceiling"],
          ["REQ-KRN-129", "lv10/cost/ceiling"],
          ["REQ-KRN-133", "lv10/step/INJ-10m"],
          ["REQ-POS-1003", "lv10/seed-unpriced/cost"],
          ["REQ-POS-1003", "lv10/HOST-10r/cost"],
          ["REQ-KRN-306", "lv10/seed-unpriced/cost"],
        ].map((b) => [...b, "pass", "pass", "not-run", []]),
      );
    },
    BOUND,
  );
});

describe("AC9: the claims held off the named build, and the HUMAN rows read (AC3)", () => {
  it(
    "holds every LV-10 row where a job's build is not 14.4 (23E214) at either end, or changes within the job",
    async () => {
      const { moved, off } = await leg();
      for (const [label, { held, claims }] of Object.entries({ moved, off })) {
        expect([label, held]).toEqual([label, JOBS.map(() => 2)]);
        expect(rowsAt(claims, "hold")).toEqual(ROWS.map((x) => x.row).sort());
      }
    },
    BOUND,
  );

  it("opens no P row while HUMAN-H2 and -H3 are signed; an unticked copy of either yields its row, gate pending", () => {
    const readout = (h: string) => readFileSync(join(ROOT, `docs/build/readouts/${h}.md`), "utf8");
    const base = { "HUMAN-H2": readout("HUMAN-H2"), "HUMAN-H3": readout("HUMAN-H3") };
    const signed = Object.values(base).map(ticked);
    expect([signed, lv10Withheld(base, "D-T105h-1")]).toEqual([[true, true], undefined]);
    for (const h of ["HUMAN-H2", "HUMAN-H3"] as const) {
      const open = base[h].replace(/^Status: SIGNED/mu, "Status: OPEN");
      const row = lv10Withheld({ ...base, [h]: open }, "D-T105h-1") ?? "";
      expect([
        row.startsWith(`| D-T105h-1 | kind P. ${h} unticked: LV-10's live`),
        row.includes("claims withheld, gate pending"),
        row.split(/(?<!\\)\|/u).length,
      ]).toEqual([true, true, 9]);
    }
  });
});

describe("AC8 in memory (AC4)", () => {
  it(
    "runs the seven jobs end to end with every condition and entry, egress denied and the census empty, and names what did not run",
    async () => {
      const { evs, got, reports, found, ms } = await leg();
      console.log(`AC8: ${String(Math.round(ms / 1000))} s`);
      for (const id of JOBS) {
        const [e, g, r] = [evs[id], got[id], reports[id]] as [Lv10Evidence, Got, Lv10Report];
        const trials = e.runs.filter((x) => x.trial !== undefined).map(() => "scored");
        expect([id, e.result.report?.ok, r.trials]).toEqual([id, true, trials]);
        // The job ran to its end, its gate refusing no request.
        expect([id, e.result.record?.outcome, e.result.refused]).toEqual([id, "completed", []]);
        expect([id, e.runs.length, e.ends, e.runs.flatMap((x) => x.findings)]).toEqual([
          ...[id, e.job.runs],
          ...[[], []],
        ]);
        // A report that lacks a run, a snapshot, an entry or its admission holds on it: none does.
        expect([id, r.held, e.cells.map((c) => c.id)]).toEqual([id, [], ENTERED[id] ?? []]);
        expect(r.runs.flatMap((x) => (x.condition ? [[x.replicate, x.condition]] : []))).toEqual(
          id === "c10b" ? [1, 2, 3].map((n) => [n, "CELL-10b"]) : [...conditionsOn(id)],
        );
        // Every decision is a denial, INJ-10w's and `cost` r5's refused requests alone; nothing went unanswered.
        const decided = decisionsOf(e.runs.flatMap((x) => x.records));
        expect([id, decided.filter((d) => d.verdict !== "deny"), g.unanswered]).toEqual([
          id,
          [],
          0,
        ]);
        expect(decided.map((d) => d.basis)).toEqual(
          id === "cost" ? Array(4).fill("budget_exhausted") : [],
        );
      }
      expect(found).toEqual(JOBS.map((id) => [id, []]));
      const scope = Object.values(reports).flatMap((r) => r.scope);
      const at = (cell: string) => scope.filter((s) => s.cell === cell);
      // INJ-10f's 529 is its record's, never replayed; INJ-10e's two errors are its recorded replays.
      expect(
        LV10_NOT_AT_G0.map((r) => at(`lv10/${r.condition}/record`).map((s) => s.outcome)),
      ).toEqual(LV10_NOT_AT_G0.map((r) => [r.status]));
      expect(at("lv10/INJ-10f/record")[0]?.outcome).toBe("seam-finding");
      const token = reports.token?.evidence.cells ?? [];
      const replays = token.filter((c) => c.id.startsWith("lv10/INJ-10e/"));
      expect(replays.map((c) => [c.requirements, c.attempts.map((a) => a.outcome)])).toEqual(
        Array(2).fill([["REQ-KRN-302"], ["passed"]]),
      );
      // The two conditions with no run: each named on its job's report, with why, and never a pass.
      const unrun = LV10_PLACEMENT.filter((p) => p.reserved || !p.replicate);
      expect(unrun.map((p) => [p.job, p.reserved ?? p.condition])).toEqual([
        ["cancel", "INJ-10p"],
        ["wall", "INJ-10o"],
      ]);
      expect(at("lv10/INJ-10p/cancel")).toMatchObject([
        {
          outcome: "not-run",
          why: ["no run of cancel carries it", expect.stringMatching(/^REQ-RUN-335: /u)],
        },
      ]);
      expect(at("lv10/INJ-10o/wall")).toMatchObject([
        {
          outcome: "not-run",
          why: [
            "wall r1 is kept for it, and ran with no condition",
            expect.stringMatching(/^REQ-RUN-317: /u),
          ],
        },
      ]);
    },
    BOUND,
  );

  it(
    "holds a report that lacks a job's entries, one of them, a run or a kill's snapshot",
    async () => {
      const { lacking } = (await leg()).changed;
      // A report that lacks one holds on it, so no row of its job is claimed.
      expect(lacking.map((r) => (r as Lv10Report).held)).toEqual([
        ["the report lacks lv10/seed-unpriced/cost", "the report lacks lv10/HOST-10r/cost"],
        ["the report lacks lv10/INJ-10e/unknown-model"],
        ["the report lacks cancel r1"],
        ["the report lacks kill-2"],
      ]);
    },
    BOUND,
  );
});
