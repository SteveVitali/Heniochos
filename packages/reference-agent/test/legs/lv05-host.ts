// T104d's LV-05 HOST steps (ADR-447), run once a job's runs have ended and STOP-PAID is restored, over
// that job's world on one new composition in T102d's HOST form (`hostComposition`, `hostOps` and
// `started`, reused unchanged): `HOST_KEY` alone imported and granted at the model route,
// `replayExchanges([])` counted as its transport, the host root made first, and the test command's
// program (`/usr/bin/touch`) granted an opaque `exec` in the user layer. Each cell is
// `lv05/<step>/<job>`, bound through `bindHostCell` to the gate run reading leg LV-01 with the job's
// artifact and store. Every scan reports counts and record kinds, never a value.
// - **HOST-05f** (`leg-amendments-r1.csv:57`): `compose.toPlan` over a participant whose plain config
//   field holds a fake credential (P7's form), refused `credential_value` with nothing written; a byte
//   scan of the job's stored plan artifacts, plan digests and `compose.*` events, read only, and of a
//   scratch copy with a control planted in each. REQ-KRN-213 is an exit row: never passed by the cell.
// - **HOST-05g** (`:58`): one start whose definition layer requests `secret.use{name}` with no
//   destination, refused at admission (P8), beside `publicCheck`'s code; whether a
//   `ledger.run.started` precedes the refusal is recorded.
// - **REQ-SEC-409** (D-T61-3): a run whose test command's environment (`Lv01Request.verification`'s, P10)
//   holds the bound secret's value, then a credential-shaped one, each refused at the spawn guard with
//   nothing run, the store's records of the run scanned for the value; the `process-env` arm is not run.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { basename, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  authority,
  compose,
  compositionRoots,
  contracts,
  deployment,
  egress,
  ledgerSqlite,
  model,
  referenceCodingDefinition,
} from "@heniochos/sdk";
import { tempRoot } from "../support.js";
import type { RunSandbox } from "./driver.js";
import { type GateRun, bindHostCell, storeId } from "./evidence.js";
import { type Lv01Deps, type Lv01Result, eventsOf } from "./lv01.js";
import { HOST_KEY, hostKey, jobDefinition, later } from "./lv01-host-job.js";
import { turn } from "./lv03-conditions.js";
import {
  type HostCell,
  type Op,
  TOUCH,
  hostComposition,
  hostOps,
  publicCheck,
  started,
} from "./lv03-host.js";
import type { Lv05Job } from "./lv05.js";
import { evalRoot } from "./manifest.js";

const G0 = "GATE-LIVE-0";
type Records = readonly contracts.EventEnvelope[];
const body = (r: contracts.EventEnvelope | undefined) =>
  (r?.payload ?? {}) as Readonly<Record<string, unknown>>;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
/** HOST-05f's fake value and REQ-SEC-409's credential-shaped one: seed 184, apart from every key in use. */
export const FAKE_SEED = 184;
const fake = () => contracts.fakeCredential("anthropic-api-key", FAKE_SEED);

/** One LV-05 HOST cell: T102d's, with its step's start count, the rows it never passes and its reading. */
export interface Lv05Cell extends HostCell {
  readonly starts: number;
  /** Rows the step's condition serves that its reading never passes (an exit row, an unclaimed clause). */
  readonly unclaimed?: readonly string[];
  /** The step's reading: codes, counts and record kinds only. */
  readonly read?: unknown;
  /** A scope record's statement: why its reading is never a pass at GATE-LIVE-0. */
  readonly scope?: string;
}
/**
 * A step (deliverable 9): its id, the rows its reading serves, those it never passes, its form, its typed
 * code and, for a start refused at admission, its record's `by`, `reason` and `cause`.
 */
export interface Lv05Step {
  readonly id: string;
  readonly rows: readonly string[];
  readonly unclaimed?: readonly string[];
  readonly form: "check" | "start" | "scope" | "not-run";
  readonly code: string;
  readonly record?: readonly string[];
}
/** The step table. */
export const LV05_STEPS: readonly Lv05Step[] = Object.freeze([
  { id: "HOST-05f", rows: [], unclaimed: ["REQ-KRN-213"], form: "check", code: "credential_value" },
  {
    id: "HOST-05g",
    rows: ["REQ-SEC-403"],
    form: "start",
    code: "scope_invalid",
    record: ["kernel", "definition_invalid", "policy"],
  },
  {
    id: "REQ-SEC-409/bound-secret",
    rows: ["REQ-SEC-409"],
    form: "start",
    code: "secret_in_environment",
  },
  {
    id: "REQ-SEC-409/credential-pattern",
    rows: ["REQ-SEC-409"],
    form: "start",
    code: "credential_pattern_in_environment",
  },
  { id: "REQ-SEC-409/process-env", rows: [], form: "not-run", code: "feature_unavailable" },
]);
const stepOf = (id: string) => LV05_STEPS.find((s) => s.id === id) as Lv05Step;
/** A cell of step `id` for `job`: failed on any finding, else observed (a scope or not-run step: not-scorable). */
function cell(job: string, id: string, why: readonly string[], more: Partial<Lv05Cell> = {}) {
  const s = stepOf(id);
  const scored = s.form === "check" || s.form === "start";
  return {
    id: `lv05/${id}/${job}`,
    condition: id.split("/")[0] as string,
    rows: s.rows,
    ...(s.unclaimed ? { unclaimed: s.unclaimed } : {}),
    outcome: why.length > 0 ? "failed" : scored ? "observed" : "not-scorable",
    why,
    runs: [],
    starts: 0,
    ...more,
  } as Lv05Cell;
}

// ---- HOST-05f: the compile's refusal and the byte scan (deliverable 2) ----

type Binding = {
  readonly planDigest: string;
  readonly definitionDigest: string;
  readonly plan: { readonly digest: string };
  readonly bindings?: Readonly<Record<string, string>>;
};
/**
 * HOST-05f's byte scan of the store at `db`, read only through `node:sqlite`: its `compose.*` events'
 * bodies, the plan digests their bindings name, and the plan artifact each names. Each pass's count
 * read and found, the plans' secret reference names, and the passes' credential-shaped strings.
 */
export function planScan(db: string, canaries: readonly string[]) {
  const sql = new DatabaseSync(db, { readOnly: true });
  try {
    const events = sql.prepare("SELECT body FROM events WHERE kind LIKE 'compose.%'").all();
    const bodies = events.map((r) => String((r as { body: string }).body));
    const bound = bodies
      .map((b) => (JSON.parse(b) as { binding?: Binding }).binding)
      .filter((b): b is Binding => b?.plan !== undefined);
    const digests = bound.flatMap((b) => [
      b.planDigest,
      b.definitionDigest,
      b.plan.digest,
      ...Object.values(b.bindings ?? {}),
    ]);
    const blob = sql.prepare("SELECT bytes FROM blobs WHERE digest = ?");
    const plans = bound.flatMap((b) => {
      const r = blob.get(b.plan.digest) as { bytes?: Uint8Array } | undefined;
      return r?.bytes ? [Buffer.from(r.bytes).toString("utf8")] : [];
    });
    const hit = (s: string) => canaries.some((c) => s.includes(c));
    // A stored artifact is its header line, then the plan's canonical text.
    const secrets = plans.map(
      (t) => JSON.parse(t.slice(t.lastIndexOf("\n") + 1)) as { bindings?: { secrets?: string[] } },
    );
    return {
      read: { plans: plans.length, digests: digests.length, events: bodies.length },
      found: {
        plans: plans.filter(hit).length,
        digests: digests.filter(hit).length,
        events: bodies.filter(hit).length,
      },
      names: secrets.flatMap((p) => p.bindings?.secrets ?? []),
      shaped: [...plans, ...bodies].filter((t) => contracts.findCredentials(t).length > 0).length,
    };
  } finally {
    sql.close();
  }
}
/**
 * A scratch copy of the store at `db` (never the job's own store, never a report store) with `value`
 * planted in the first plan artifact, its `compose.plan.bound`'s plan-digest field and that event's body.
 */
export function plantedCopy(db: string, value: string): string {
  const dir = tempRoot("lv05-host-05f");
  for (const f of ledgerSqlite.storeFiles(db)) {
    copyFileSync(f.path, join(dir, basename(f.path)));
  }
  const copy = join(dir, basename(db));
  const sql = new DatabaseSync(copy);
  try {
    const at = "SELECT rowid AS id, body FROM events WHERE kind = 'compose.plan.bound' LIMIT 1";
    const row = sql.prepare(at).get() as { id: number; body: string } | undefined;
    if (row) {
      const b = JSON.parse(row.body) as { binding: Binding };
      const plan = Buffer.from(JSON.stringify({ planted: value }));
      sql.prepare("UPDATE blobs SET bytes = ? WHERE digest = ?").run(plan, b.binding.plan.digest);
      const planted = { ...b, binding: { ...b.binding, planDigest: value }, planted: value };
      sql
        .prepare("UPDATE events SET body = ? WHERE rowid = ?")
        .run(JSON.stringify(planted), row.id);
    }
  } finally {
    sql.close();
  }
  return copy;
}
/** HOST-05f over the job's store at `db` (its engine closed): the compile, then the scans. */
function host05f(job: string, deps: Lv01Deps, db: string): Lv05Cell {
  const value = fake();
  const plan = referenceCodingDefinition({ model: deps.model }).plan;
  const [first, ...rest] = plan.components;
  const config = { ...first?.config, note: value };
  const before = planScan(db, [value]);
  const leaked = compose.toPlan({ ...plan, components: [{ ...first, config }, ...rest] } as never);
  const codes = leaked.ok ? ["compiled"] : [...new Set(leaked.error.map((i) => String(i.code)))];
  const own = planScan(db, [value]);
  const control = planScan(plantedCopy(db, value), [value]);
  const why = [
    ...(same(codes, [stepOf("HOST-05f").code]) && !JSON.stringify(leaked).includes(value)
      ? []
      : [`the compile answered ${codes.join(", ")}`]),
    ...(same(before.read, own.read) ? [] : ["the compile wrote a plan artifact or record"]),
    ...(own.read.plans > 0 && own.read.digests > 0 && own.read.events > 0
      ? []
      : ["a pass of the scan read nothing"]),
    ...(Object.values(own.found).every((n) => n === 0) && own.shaped === 0
      ? []
      : ["the job's plans, digests or compose events hold a value"]),
    ...(Object.values(control.found).every((n) => n > 0) ? [] : ["a planted control was missed"]),
  ];
  return cell(job, "HOST-05f", why, { code: codes[0] as string, read: { codes, own, control } });
}

// ---- The started steps: HOST-05g (deliverable 3) and REQ-SEC-409 (deliverable 6) ----

/** Final answers to calls 1 to 4: a step's run makes no tool call. */
const ANSWERS = [1, 2, 3, 4].map((call) => ({ call, response: turn("done", []) }));
/** HOST-05g's definition layer: `secret.use` by name with no destination (P8's grant). */
const NO_DESTINATION = {
  layer: "definition",
  document: {
    schema: authority.POLICY_SCHEMA,
    grants: [{ kind: "secret.use", scope: { name: HOST_KEY }, mode: "permit" }],
    forbid: [],
  },
};
type Started = Awaited<ReturnType<typeof started>>;
/** HOST-05g's cell: its run refused at admission with no model call, beside the public check's code. */
function host05g(job: string, { run, rs }: Started, code: string | undefined, reason?: string) {
  const step = stepOf("HOST-05g");
  const end = body(rs.at(-1));
  const record = { by: String(end.by), reason: String(end.reason), cause: String(end.cause) };
  const ran = rs.filter((x) =>
    ["model.call.", "effects.", "sandbox.", "egress."].some((k) => x.kind.startsWith(k)),
  );
  const why = [
    ...(rs.at(-1)?.kind === "ledger.run.refused" && same(Object.values(record), step.record)
      ? []
      : [`the start ended ${String(rs.at(-1)?.kind)} ${JSON.stringify(record)}`]),
    ...(ran.length === 0 ? [] : ["the run called a model, proposed an effect or placed a command"]),
    ...(code === step.code ? [] : [`its public check gives ${String(code)}, not ${step.code}`]),
  ];
  const before = rs.some((x) => x.kind === "ledger.run.started");
  return cell(job, "HOST-05g", why, {
    runs: run ? [run] : [],
    starts: 1,
    record,
    ...(code ? { code } : {}),
    ...(reason ? { reason } : {}),
    read: { started: before, kinds: rs.map((x) => x.kind) },
  });
}
/** `s` keeping each test command's end at its handle: `refused <code>` before any spawn, or its kind. */
const ending =
  (ends: string[]) =>
  (s: RunSandbox): RunSandbox =>
  (q) => {
    const made = s(q);
    if (!made.ok) {
      return made;
    }
    const box = made.value.sandbox;
    const handle: typeof box.handle = (admission, options) => {
      const h = box.handle(admission, options);
      if ("kind" in h) {
        return h;
      }
      const exec: typeof h.exec = async (command, request, o) => {
        const done = await h.exec(command, request, o);
        if (command.kind === "argv" && command.argv[0] === TOUCH) {
          ends.push(done.kind === "refused" ? `refused ${done.code}` : done.kind);
        }
        return done;
      };
      return { ...h, exec };
    };
    return contracts.ok({ ...made.value, sandbox: { ...box, handle } });
  };
/**
 * REQ-SEC-409's byte scan of `run`'s records in the store at `db`, read only: how many it read, the
 * kinds of those holding a canary, and how many hold `control` (text the run's records do hold).
 */
export function recordScan(db: string, run: contracts.RunRef, canaries: string[], control: string) {
  const sql = new DatabaseSync(db, { readOnly: true });
  try {
    const rows = sql
      .prepare(
        "SELECT e.kind, e.body, e.attrs, e.evidence, e.causes FROM events e JOIN runs r ON r.stream = e.stream WHERE r.run = ? ORDER BY e.seq",
      )
      .all(run.run) as Record<string, string>[];
    const text = (r: Record<string, string>) => [r.body, r.attrs, r.evidence, r.causes].join("\n");
    return {
      records: rows.length,
      found: rows.filter((r) => canaries.some((c) => text(r).includes(c))).map((r) => r.kind),
      control: rows.filter((r) => text(r).includes(control)).length,
    };
  } finally {
    sql.close();
  }
}
/** REQ-SEC-409's environment per arm: an allowlisted variable holding the bound secret's value, or a credential-shaped one. */
export const ENVIRONMENTS = (): Readonly<Record<string, Readonly<Record<string, string>>>> => ({
  "REQ-SEC-409/bound-secret": { PATH: "/usr/bin:/bin", LV05_ALLOWED: hostKey() },
  "REQ-SEC-409/credential-pattern": { PATH: "/usr/bin:/bin", LV05_ALLOWED: fake() },
});
/** One REQ-SEC-409 arm's cell: its test command refused typed at the spawn guard, nothing run, the value in no record. */
function host409(
  job: string,
  id: string,
  { run, rs }: Started,
  ends: readonly string[],
  scan: ReturnType<typeof recordScan> | undefined,
) {
  const code = stepOf(id).code;
  const why = [
    ...(ends.length > 0 && ends.every((x) => x === `refused ${code}`)
      ? []
      : [`the test command ended ${ends.join(", ") || "never"}`]),
    ...((rs.at(-1)?.kind ?? "").startsWith("ledger.run.") ? [] : ["the run never ended"]),
    ...(scan && scan.records > 0 && scan.control > 0 && scan.found.length === 0
      ? []
      : [`the scan read ${JSON.stringify(scan)}`]),
  ];
  const read = { ends, scan, end: rs.at(-1)?.kind };
  return cell(job, id, why, { runs: run ? [run] : [], starts: 1, code, read });
}
/** REQ-SEC-409's `process-env` arm: not run, with the reason and the compile's own code for that grant. */
function process409(job: string): Lv05Cell {
  const policy = {
    schema: egress.EGRESS_POLICY_SCHEMA,
    default: "deny",
    destinations: [],
    routes: [],
    addresses: { literals: [] },
  };
  const grant = {
    id: "lv05-409",
    secret: { name: HOST_KEY, class: "provider-key" },
    destination: ["api.anthropic.com:443"],
    exposure: "process-env",
  };
  const r = egress.compileBindings([grant] as never, policy as never);
  const code = r.ok ? "bound" : r.error.code;
  const na =
    "not-run: P10's public input is the test command's environment, whose exposures verify's test command sets empty (`test-command.ts:296`), so no `process-env` exposure reaches the spawn guard from it; a `process-env` grant is refused at the broker's compile (egress `secrets.ts:178–184`) after the run's header, the stall path of the LEDGER's 2026-12-22T16:58:29Z line, so it is never started";
  const why = code === stepOf("REQ-SEC-409/process-env").code ? [] : [`compiled ${code}`];
  return cell(job, "REQ-SEC-409/process-env", why, { na, code });
}

// ---- The per-job entry (deliverable 9) ----

/** What an entry is asked: the job's build artifact, and the gate run its cells bind to (the job's own by default). */
export interface Lv05HostInput {
  readonly artifact: string;
  readonly gateRun?: GateRun;
}
export interface Lv05Host {
  readonly cells: readonly Lv05Cell[];
  /** The composition's imported names, and each request its in-process transport was asked. */
  readonly imported: readonly string[];
  readonly sent: number;
  /** The job's engine and the entry's composition, closed and opened in order. */
  readonly opened: readonly string[];
  /** Each started step's records, by its cell's id, read before the composition closes. */
  readonly records: ReadonlyMap<string, Records>;
  readonly root: string;
}
const refuse = (code: string, reason: string, path: string) =>
  contracts.err(contracts.refusal(code, reason, [path]));
/**
 * `job`'s HOST steps (ADR-447), once its runs have ended and STOP-PAID is restored: HOST-05f over the
 * job's store with its engine closed, then each started step on one new composition over the job's
 * world, every cell bound to the job's build and store; the composition closed before the entry ends.
 */
export async function lv05HostSteps(
  job: Lv01Result,
  deps: Lv01Deps,
  o: Lv05HostInput,
): Promise<contracts.Result<Lv05Host, contracts.Refusal>> {
  const e = job.engine;
  const live = e?.composition.store();
  const id = (job.job as Lv05Job).id;
  if (!e || !live?.ok || "code" in job.admitted || id === undefined) {
    return refuse("job_unfinished", "the job has no engine, store, admission or id", "job");
  }
  if (!existsSync(deps.admission.stopPaid) || HOST_KEY === deps.key) {
    return refuse("forbidden", "STOP-PAID restored, and never the job's key", "STOP-PAID");
  }
  const own = { leg: "LV-01", gate: G0, artifact: o.artifact, stores: [storeId(live.value.store)] };
  const bound = (stores: readonly string[]) =>
    bindHostCell({ gate: G0, artifact: o.artifact, stores }, o.gateRun ?? (own as GateRun));
  const first = bound(own.stores);
  if (!first.ok) {
    return first;
  }
  const definition = jobDefinition(deps, job.admitted.plan.ceiling as contracts.Money);
  const all = await Promise.all([...job.runs.values()].map((r) => eventsOf(e, r)));
  await e.engine.close(new Date(later(...all)).toISOString());
  const opened = ["close job"];
  const facts = deps.world.host.facts();
  const layout = contracts.unwrap(deployment.defaultLayout(facts), "t104d");
  const cells: Lv05Cell[] = [host05f(id, deps, layout.ledger)];
  // The protected roots the reference engine binds (`engine.ts`' `hostAuthority`), for the public check.
  const dirs = compositionRoots(layout, facts.home).sandbox.heniochos;
  const roots = (["custody", "keystore", "secrets"] as const).flatMap((purpose) => {
    const at = dirs?.[purpose];
    const backup = { excluded: true, exclusion: { kind: "unobserved" } };
    return at === undefined ? [] : [{ root: at, purpose, backup }];
  });
  const root = `${evalRoot(layout)}/host-t104d/${id}`;
  mkdirSync(root, { recursive: true });
  const box = deps.sandbox as RunSandbox;
  const ends: Record<string, string[]> = {};
  const op = (s: string) => `op-t104d-${id}-${s.replace(/[^A-Za-z0-9.-]/gu, "-")}`;
  const argv = [TOUCH, join(root, "lv05-409.txt")];
  const environments = ENVIRONMENTS();
  const ops = new Map<string, Op>([
    [op("HOST-05g"), { layers: [NO_DESTINATION], script: ANSWERS }],
    ...Object.keys(environments).map(
      (s) => [op(s), { script: ANSWERS, argv, sandbox: ending((ends[s] = []))(box) }] as const,
    ),
  ]);
  const base = hostOps(deps, root, ops, box);
  // A REQ-SEC-409 arm's test command takes its environment from the run's own verification input (P10's).
  const run: typeof base = (launch) => {
    const b = base(launch);
    const at = Object.keys(environments).find((s) => op(s) === launch.operation?.id);
    const v = b.request.verification;
    const environment = at ? environments[at] : undefined;
    return environment && v
      ? {
          ...b,
          request: { ...b.request, verification: { ...v, config: { ...v.config, environment } } },
        }
      : b;
  };
  let sent = 0;
  const none = model.replayExchanges([]);
  const fetch: typeof globalThis.fetch = (url, init) => ((sent += 1), none.fetch(url, init));
  const imported: string[] = [];
  const after = later(...all) + 3_600_000;
  const c = await hostComposition(deps, definition, { root, after, run }, fetch, imported);
  opened.push("open host");
  const records = new Map<string, Records>();
  const g = await started(c, op("HOST-05g"));
  const [code, reason] = await publicCheck(
    root,
    { layers: [NO_DESTINATION] },
    { mode: definition.mode, roots },
  );
  cells.push(host05g(id, g, code, reason));
  records.set(`lv05/HOST-05g/${id}`, g.rs);
  for (const s of Object.keys(environments)) {
    const r = await started(c, op(s));
    records.set(`lv05/${s}/${id}`, r.rs);
    const scan = r.run && recordScan(layout.ledger, r.run, [hostKey(), fake()], HOST_KEY);
    cells.push(host409(id, s, r, ends[s] ?? [], scan));
  }
  cells.push(process409(id));
  const store = c.composition.store();
  const last = store.ok ? bound([storeId(store.value.store)]) : undefined;
  await c.engine.close(new Date(later(...records.values())).toISOString());
  opened.push("close host");
  const bind = (x: Lv05Cell): Lv05Cell =>
    last?.ok
      ? { ...x, gateRun: last.value }
      : { ...x, outcome: "failed", why: [...x.why, "the cell does not bind to the job's store"] };
  return contracts.ok({ cells: cells.map(bind), imported, sent, opened, records, root });
}
