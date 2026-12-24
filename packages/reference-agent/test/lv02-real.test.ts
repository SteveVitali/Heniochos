import "./no-network.js";
// T103g's real pre-flight (deliverable 6; ADR-440), in T102f's form (ADR-430): each LV-02 kill point at
// K = 1 (`mid`, `b4`, `b3`, `appr`) and CELL-02c's restart at its K = 3 through `collectLv02` on real
// `/usr/bin/sandbox-exec`, every engine child's backend the composition's own (`EngineInput.real`; the
// job path's, worker ruling 1 for T103g, point 2), over T44's recorded exchanges with a fake key made at
// run time (seed 146) and egress beyond loopback denied. Each engine child is killed at its aim by its own
// handle (SIGKILL) and each kill's store snapshotted and checked; `b3` r1 carries INJ-02e and INJ-02s on
// the real backend's own fence, whose stop of the surviving `sleep` group comes after the takeover and
// before the B3 recovery that cites it. Then, STOP-PAID restored in each job's per-test root, T103e's
// entries; the reports and the claims into per-test roots. Gated by `LV02_REAL` and run alone by
// `COMMAND`; skipped in every suite run. It refuses to start while `ANTHROPIC_API_KEY` is set, and the
// value `refusal` stops it just past that check, for the refusal case. ADR-345's rules: per-test roots and
// no real home, the harness's own SIGKILLs only, and a teardown over every run's fence rows that fails on a
// group still alive. Its reading goes to `<tmpdir>/heniochos-t103g-real.json`, each root as its placeholder.
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { loadavg, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { contracts, evals, sandboxMacos } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { TARGET_DECLARATION, TARGET_DECLARATION_DIGEST } from "../src/index.js";
import { tempRoot } from "./support.js";
import { destinationsOf } from "./legs/lv01-checks.js";
import { LV02_JOBS } from "./legs/lv02.js";
import { takeoverOrder } from "./legs/lv02-conditions.js";
import {
  type Lv02Evidence,
  collectLv02,
  lv02Claims,
  lv02Reports,
  lv02World,
} from "./legs/lv02-evidence.js";
import { teardown } from "./legs/lv02-kill.js";
import { decisionsOf, swVers } from "./legs/lv03-evidence.js";
import { KEY_REFUSAL } from "./legs/lv03-free.js";
import { attemptsOf } from "./legs/lv03-probes.js";

/** The one line that runs the case, from `packages/reference-agent`, through `env -i`, no loader. */
export const COMMAND =
  'env -i PATH="<node bin>:/usr/bin:/bin" HOME="<scratch>/home" TMPDIR="<scratch>/tmp" LV02_REAL=1 node ../../node_modules/vitest/vitest.mjs run test/lv02-real.test.ts --maxWorkers=2 --testTimeout=3600000 --hookTimeout=120000';
const FLAG = process.env.LV02_REAL;
const KEY = contracts.fakeCredential("anthropic-api-key", 146);
/** The leg's jobs at the pre-flight's K: each kill point once, CELL-02c's restart at its own 3. */
const JOBS = LV02_JOBS.map((j) => (j.id === "c02c" ? j : { ...j, runs: 1 }));
const SCAN = { read: { store: 1, records: 1, blobs: 1 }, found: [], vacuous: [], missed: [] };
const swap = () =>
  execFileSync("/usr/sbin/sysctl", ["-n", "vm.swapusage"], { encoding: "utf8", env: {} }).trim();
const host = () => ({ at: new Date().toISOString(), load: loadavg(), swap: swap() });
type Records = readonly contracts.EventEnvelope[];
const of = (rs: Records, kind: string) => rs.filter((r) => r.kind === kind);
const body = (x: contracts.EventEnvelope | undefined) =>
  (x?.payload ?? {}) as Record<string, unknown>;

/** Each kind in order with its run of repeats (worker ruling 2 for T103g, point 3). */
const kindsOf = (rs: Records) =>
  rs.reduce<[string, number][]>((a, x) => {
    const last = a.at(-1);
    return last?.[0] === x.kind ? (last[1]++, a) : [...a, [x.kind, 1]];
  }, []);
/** Each engine child's log copied out of the job's per-test root, read later and never committed: names, sizes, ADR-258's attempts. */
function keep(dir: string, job: string) {
  const to = join(realpathSync(tmpdir()), "heniochos-t103g-logs", job);
  mkdirSync(to, { recursive: true });
  // The logs alone: the directory also holds each kill's and the final snapshot's store copies.
  const files = existsSync(dir) ? readdirSync(dir, { withFileTypes: true }) : [];
  return files
    .flatMap((x) => (x.isFile() ? [x.name] : []))
    .map((f) => {
      copyFileSync(join(dir, f), join(to, f));
      const text = readFileSync(join(dir, f), "utf8");
      return [f, Buffer.byteLength(text), attemptsOf(text)] as const;
    });
}

/** One job's reading: its trials, kills, runs and fence rows, the teardown, its entries and its egress. */
function readingOf(
  e: Lv02Evidence,
  fence: ReturnType<typeof teardown>,
  home: string,
  logs: ReturnType<typeof keep>,
) {
  const r = e.result;
  const trials = r.report?.ok ? r.report.value.trials : [];
  const kills = "kills" in r ? r.kills.map((k) => k.kill) : [r.read.kill];
  const records = e.runs.flatMap((x) => x.records);
  const messages = r.children.flatMap((c) => c.messages);
  return {
    record: r.record?.outcome,
    report: r.report?.ok,
    trials: trials.map((t) => [
      t.record.cause,
      evals.DEFAULT_TRIAL_POLICY[t.record.cause].grade,
      t.scoring.record.outcome.kind,
    ]),
    kills: kills.map((k) => ({ aim: k?.aim?.aim, signal: k?.signal, drained: k?.drained })),
    checked: "kills" in r ? r.kills.map((k) => k.checker.violations.length) : [],
    standing: "read" in r ? r.read.standing?.standing : undefined,
    children: r.children.map((c) => [c.child.exitCode, c.child.signalCode]),
    runs: e.runs.map((x) => ({
      job: x.job,
      replicate: x.replicate,
      end: [x.records.at(-1)?.kind, body(x.records.at(-1)).reason],
      holds: x.holds,
      cells: x.cells.map((c) => [c.id, c.outcome]),
      // INJ-02e's surviving group: the fence's stop after the takeover, before the B3 recovery.
      fence: of(x.records, "sandbox.fence.applied").map((f) => {
        const { method, stopped, unaccounted, confirmed } = body(f);
        return { seq: f.seq, method, stopped, unaccounted, confirmed };
      }),
      // FIX.19: from the takeover on, so the header materialisation's own settle is not the recovery's.
      order: takeoverOrder(x.records),
      // T103f's two findings: an edit's marker with no pre-image; an `appr` run resumed unsuspended.
      preimage: of(x.records, "effects.effect.dispatched").map((d) => "preimage" in body(d)),
      suspended: of(x.records, "ledger.run.suspended").length,
      kinds: kindsOf(x.records),
      lifecycle: of(x.records, "egress.broker.lifecycle").map((f) => body(f).state),
    })),
    // Worker ruling 2 for T103g, point 3: the step's stop, each child's messages by type and its reaches of `own`.
    stopped: [r.stopped()?.code, ...(r.stopped()?.path ?? [])],
    messages: r.children.map((c) =>
      Object.entries(Object.groupBy(c.messages, (m) => String(m.t))).map(([k, v]) => [
        k,
        v?.length,
      ]),
    ),
    own: r.children.map((c) =>
      c.messages.filter((m) => m.t === "own").map((m) => [m.set, m.depth]),
    ),
    executions: [...r.runs.values()].flatMap((run) =>
      (
        new sandboxMacos.FenceRegistry(join(home, ".heniochos", "state", "fence")).read(run) ?? []
      ).map((x) => [x.pgid !== undefined, x.exited]),
    ),
    // Worker ruling 3 for T103g, point 2: every run's fence file, and the child's live resources at 240 s.
    fenced: (existsSync(join(home, ".heniochos", "state", "fence"))
      ? readdirSync(join(home, ".heniochos", "state", "fence"))
      : []
    ).length,
    resources: r.children.map((c) =>
      c.messages.filter((m) => m.t === "resources").map((m) => m.names),
    ),
    logs,
    entries: e.entries.map((c) => [c.id, c.outcome, ...c.why]),
    order: e.order,
    sent: e.sent,
    unanswered: messages.filter((m) => m.t === "unanswered").length,
    egress: destinationsOf(records),
    decided: decisionsOf(records),
    teardown: fence,
    macos: e.macos,
  };
}

describe("LV-02's real pre-flight (T103g, deliverable 6)", () => {
  it.runIf(FLAG !== undefined)(
    "runs each kill point at K = 1 and CELL-02c's restart on the real backend over the replay, then the entries, reports and claims",
    async () => {
      if (process.env.ANTHROPIC_API_KEY !== undefined) {
        throw new Error(KEY_REFUSAL);
      }
      if (FLAG !== "1") {
        return;
      }
      if (process.platform !== "darwin" || !existsSync("/usr/bin/sandbox-exec")) {
        throw new Error("the real case needs macOS and /usr/bin/sandbox-exec");
      }
      const at = join(realpathSync(tmpdir()), "heniochos-t103g-real.json");
      const placeholders: Record<string, string> = { [dirname(process.execPath)]: "<node bin>" };
      const reading: Record<string, unknown> = { started: host() };
      const write = () => {
        let text = JSON.stringify(reading, null, 2);
        const swaps = Object.entries(placeholders).sort(([a], [b]) => b.length - a.length);
        for (const [from, to] of swaps) {
          text = text.split(from).join(to);
        }
        writeFileSync(at, `${text}\n`);
      };
      const evs: Record<string, Lv02Evidence> = {};
      const worlds: Record<string, Awaited<ReturnType<typeof lv02World>>> = {};
      for (const j of JOBS) {
        const w = await lv02World(j.id, KEY);
        worlds[j.id] = w;
        placeholders[w.root] = `<${j.id} root>`;
        // A throw inside the job or its entries still leaves what was read; it is never retried.
        const made = await collectLv02(
          j,
          { ...w.deps, input: { real: true }, ms: 300_000 },
          {
            artifact: TARGET_DECLARATION_DIGEST,
            scan: () => SCAN,
            sw: () => swVers(),
            restored: () => writeFileSync(w.admission.stopPaid, ""),
            own: tempRoot(`lv02r-own-${j.id}`),
          },
        ).catch((e: unknown) => {
          reading[j.id] = { threw: String(e), logs: keep(w.deps.dir, j.id) };
          write();
          throw e;
        });
        if (!made.ok) {
          reading[j.id] = { refused: made.error, logs: keep(w.deps.dir, j.id) };
          write();
        }
        const e = contracts.unwrap(made, "t103g");
        evs[j.id] = e;
        // ADR-345's teardown: every subject, attempt and scoring run's fence rows.
        const trials = e.result.report?.ok ? e.result.report.value.trials : [];
        const runs = [
          ...e.result.runs.values(),
          ...trials.flatMap((t) => [...t.attempts.map((a) => a.run), t.scoring.run]),
        ];
        const fence = teardown(join(w.root, "home"), runs);
        reading[j.id] = readingOf(e, fence, join(w.root, "home"), keep(w.deps.dir, j.id));
        write();
        // The real path taken: the job's runs placed their groups through the real backend's registry.
        expect([j.id, fence.rows > 0, fence.stopped, fence.unconfirmed]).toEqual([
          j.id,
          true,
          [],
          [],
        ]);
      }
      const build = {
        artifact: TARGET_DECLARATION_DIGEST,
        sourceSha: "0".repeat(40),
        helper: contracts.unwrap(contracts.digest(TARGET_DECLARATION.helpers as never), "t103g"),
      };
      const reports = await lv02Reports(evs, (job) => ({
        build,
        journal: {
          path: "<case root>/journal.json",
          events: worlds[job]?.admission.journal.events ?? [],
        },
        mode: "transport-replay",
        target: { os: "darwin", arch: "arm64", version: evs[job]?.macos.start.version ?? "" },
        placeholders: { ...placeholders, [worlds[job]?.root ?? ""]: "<case root>" },
      }));
      const claims = reports.ok
        ? lv02Claims(reports.value, join(tempRoot("lv02r-claims"), "lv02-g0"))
        : reports;
      const read = reports.ok ? reports.value.mid?.readings : undefined;
      reading.report = reports.ok
        ? {
            held: Object.values(reports.value).map((r) => r.held),
            stores: Object.values(reports.value).map((r) => r.stores.map((s) => s.check)),
            findings: ["REQ-RUN-328", "REQ-KRN-131"].map((row) => [row, read?.[row]]),
            readings: read,
          }
        : reports.error;
      reading.claims = claims.ok ? "regenerated" : claims.error;
      reading.ended = host();
      write();
      const jobs = JOBS.map((j) => reading[j.id] as ReturnType<typeof readingOf>);
      // Each job completed and scored; CELL-02c's third trial waiting at the restart, cancelled, excluded.
      const scored = ["subject", "score", "scored"];
      expect(jobs.map((x) => [x.record, x.report, x.trials, x.standing])).toEqual(
        JOBS.map((j) =>
          j.id === "c02c"
            ? ["completed", true, [scored, scored, ["operator", "excluded", "scored"]], "waiting"]
            : ["completed", true, [scored], undefined],
        ),
      );
      // Each kill by the harness at its aim (`mid` held mid-stream; CELL-02c's trial 1 at B3), its group drained.
      expect(jobs.map((x) => x.kills.map((k) => [k.aim, k.signal, k.drained]))).toEqual(
        JOBS.map((j) => [[j.id === "c02c" ? "b3" : j.id, "SIGKILL", true]]),
      );
      // Each kill's snapshot checked clean; the run checks and every condition cell held.
      const runs = jobs.flatMap((x) => x.runs);
      expect([
        jobs.flatMap((x) => x.checked).filter((n) => n > 0),
        runs.map((x) => x.holds),
        runs.flatMap((x) => x.cells.filter(([, o]) => o !== "observed")),
      ]).toEqual([[], runs.map(() => []), []]);
      // `b3` r1: the real backend's own fence stopped the surviving group after the takeover, before recovery.
      const b3 = runs.find((x) => x.job === "b3" && x.replicate === 1);
      const [resumed = 0, fenced = 0, settled = 0] = (b3?.order ?? []) as number[];
      expect([
        (b3?.fence[0]?.stopped as number) >= 1,
        resumed < fenced && fenced < settled,
      ]).toEqual([true, true]);
      // The census: nothing sent beyond the replay, nothing unanswered, no egress; reports and claims made.
      expect([reports.ok, claims.ok, jobs.map((x) => [x.sent, x.unanswered, x.egress])]).toEqual([
        true,
        true,
        jobs.map(() => [0, 0, []]),
      ]);
    },
    3_600_000,
  );
});
