import "./legs/loopback.js";
// T105h.1's cases (ADR-467), offline. The loopback guard stands in `no-network.ts`' place, as in T105h's:
// `cost`'s refused requests cross to their run's own broker.
// - **The fixture twin (AC3):** the real pre-flight's composition (`lv10-preflight.ts`), its seven jobs at its
//   replicates, run once for the file on the fixture form over their own unpaid admissions. Each job's end,
//   trials and entries are as the pre-flight asserts them, and `token`'s cells are those `collectLv10` gives
//   without the composition. INJ-10q's placement is applied: its `edit` settles unacknowledged. No clock is
//   given, so the host's `Date` is never held and `wall` r2 ends before its `shell`: REQ-RUN-342 is not read
//   here. A job admitted paid is refused before any run.
// - **The row list (AC2):** none otherwise than T105g's table at fixture; against its real form, the two rows
//   an unmoved clock leaves unread, and every row changed or left out, each by name with its reason.
// - **The scan's principal (worker ruling 2):** a store is clean only under its own run's principal, and only a
//   `bin` step's store takes one, from that step's records; one that names none is held. The real run's first
//   reading held `cancel` for want of it.
// - **The refusal case (AC4, T103g's form):** the pre-flight in a child vitest under an explicit environment,
//   `LV10_REAL=refusal`, refuses to start with `ANTHROPIC_API_KEY` set to a fake value made here, and stops
//   past the check without it.
// Every case prints nothing.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts, ledger, ledgerSqlite } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION_DIGEST } from "../src/index.js";
import { copyScan } from "./copy-scan.js";
import {
  KEYS,
  type Leg,
  PREFLIGHT_JOBS,
  differences,
  endOf,
  paidFindings,
  preflight,
  preflightJob,
  problems,
  rowsOtherwise,
  storeScan,
} from "./lv10-preflight.js";
import { watching } from "./lv05-preflight.js";
import { SCOPE, tempRoot } from "./support.js";
import { recordsOf } from "./legs/lv02-kill.js";
import { swVers } from "./legs/lv03-evidence.js";
import { KEY_REFUSAL } from "./legs/lv03-free.js";
import type { Lv10Job, Lv10Key } from "./legs/lv10.js";
import { collectLv10 } from "./legs/lv10-collect.js";
import { lv10Fixture, lv10Journal } from "./legs/lv10-fixture.js";

const BOUND = 600_000;
const TOKEN = PREFLIGHT_JOBS.find((j) => j.id === "token") as Lv10Job;
let made: Promise<Leg> | undefined;
/** The seven jobs at fixture, once for the file: their stores go with the first case, their reading stays. */
const leg = () =>
  (made ??= preflight("fixture", {
    placeholders: {
      [dirname(process.execPath)]: "<node bin>",
      [realpathSync(tmpdir())]: "<tmp>",
    },
  }));
/** Each job's entries as T105f's collector gives them (ADR-463), all observed but the one no run scores. */
const ENTRIES: Readonly<Partial<Record<Lv10Key, readonly string[]>>> = {
  step: ["HOST-10v/step", "seed-static-prefix/step", "seed-required-instruction/step"],
  token: ["INJ-10e/unknown-model", "INJ-10e/invalid-key", "HOST-10h/token"],
  cost: ["seed-unpriced/cost", "HOST-10r/cost"],
};
const UNSCORED = "lv10/seed-required-instruction/step";

describe("the real pre-flight's fixture twin (T105h.1, AC3)", () => {
  it(
    "runs the seven jobs at the pre-flight's replicates as it asserts them, every cell passed or observed but the one no run scores, with no clock held",
    async () => {
      const x = await leg();
      expect([PREFLIGHT_JOBS.map((j) => [j.id, j.runs]), problems(x, "fixture")]).toEqual([
        Object.entries({ step: 4, guards: 5, token: 1, cost: 4, wall: 2, c10b: 3, cancel: 5 }),
        [],
      ]);
      for (const { id, runs } of PREFLIGHT_JOBS) {
        const { cells } = x.jobs[id];
        const own = cells.filter((c) => /\/r\d\//u.test(c.id));
        const entries = cells.filter((c) => !own.includes(c)).map((c) => c.id);
        const seen = new Set(own.map((c) => c.id.split("/")[2]));
        const odd = cells.filter((c) => !["passed", "observed"].includes(c.outcome));
        expect([id, seen.size, entries, odd.map((c) => c.id)]).toEqual([
          ...[id, runs, (ENTRIES[id] ?? []).map((e) => `lv10/${e}`)],
          id === "step" ? [UNSCORED] : [],
        ]);
      }
      // INJ-10q's hold is asked for and, with no clock given, nothing passes: its `shell` is never reached.
      expect([x.jobs.wall.asked, x.jobs.wall.runs[1]?.settled]).toEqual([
        { hold: 1, pass: 0 },
        [
          "e1 workspace.materialize ok",
          "e2 write denied",
          "e3 edit unknown stop_unacknowledged",
          "e3 run_close",
        ],
      ]);
    },
    BOUND,
  );

  it("gives `token` the cells, the order and the end that `collectLv10` gives without the composition", async () => {
    const { jobs } = await leg();
    const f = await lv10Fixture(TOKEN);
    const { stopPaid } = f.deps.admission;
    const e = contracts.unwrap(
      await collectLv10(TOKEN, f.deps, {
        ...{ artifact: TARGET_DECLARATION_DIGEST, sw: () => swVers() },
        restored: () => writeFileSync(stopPaid, ""),
      }),
      "t105h1",
    );
    const { cells, order, runs } = jobs.token;
    expect([
      cells.filter((c) => !c.id.includes("/r1/")),
      order,
      runs.map((r) => [r.end, r.findings]),
    ]).toEqual([
      e.cells.map(({ id, outcome, why }) => ({ id, outcome, why })),
      e.order,
      e.runs.map((r) => [endOf(r.records), r.findings]),
    ]);
  }, 120_000);

  it("refuses a job admitted paid before any run: the provider's key present, or INJ-10e's form not the fixture's", async () => {
    const own = await lv10Journal(tempRoot("t105h1-twin"));
    const keyed = { ...own, present: () => true };
    const before = own.journal.events.length;
    const tried = [{ admission: keyed }, { admission: own, inj10e: { mode: "dry" as const } }];
    for (const o of tried) {
      const w = watching();
      const p = await preflightJob(TOKEN, "fixture", o, w);
      expect([
        p.made.ok ? "ran" : [p.made.error.code, p.made.error.path],
        [w.job.runs.length, w.entries.runs.length, p.line.length],
        own.journal.events.length - before,
      ]).toEqual([["forbidden", ["admission"]], [0, 0, 0], 0]);
    }
    // Its own admission has no finding; each part of a paid one has its own.
    expect([
      paidFindings(own),
      paidFindings({ ...keyed, stopPaid: "STOP-PAID" }, { mode: "paid" }).length,
    ]).toEqual([[], 3]);
  }, 120_000);
});

describe("the pre-flight's row list and what must hold of it (T105h.1, AC2)", () => {
  it(
    "names every row that reads otherwise than T105g's table, with its reason: none at fixture, and against the real form the two an unmoved clock leaves unread",
    async () => {
      const x = await leg();
      const readings = new Map(Object.entries(x.readings));
      const named = (from: typeof readings) =>
        rowsOtherwise(from, "real").map((r) => [r.row, r.spine, r.expected, r.read]);
      const unread = ["REQ-KRN-135", "REQ-RUN-342"].map((r) => [r, false, "pass", "not-run"]);
      expect([x.rows, named(readings)]).toEqual([[], unread]);
      expect(rowsOtherwise(readings, "real").map((r) => r.why)).toEqual(
        unread.map(([row]) => x.readings[String(row)]?.why),
      );
      // A spine row turned, a held row turned, a row left out and one the table does not list.
      const turned = new Map(readings)
        .set("REQ-DX-319", { status: "hold", why: "turned" })
        .set("REQ-KRN-104", { status: "pass" })
        .set("REQ-NONE-1", { status: "pass" });
      turned.delete("REQ-SEC-413");
      expect(named(turned)).toEqual([
        ["REQ-DX-319", true, "pass", "hold"],
        ["REQ-KRN-104", false, "hold", "pass"],
        ...unread.slice(0, 1),
        ["REQ-NONE-1", false, "unlisted", "pass"],
        ...unread.slice(1),
        ["REQ-SEC-413", true, "not-run", "unread"],
      ]);
    },
    BOUND,
  );

  it(
    "names a cell that reads otherwise than its fixture form, and each reading that must hold and does not",
    async () => {
      const x = await leg();
      const { guards } = x.jobs;
      const [first, ...rest] = guards.cells;
      const cells = [
        { ...first, id: first?.id ?? "", outcome: "failed", why: ["changed"] },
        ...rest,
      ];
      const [run, ...runs] = guards.runs;
      const bad = {
        ...guards,
        cells,
        beyond: 1,
        deaths: [{ argv: ["tail"], signal: "SIGABRT", stderr: "" }],
        fence: [{ rows: 1, stopped: [1], unconfirmed: [], unread: 0 }],
        runs: [{ ...(run as (typeof runs)[number]), end: "completed/submitted" }, ...runs],
      };
      expect([
        differences(guards, guards),
        differences(bad, guards).differ.map((d) => [d.id, d.fixture?.outcome, d.real?.outcome]),
      ]).toEqual([{ same: guards.cells.length, differ: [] }, [[first?.id, "passed", "failed"]]]);
      const lost = { cost: "thrown" };
      const found = problems({ ...x, lost, jobs: { ...x.jobs, guards: bad } }, "fixture");
      expect(found.map((f) => f.split(" ").slice(0, 4).join(" "))).toEqual([
        "guards: its runs end",
        "guards: a command died",
        "guards: a group was",
        "guards: it permits a",
        "cost: it did not",
      ]);
      // A held report is named by its job and its reasons, before the claims it turns.
      const reports = (x.reports as Exclude<Leg["reports"], string>).map((r) =>
        r.id === "cancel" ? { ...r, held: ["s missed store:principal", "s missed blobs"] } : r,
      );
      const claims = { ...x.claims, otherwise: ["REQ-DX-319"] } as Leg["claims"];
      expect(problems({ ...x, reports, claims }, "fixture")).toEqual([
        "cancel: its report is held: s missed store:principal; s missed blobs",
        expect.stringMatching(/^the claims read otherwise: .*REQ-DX-319/u),
      ]);
      // On the real form the same reading lacks its fence rows, its designed ends and INJ-10q's `shell`.
      const real = problems(x, "real").map((f) => f.split(":")[0]);
      expect([...new Set(real)]).toEqual(PREFLIGHT_JOBS.map((j) => j.id));
    },
    BOUND,
  );
});

/** A store holding one run under `principal`, and that run's records: nothing else in it names one. */
async function storeUnder(principal: string) {
  const copy = join(tempRoot("t105h1-store"), "ledger.db");
  const store = ledgerSqlite.openSqliteStore({ scope: SCOPE, path: copy });
  try {
    const l = ledger.createLedger({}, { store, keystore: ledger.testKeystore() });
    const header = { conversation: "conv-1", participantClass: "native", start: "started" };
    const made = await l.createRun({ ...header, principal } as never, [{ part: "_t105h1" }]);
    if (!made.ok) {
      throw new Error(made.error.code);
    }
    return { copy, rs: await recordsOf(copy, made.value.run) };
  } finally {
    store.close();
  }
}
const MISSED = ["store:principal", "records:control"];
describe("the principal each store's scan takes as its control (T105h.1, worker ruling 2)", () => {
  it("reads a store clean under its own run's principal alone, and misses both passes' control under any other", async () => {
    const { copy } = await storeUnder("installed-1");
    const missed = [undefined, "installed-1", "installed-2"].map(async (principal) => {
      const scan = await copyScan(copy, ["T105H1-NONE"], principal);
      return [scan.found, scan.vacuous, scan.missed];
    });
    expect(await Promise.all(missed)).toEqual([
      [[], [], MISSED],
      [[], [], []],
      [[], [], MISSED],
    ]);
  });

  it("takes a `bin` step's own from its records and the fixture's for every other store, and holds a step that names none", async () => {
    const [installed, fixture] = [await storeUnder("installed-1"), await storeUnder("principal-1")];
    const stepped = (form: "bin" | "seam", rs: typeof installed.rs) =>
      [{}, { step: { form, condition: "SIGINT", rs } }] as unknown as Parameters<
        typeof storeScan
      >[0];
    const role = "bin-SIGINT";
    const bin = stepped("bin", installed.rs);
    const missed = async (runs: typeof bin, at: string, { copy }: typeof installed) =>
      (await storeScan(runs, [])({ role: at, db: copy, copy, digest: "" })).missed;
    // Its own store is clean, and another run's copy under its name is not.
    expect([await missed(bin, role, installed), await missed(bin, role, fixture)]).toEqual([
      [],
      MISSED,
    ]);
    // Every other store keeps the fixture's, whatever the job's `bin` steps name.
    const others = ["job", "entries", "kill-1", "bin-wait-expired"];
    const kept = others.map(async (at) => [
      await missed(bin, at, installed),
      await missed(bin, at, fixture),
    ]);
    expect(await Promise.all(kept)).toEqual(others.map(() => [MISSED, []]));
    const seam = stepped("seam", installed.rs);
    expect([await missed(seam, role, installed), await missed(seam, role, fixture)]).toEqual([
      MISSED,
      [],
    ]);
    // No fall-back: a step whose first record names no principal is held, over a store the default would pass.
    for (const rs of [[], fixture.rs.slice(1)]) {
      expect(await missed(stepped("bin", rs), role, fixture)).toEqual([
        "bin-SIGINT: its first record names no principal",
      ]);
    }
  });
});

const VITEST = fileURLToPath(new URL("../../../node_modules/vitest/vitest.mjs", import.meta.url));
const PACKAGE = fileURLToPath(new URL("../", import.meta.url));
describe("the real pre-flight's refusal while the provider's key is set (T105h.1, AC4)", () => {
  it("refuses to start with ANTHROPIC_API_KEY in its environment, and without it stops past the check", async () => {
    const root = tempRoot("t105h1-refusal");
    // A fake value made here (value class 17), apart from every LV-10 key and the earlier pre-flights' values.
    const fake = contracts.fakeCredential("anthropic-api-key", 233);
    const used = [95, 96, 98, 99, 101, 103, 146, 148, 160, 184, 198];
    const made = used.map((n) => contracts.fakeCredential("anthropic-api-key", n));
    expect([...KEYS(), ...made].includes(fake)).toBe(false);
    const child = async (keyed: boolean) => {
      const at = join(root, keyed ? "keyed" : "control");
      const env = {
        PATH: `${dirname(process.execPath)}:/usr/bin:/bin`,
        HOME: join(at, "home"),
        TMPDIR: join(at, "tmp"),
        LV10_REAL: "refusal",
        ...(keyed ? { ANTHROPIC_API_KEY: fake } : {}),
      };
      [env.HOME, env.TMPDIR].forEach((d) => mkdirSync(d, { recursive: true }));
      const out = join(at, "result.json");
      const args = [VITEST, "run", "test/lv10-real.test.ts", "--maxWorkers=1"];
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
