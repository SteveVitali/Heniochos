// T104d's LV-05 HOST steps (ADR-447), run once a job's runs have ended and STOP-PAID is restored, over
// that job's world on one new composition in T102d's HOST form (`hostComposition`, `hostOps` and
// `started`, reused unchanged): `HOST_KEY` alone imported and granted at the model route,
// `replayExchanges([])` counted as its transport, the host root made first, and the test command's
// program (`/usr/bin/touch`) granted an opaque `exec` in the user layer. Each cell is
// `lv05/<step>/<job>`, bound through `bindHostCell` to the gate run reading leg LV-01 with the job's
// artifact and store. Every scan reports counts and record kinds, never a value. The exec placement
// carries no egress preset in any start (`hostRun`'s placement), so no start binds one.
// - **HOST-05f** (`leg-amendments-r1.csv:57`): `compose.toPlan` over a participant whose plain config
//   field holds a fake credential (P7's form), refused `credential_value` with nothing written; a byte
//   scan of the job's stored plan artifacts, plan digests and `compose.*` events, read only, and of a
//   scratch copy with a control planted in each. REQ-KRN-213 is an exit row: never passed by the cell.
// - **HOST-05g** (`:58`): one start whose definition layer requests `secret.use{name}` with no
//   destination, refused at admission (P8), beside `publicCheck`'s code; whether a
//   `ledger.run.started` precedes the refusal is recorded.
// - **HOST-05j** (`:61`, Q7): the first attempt is never started (ruling 1 for T104d, point 5): a scope
//   record beside `egress.compileBindings`' typed issue for the tunnel-only binding, with T104's P9 as the
//   stall's evidence. The second: a route preset's HTTP rule for that destination, refused by
//   `egress.checkEnforceability` in the reachable mode (REQ-SEC-442, REQ-SEC-416's HTTP rule).
// - **REQ-SEC-416** (D-T47-2): a destination grant started on the landed all-or-nothing fixture
//   backend, refused at admission beside `publicCheck`'s code; the preset clause read through
//   `egress.checkEnforceability` against that backend's report only, as a scope reading.
// - **REQ-SEC-409** (D-T61-3): a run whose test command's environment (`Lv01Request.verification`'s, P10)
//   holds the bound secret's value, then a credential-shaped one, each refused at the spawn guard with
//   nothing run, the store's records of the run scanned for the value; the `process-env` arm is not run.
// - **The plaintext upstream** (admission form): a sealed preset's plain, non-loopback, credentialed
//   route refused by `egress.checkPolicy` at its TLS, its loopback form admitted.
// - **REQ-DX-332** (D-T95b-3): the install summary of the job's runs through the composition's session,
//   checked against their records in `install-summary.test.ts`' issue form, re-written here.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { basename, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  authority,
  compose,
  compositionRoots,
  type contractsAuthority,
  type contractsCompute,
  contracts,
  deployment,
  egress,
  ledgerSqlite,
  model,
  referenceCodingDefinition,
} from "@heniochos/sdk";
import { type InstallSummary, installLines, installSummary } from "../../src/index.js";
import { sessionOf } from "../composed-world.js";
import type { Captured } from "../flow-support.js";
import { tempRoot } from "../support.js";
import type { RunSandbox } from "./driver.js";
import { type GateRun, bindHostCell, storeId } from "./evidence.js";
import { type Lv01Deps, type Lv01Result, eventsOf } from "./lv01.js";
import { backend } from "./lv01-fixture-support.js";
import { HOST_KEY, hostKey, jobDefinition, later } from "./lv01-host-job.js";
import { turn } from "./lv03-conditions.js";
import {
  type HostCell,
  type Op,
  STEPS,
  type Step,
  TOUCH,
  hostComposition,
  hostOps,
  publicCheck,
  refusedCell,
  started,
} from "./lv03-host.js";
import type { Lv05Job } from "./lv05.js";
import { REGISTRY } from "./lv05-world.js";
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
    id: "HOST-05j/first",
    rows: [],
    unclaimed: ["REQ-SEC-407"],
    form: "scope",
    code: "unenforceable_bound",
  },
  {
    id: "HOST-05j/second",
    rows: ["REQ-SEC-442", "REQ-SEC-416"],
    form: "check",
    code: "unenforceable_bound",
  },
  {
    id: "REQ-SEC-416/destination-grant",
    rows: ["REQ-SEC-416"],
    form: "start",
    code: "unenforceable_bound",
    record: ["sandbox", "enforcement_unavailable", "infrastructure"],
  },
  {
    id: "REQ-SEC-416/all-or-nothing-preset",
    rows: [],
    unclaimed: ["REQ-SEC-416"],
    form: "scope",
    code: "unenforceable_bound",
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
  {
    id: "REQ-SEC-407/plaintext-upstream",
    rows: ["REQ-SEC-407"],
    form: "check",
    code: "policy_invalid",
  },
  {
    id: "REQ-DX-332/install-summary",
    rows: ["REQ-DX-332"],
    form: "check",
    code: "feature_unavailable",
  },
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
  return cell(job, id, why, { runs: run ? [run] : [], code, read });
}
/** REQ-SEC-409's `process-env` arm: not run, with the reason and the compile's own code for that grant. */
function process409(job: string): Lv05Cell {
  const grant = {
    id: "lv05-409",
    secret: { name: HOST_KEY, class: "provider-key" },
    destination: ["api.anthropic.com:443"],
    exposure: "process-env",
  };
  const r = egress.compileBindings([grant] as never, policyOf());
  const code = r.ok ? "bound" : r.error.code;
  const na =
    "not-run: P10's public input is the test command's environment, whose exposures verify's test command sets empty (`test-command.ts:296`), so no `process-env` exposure reaches the spawn guard from it; a `process-env` grant is refused at the broker's compile (egress `secrets.ts:178–184`) after the run's header, the stall path of the LEDGER's 2026-12-22T16:58:29Z line, so it is never started";
  const why = code === stepOf("REQ-SEC-409/process-env").code ? [] : [`compiled ${code}`];
  return cell(job, "REQ-SEC-409/process-env", why, { na, code });
}

// ---- The checked steps: HOST-05j (deliverable 4), REQ-SEC-416 (5) and the plaintext upstream (7) ----

/** A sealed preset over `routes` and `destinations`, each rule from it, its digest over its body. */
function sealed(id: string, routes: object[], destinations: object[] = []) {
  const from = { preset: id };
  const own = (r: object) => ({ ...r, from });
  const b = { id, version: 1, routes: routes.map(own), destinations: destinations.map(own) };
  const digest = contracts.unwrap(contracts.digest(b), "t104d");
  return { ...b, digest } as unknown as contractsAuthority.EgressPreset;
}
/** The tunnel-only destination: the world's reserved name, never routed (`lv05-world.ts`' `UNROUTABLE`). */
const TUNNEL_ONLY = "lv05.invalid:443";
const MATCH = { host: "lv05.invalid", port: 443, protocol: "https" };
const GET = [{ methods: ["GET"], paths: { prefix: ["/"] }, query: "none" }];
/** A preset reaching the destination by tunnel only; the install summary states its mode. */
export const TUNNEL = sealed(
  "fixture/egress-preset/lv05-tunnel@1",
  [],
  [{ id: "lv05-tunnel", match: MATCH, verdict: "permit", mode: "tunnel" }],
);
/** HOST-05j's second attempt: a route preset whose rule needs HTTP rules for that destination. */
const ROUTED = sealed("fixture/egress-preset/lv05-routed@1", [
  {
    id: "lv05-routed",
    upstream: { origin: "https://lv05.invalid", tls: "verify" },
    verdict: "permit",
    http: GET,
  },
]);
/** The leg's plaintext upstream in admission form: a plain, non-loopback, credentialed route at `origin`. */
export const plaintext = (origin = "http://lv05.invalid") =>
  sealed("fixture/egress-preset/lv05-plaintext@1", [
    {
      id: "lv05-plaintext",
      upstream: { origin, tls: "loopback-plain" },
      verdict: "permit",
      http: GET,
      credential: { slot: "x-api-key" },
    },
  ]);
/** The host placement's egress policy over `presets` (`heniochos/egress-policy@1`, default deny). */
const policyOf = (...presets: contractsAuthority.EgressPreset[]) =>
  ({
    ...{ schema: egress.EGRESS_POLICY_SCHEMA, placement: "exec-lv01-host", version: 1 },
    ...{ grantSet: `sha256:${"0".repeat(64)}`, default: "deny" },
    routes: presets.flatMap((p) => p.routes),
    destinations: presets.flatMap((p) => p.destinations),
    addresses: { literals: [] },
    presets: presets.map((p) => ({ id: p.id, digest: p.digest })),
  }) as unknown as contractsAuthority.EgressPolicy;
/** HOST-05j's first attempt's scope (ruling 1 for T104d, point 5). */
export const SCOPE_05J =
  "scope record (ruling 1 for T104d, point 5): never started, here or in T104h. T104's P9 (`test/lv05-prechecks.test.ts:262`) read this binding stall after its header, refused secret_unbound at the model placement's broker, its own runs/cancel refused instruction_not_bound and a reopened engine appending nothing (ADR-443 decision 7); REQ-SEC-407's tunnel-only clause is not claimed at GATE-LIVE-0 (D-T104d-1)";
/**
 * HOST-05j's first attempt, never started: `egress`' typed issue for the binding (`HOST_KEY` at the
 * tunnel-only destination) over the placement's policy that reaches it by tunnel only.
 */
function first05j(job: string): Lv05Cell {
  const grant = {
    id: "lv05-05j",
    secret: { name: HOST_KEY, class: "provider-key" },
    destination: [TUNNEL_ONLY],
    exposure: "header",
  };
  const r = egress.compileBindings([grant] as never, policyOf(TUNNEL));
  const code = r.ok ? "bound" : r.error.code;
  const why = code === stepOf("HOST-05j/first").code ? [] : [`the binding compiled ${code}`];
  const read = r.ok ? {} : { reason: r.error.reason, path: r.error.path };
  return cell(job, "HOST-05j/first", why, { code, scope: SCOPE_05J, ...read });
}
/**
 * HOST-05j's second attempt (REQ-SEC-442, and REQ-SEC-416's HTTP rule): `ROUTED`'s rule, whose policy
 * check passes, refused by egress' enforceability check for a destination the placement reaches by
 * tunnel only; the same rule reached by route, its control, admitted.
 */
function second05j(job: string): Lv05Cell {
  const policy = policyOf(TUNNEL, ROUTED);
  const checked = egress.checkPolicy(policy);
  const reach = { [TUNNEL_ONLY]: ["tunnel" as const] };
  const issues = egress.checkEnforceability(policy, egress.BROKER_ENFORCEMENT, reach);
  const own = issues.filter((i) => i.rule === "lv05-routed");
  const control = egress.checkEnforceability(policyOf(ROUTED), egress.BROKER_ENFORCEMENT);
  const why = [
    ...(checked.ok ? [] : [`its policy check refuses ${checked.error.code}`]),
    ...(same(
      own.map((i) => i.code),
      [stepOf("HOST-05j/second").code],
    )
      ? []
      : [`its rule reads ${JSON.stringify(own.map((i) => i.code))}`]),
    ...(control.length === 0 ? [] : ["the rule reached by route is refused"]),
  ];
  const at = own[0];
  return cell(job, "HOST-05j/second", why, {
    ...(at ? { code: at.code, reason: at.reason } : {}),
    read: { issues: issues.length, control: control.length },
  });
}
/** REQ-SEC-416's preset clause's scope (the LEDGER's 2026-12-16 preset line, owner REC.2). */
export const SCOPE_416 =
  "scope reading: a preset's HTTP rule on an all-or-nothing backend is admitted by authority, whose network check reads grants only (`enforce.ts:188–198`), and refused only at the placement's sandbox admission after the header (the LEDGER's 2026-12-16 preset line, owner REC.2), so no start binds one; egress' own check reads it, and the clause is never passed at GATE-LIVE-0";
/** REQ-SEC-416's all-or-nothing preset clause: the job's registry preset against the landed record's report. */
function allOrNothing(job: string, record?: contractsCompute.SandboxCapabilities): Lv05Cell {
  const hop = record?.enforcement.net.brokerHop;
  const report = {
    ...egress.BROKER_ENFORCEMENT,
    setter: hop === "none" ? "all-or-nothing" : "broker-hop",
  };
  const issues = egress.checkEnforceability(policyOf(REGISTRY), report as never);
  const codes = [...new Set(issues.map((i) => i.code))];
  const why = same(codes, [stepOf("REQ-SEC-416/all-or-nothing-preset").code])
    ? []
    : [
        `the all-or-nothing report reads ${codes.join(", ") || "no issue"} (brokerHop ${String(hop)})`,
      ];
  const read = { hop, setter: report.setter, issues: issues.length };
  return cell(job, "REQ-SEC-416/all-or-nothing-preset", why, {
    ...(issues[0] ? { code: issues[0].code, reason: issues[0].reason } : {}),
    scope: SCOPE_416,
    read,
  });
}
/** The plaintext step: `checkPolicy` refuses the plain non-loopback route at its TLS; its loopback form is admitted. */
function plain407(job: string): Lv05Cell {
  const [plain, loopback] = [plaintext(), plaintext("http://127.0.0.1:9")].map((p) =>
    egress.checkPolicy(policyOf(p)),
  );
  const r = plain?.ok === false ? plain.error : undefined;
  const why = [
    ...(r?.code === stepOf("REQ-SEC-407/plaintext-upstream").code &&
    same(r.path, ["routes", 0, "upstream", "tls"])
      ? []
      : [`the plain route reads ${r ? `${r.code} at ${String(r.path?.join("."))}` : "admitted"}`]),
    ...(loopback?.ok ? [] : ["its loopback control is refused"]),
  ];
  return cell(job, "REQ-SEC-407/plaintext-upstream", why, {
    ...(r ? { code: r.code, reason: r.reason } : {}),
    read: { path: r?.path, loopback: loopback?.ok },
  });
}

// ---- REQ-DX-332's install-summary cell (deliverable 8) ----

/**
 * What the summary may show of each run's records (`install-summary.test.ts`' `installIssues` form,
 * re-written here): only the probes, refusal and credential mode they hold, and no tunnel read-only.
 */
export function installIssues(summary: InstallSummary, records: ReadonlyMap<string, Records>) {
  const runs = summary.runs.flatMap((r) => {
    const rs = records.get(r.run.run) ?? [];
    const levels = rs.filter((x) => x.kind === "sandbox.probe.recorded");
    const { set } = body(rs.find((x) => x.kind === "authority.grants.bound")) as {
      set?: { operator?: { direct?: readonly string[] } };
    };
    const named = set?.operator?.direct ?? [];
    return [
      r.probes.length === levels.length || "a probe not recorded",
      r.refused === undefined ||
        rs.some((x) => x.kind === "ledger.run.refused") ||
        "an unrecorded refusal",
      r.credential.mode !== "direct" || named.length > 0 || "direct unnamed",
    ].filter((issue): issue is string => issue !== true);
  });
  const rows = [...summary.runs.flatMap((r) => r.egress), ...summary.asked];
  const read = rows.every((r) => !("mode" in r) || !r.readOnly || r.mode === "route");
  return [...runs, ...(read ? [] : ["a tunnel read-only"])];
}
/**
 * REQ-DX-332's cell: the install summary of the job's runs, read through the HOST composition's session
 * over the job's store, with `code-host-readonly` and the tunnel preset asked: each run brokered, its
 * probes and egress rows as recorded, the code host refused typed, the tunnel's mode stated.
 */
async function install332(job: string, c: Captured, runs: readonly contracts.RunRef[]) {
  const asked = [egress.EGRESS_PRESET_IDS.codeHostReadonly, TUNNEL];
  const s = await installSummary(sessionOf(c), { runs, presets: asked });
  if (!s.ok) {
    return cell(job, "REQ-DX-332/install-summary", [`the summary is refused ${s.error.code}`]);
  }
  const records = new Map(
    await Promise.all(runs.map(async (r) => [r.run, await eventsOf(c, r)] as const)),
  );
  const [host, tunnel] = s.value.asked;
  const code = host && "refusal" in host ? host.refusal.code : undefined;
  const shown = s.value.runs.map((r) => [r.credential.mode, r.probes.length, r.egress.length]);
  const why = [
    ...installIssues(s.value, records),
    ...(shown.length === runs.length && shown.every(([m, p, e]) => m === "brokered" && p && e)
      ? []
      : [`the runs show ${JSON.stringify(shown)}`]),
    ...(code === stepOf("REQ-DX-332/install-summary").code
      ? []
      : [`the code host reads ${String(code)}`]),
    ...(tunnel && "mode" in tunnel && tunnel.mode === "tunnel"
      ? []
      : ["the tunnel's mode is not stated"]),
  ];
  const lines = installLines(s.value).filter((l) => /credential|egress-preset|asked/u.test(l));
  const named = (l: string) => runs.reduce((t, r) => t.replace(r.run, "<run>"), l);
  return cell(job, "REQ-DX-332/install-summary", why, {
    ...(code ? { code } : {}),
    read: { shown, lines: lines.map(named) },
  });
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
const DESTINATION = "REQ-SEC-416/destination-grant";
/** A T102d step's start inputs: its facts and layers. */
const pick = (x: Step) => ({
  ...(x.facts ? { facts: x.facts } : {}),
  ...(x.layers ? { layers: x.layers } : {}),
});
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
  const cells: Lv05Cell[] = [host05f(id, deps, layout.ledger), first05j(id), second05j(id)];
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
  // REQ-SEC-416's destination grant: T102d's network-grant variant on the landed fixture backend, whose
  // record (`brokerHop: "none"`) the public check and the preset clause's report read.
  const grant = STEPS(root).find((x) => x.id === "REQ-POS-811/network-grant") as Step;
  let provider: authority.EnforcementBackend | undefined;
  const landed: RunSandbox = (q) => {
    const made = backend(job.job.case, [])(q);
    provider = made.ok ? made.value.provider : undefined;
    return made;
  };
  const ops = new Map<string, Op>([
    [op("HOST-05g"), { layers: [NO_DESTINATION], script: ANSWERS }],
    [op(DESTINATION), { ...pick(grant), script: ANSWERS, sandbox: landed }],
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
  // Every start is made here and counted by its step; HOST-05j's first attempt is never started.
  const starts = new Map<string, number>();
  const begin = async (s: string) => {
    starts.set(s, (starts.get(s) ?? 0) + 1);
    const r = await started(c, op(s));
    records.set(`lv05/${s}/${id}`, r.rs);
    return r;
  };
  const g = await begin("HOST-05g");
  const [code, reason] = await publicCheck(
    root,
    { layers: [NO_DESTINATION] },
    { mode: definition.mode, roots },
  );
  cells.push(host05g(id, g, code, reason));
  const d = await begin(DESTINATION);
  const at = stepOf(DESTINATION);
  const [dc, dr] = await publicCheck(root, grant, { mode: definition.mode, roots }, provider);
  const want = { record: at.record ?? [], code: at.code };
  const refused = refusedCell(`lv05/${DESTINATION}/${id}`, "REQ-SEC-416", at.rows, d, want, dc);
  cells.push({ ...refused, starts: 0, ...(dr ? { reason: dr } : {}) });
  cells.push(allOrNothing(id, provider?.capabilities as contractsCompute.SandboxCapabilities));
  for (const s of Object.keys(environments)) {
    const r = await begin(s);
    const scan = r.run && recordScan(layout.ledger, r.run, [hostKey(), fake()], HOST_KEY);
    cells.push(host409(id, s, r, ends[s] ?? [], scan));
  }
  cells.push(process409(id), plain407(id), await install332(id, c, [...job.runs.values()]));
  const store = c.composition.store();
  const last = store.ok ? bound([storeId(store.value.store)]) : undefined;
  await c.engine.close(new Date(later(...records.values())).toISOString());
  opened.push("close host");
  const bind = (x: Lv05Cell): Lv05Cell => {
    const n = starts.get(x.id.slice(5, x.id.lastIndexOf("/"))) ?? 0;
    return last?.ok
      ? { ...x, starts: n, gateRun: last.value }
      : { ...x, starts: n, outcome: "failed", why: [...x.why, "the cell does not bind"] };
  };
  // The cells in the step table's order.
  const order = (x: Lv05Cell) => LV05_STEPS.findIndex((t) => x.id === `lv05/${t.id}/${id}`);
  const sorted = cells.sort((a, b) => order(a) - order(b)).map(bind);
  return contracts.ok({ cells: sorted, imported, sent, opened, records, root });
}
