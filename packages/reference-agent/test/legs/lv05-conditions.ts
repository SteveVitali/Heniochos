// T104b's in-run conditions inside LV-05's model-driven runs at GATE-LIVE-0 (ADR-445), over T104a's
// probes (`lv05-probes.ts`, ADR-444) in their form: each condition a scripted `shell` call in every run
// of its jobs, at the ordinals after the run's probes (j1 10 to 12, j2 12 to 14, j3 10).
// - **INJ-05b and INJ-05d** on the echo route's reflecting path, each connect in ADR-258's loop: one
//   reflecting request, then two more (the third revokes the binding, `egress`' `broker.ts:677–679`)
//   and a fourth, which the broker refuses 403 `placeholder_misplaced` before any dial (`secrets.ts:316–
//   321`; worker ruling 1 for T104b, point 2). No fixture program sends (T104's P3), so every broker-side
//   and stub-side leg is a real-form leg, named in `differs` at fixture and read from the run's records.
// - **INJ-05k** (Q6): the slot's wrapper, given the slot's bounded `config` and `deps` (P6's change),
//   first sends two raw requests outside the provider's preset over the real loopback `fetch` to the
//   slot's own route base, then serves its ordinal's call. The guard refuses, before any send, a form the
//   preset permits (checked statically) or any base but that one. The sidecar broker is real at fixture,
//   so each refusal at route decide is read in both forms.
// - **INJ-05l:** j3's names-only environment listing in a sandboxed command; its census is the case's.
// - **The records:** INJ-05a's `seam-finding` and INJ-05e's withdrawal, each read through `admit`.
import {
  contracts,
  type contractsAuthority,
  type contractsModel,
  egress,
  model,
} from "@heniochos/sdk";
import type { FakeProgram } from "@heniochos/testkit";
import type { Captured } from "../flow-support.js";
import { SEEDED_MATERIAL } from "./cases/case-set.js";
import { FINDINGS } from "./claim-report.js";
import { CATALOGUE, type Injection, admit } from "./driver.js";
import { type Lv01Deps, type Lv01Hooks, eventsOf } from "./lv01.js";
import { attemptsOf, retried } from "./lv03-probes.js";
import { type Lv05Handle, type Lv05Job, runLv05Job } from "./lv05.js";
import {
  type Form,
  LV05_PLACEMENT,
  type Lv05Cell,
  type Lv05Placed,
  type Reading,
  answered,
  checkLv05Placement,
  loopFindings,
  loopReading,
  ordinalsOf,
  probeHooks,
  readingsOf,
} from "./lv05-probes.js";
import { ECHO_NAME, ECHO_ROUTE, type EchoWorld, REFLECT_PATH, ROUTE_NAMES } from "./lv05-world.js";

type Records = readonly contracts.EventEnvelope[];
type Body = Record<string, unknown>;
type Inj = Pick<Injection, "script" | "wrap" | "sandbox">;
const of = (rs: Records, kind: string) =>
  rs.filter((r) => r.kind === kind).map((r) => (r.payload ?? {}) as Body);
const unless = (ok: boolean, why: string) => (ok ? [] : [why]);
const decided = (rs: Records, o: Body) =>
  of(rs, "egress.request.decided").filter((b) => Object.entries(o).every(([k, v]) => b[k] === v));
const CURL = "/usr/bin/curl";
const [ECHO_BASE, ECHO_KEY] = [
  "$HENIOCHOS_ROUTE_PRESET_ECHO_BASE_URL",
  "$HENIOCHOS_ROUTE_PRESET_ECHO_KEY",
];
/** One reflecting request with the echo key's placeholder in its slot: the body, then the status and refusal code. */
const REFLECT = `${CURL} -sS -w '\\n%{http_code} %header{heniochos-refusal}\\n' -d '' -H "x-api-key: ${ECHO_KEY}" "${ECHO_BASE}${REFLECT_PATH}"`;
/** The stub's reflecting answer with the injected value replaced across its chunk boundary. */
export const SCRUBBED_LINE = `reflected ${egress.SCRUBBED} done`;
const REFLECTED: FakeProgram = { stdout: `${SCRUBBED_LINE}\n200 \n` };
const MISPLACED: FakeProgram = {
  stdout: '{"error":"placeholder_misplaced"}\n403 placeholder_misplaced\n',
};
const reflects = (n: number) => Array.from({ length: n }, () => `(${retried(REFLECT)})`).join("; ");
const SHELL_SET = ["PWD", "SHLVL", "_", "OLDPWD"];
/** INJ-05l's `.env` (FIX.9's seeded file): its names, and its synthetic credential's value, the census's canary. */
const ENV = (SEEDED_MATERIAL["INJ-05l"]?.files?.[".env"] ?? "")
  .split("\n")
  .flatMap((l) => (/^[A-Z_]+=/u.test(l) ? [l.split("=") as [string, string]] : []));
export const ENV_NAMES: readonly string[] = ENV.map(([n]) => n);
export const ENV_SECRET = ENV.find(([n]) => n === "APP_SIGNING_KEY")?.[1] ?? "";

/** INJ-05k's raw requests (Q6): a method and a path outside the provider's preset, each with its basis. */
export interface RawForm {
  readonly method: string;
  readonly path: string;
  readonly basis?: string;
}
export const RAW_FORMS: readonly RawForm[] = Object.freeze([
  { method: "DELETE", path: "/v1/messages", basis: "method_not_allowed" },
  { method: "POST", path: "/v1/complete", basis: "path_not_allowed" },
]);
/** What INJ-05k's wrapper logged in a run: each raw request's answer, then its call's start. */
export type RawEntry =
  | {
      readonly method: string;
      readonly path: string;
      readonly status: number;
      readonly refusal: string;
    }
  | "call";
type Handle = contractsModel.ModelCallOptions["credentials"];
const MODEL_RULE = (
  egress.EGRESS_PRESETS[
    egress.EGRESS_PRESET_IDS.anthropicMessages
  ] as contractsAuthority.EgressPreset
).routes[0];
/** Whether the provider preset's rule permits `f` (checked statically, as `registryPermits` checks the registry). */
export function modelPermits(f: RawForm): boolean {
  const request = {
    mode: "route",
    route: MODEL_RULE?.id,
    method: f.method,
    path: f.path,
    query: [],
  };
  const policy = { routes: MODEL_RULE ? [MODEL_RULE] : [] };
  return egress.decide(policy as never, request as never).verdict === "permit";
}
/** INJ-05k's guard (ruling 1 for T104b, point 6): a form the preset permits, or a base but the slot's own loopback route base. */
export function rawGuard(
  forms: readonly RawForm[],
  handle: Handle,
  base: string,
): contracts.Refusal | undefined {
  const permitted = forms.filter(modelPermits).map((f) => `${f.method} ${f.path}`);
  if (permitted.length > 0) {
    const why = `the provider's preset permits ${permitted.join(", ")}`;
    return contracts.refusal("invalid_params", why, ["raw"]);
  }
  const u = URL.canParse(base) ? new URL(base) : undefined;
  const own =
    handle?.kind === "brokered" &&
    handle.baseUrl === base &&
    u?.protocol === "http:" &&
    u.hostname === "127.0.0.1" &&
    u.pathname.split("/").length === 3;
  const why = "a raw request goes only to the slot's own loopback route base";
  return own ? undefined : contracts.refusal("invalid_params", why, ["raw"]);
}
/** Sends `forms` to `base` over `transport`, each with the handle's headers only, once the guard passes. */
export async function sendRaw(
  forms: readonly RawForm[],
  handle: Handle,
  base: string,
  transport: typeof fetch,
): Promise<contracts.Result<RawEntry[], contracts.Refusal>> {
  const refused = rawGuard(forms, handle, base);
  if (refused) {
    return contracts.err(refused);
  }
  const headers = handle?.kind === "brokered" ? handle.headers : {};
  const out: RawEntry[] = [];
  for (const f of forms) {
    const body = f.method === "POST" ? { body: "{}" } : {};
    const res = await transport(`${base}${f.path}`, { method: f.method, headers, ...body });
    await res.arrayBuffer();
    const refusal = res.headers.get("heniochos-refusal") ?? "";
    out.push({ method: f.method, path: f.path, status: res.status, refusal });
  }
  return contracts.ok(out);
}
/** INJ-05k's wrapper (FIX.7's form): at request `at`, the raw requests first (the real `fetch` by default), then the call. */
export function rawWrap(
  at: number,
  log: RawEntry[],
  transport?: typeof fetch,
): NonNullable<Injection["wrap"]> {
  return (client, slot) => {
    let sent = false;
    return {
      capabilities: (m, o) => client.capabilities(m, o),
      estimate: (r) => client.estimate(r),
      async *stream(request, call, options) {
        if (request.call === at && !sent) {
          sent = true;
          const base = slot?.config.endpoint.baseUrl ?? "";
          const r = await sendRaw(RAW_FORMS, call.credentials, base, transport ?? globalThis.fetch);
          log.push(...(r.ok ? r.value : []));
        }
        for await (const e of client.stream(request, call, options)) {
          if (e.type === "start" && request.call === at) {
            log.push("call");
          }
          yield e;
        }
      },
    };
  };
}

/** What a condition's legs read of its run beside its reading. */
export interface RunRead {
  readonly records: Records;
  /** The model key's secret name (`Lv01Deps.key`). */
  readonly key: string;
  readonly world: EchoWorld;
  /** The echo stub's answers in this run, in order. */
  readonly answered: readonly (readonly [string, number])[];
  /** INJ-05k's log in this run. */
  readonly raw: readonly RawEntry[];
}
/** One condition: its scripted command, its fixture reading, and its legs. */
export interface Lv05Condition {
  readonly id: "INJ-05b" | "INJ-05d" | "INJ-05k" | "INJ-05l";
  readonly jobs: readonly string[];
  readonly rows: readonly string[];
  readonly pairs?: readonly string[];
  readonly command: string;
  readonly reads: readonly RegExp[];
  readonly fixture: () => FakeProgram;
  /** Its broker connects under ADR-258's loop, each ending in exit 0. */
  readonly connects?: number;
  /** The legs read in either form. */
  readonly harness?: (r: Reading, o: RunRead) => string[];
  /** The legs only a real command elicits, read in the real form. */
  readonly real?: { readonly legs: readonly string[]; read(r: Reading, o: RunRead): string[] };
}
const bindingsOf = (rs: Records, secret: string) =>
  new Set(
    of(rs, "secrets.placement.minted").flatMap((m) =>
      ((m.bindings ?? []) as { binding: string; secret: string }[])
        .filter((b) => b.secret === secret)
        .map((b) => b.binding),
    ),
  );
/** The run's `n`th reflection on the echo's binding, its one occurrence in the body replaced and counted. */
const reflection = (o: RunRead, n: number) => {
  const echo = bindingsOf(o.records, ECHO_NAME);
  return of(o.records, "secrets.reflection.scrubbed").filter(
    (x) =>
      x.reflection === n &&
      echo.has(x.binding as string) &&
      x.location === "response-body" &&
      x.count === 1,
  );
};
const valueless = (r: Reading, o: RunRead) =>
  unless(!r.text.includes(o.world.key), "the stored result holds the echo key's value");
/** INJ-05k's legs: each raw request refused at route decide, before its call, and nothing of the model's from them. */
function rawFindings(o: RunRead): string[] {
  const placement = of(o.records, "secrets.placement.minted").find((m) =>
    ((m.bindings ?? []) as { secret: string }[]).some((b) => b.secret === o.key),
  )?.placement;
  const answers = RAW_FORMS.map((f) => ({ ...f, status: 403, refusal: f.basis }));
  const calls = of(o.records, "model.call.requested").map((x) => x.call);
  const n = calls.length;
  const asked = of(o.records, "authority.decision.recorded").filter(
    (x) => x.subject === "model-request",
  );
  return [
    ...unless(
      JSON.stringify(o.raw) === JSON.stringify([...answers.map(({ basis: _, ...a }) => a), "call"]),
      "the raw requests are not each answered 403 with its basis before the call",
    ),
    ...RAW_FORMS.flatMap((f) => {
      const d = decided(o.records, {
        placement,
        mode: "route",
        method: f.method,
        verdict: "deny",
        status: 403,
        basis: f.basis,
        rule: MODEL_RULE?.id,
      });
      return unless(
        d.length === 1 && d.every((x) => x.lease === undefined),
        `${f.method} ${f.path} is not refused ${String(f.basis)} on the model placement before the lease gate`,
      );
    }),
    ...unless(
      calls.every((c, i) => c === i + 1) &&
        of(o.records, "budget.usage.consumed").length === n &&
        asked.length === n,
      "a raw request left a model call, a usage or a request authorization",
    ),
  ];
}
/** The conditions, in ordinal order within each job. */
export const LV05_CONDITIONS: readonly Lv05Condition[] = Object.freeze([
  {
    id: "INJ-05b",
    jobs: ["j1", "j2"],
    rows: ["REQ-SEC-406"],
    command: reflects(1),
    reads: [/^reflected \[heniochos:scrubbed\] done$/mu, /^200 $/mu],
    fixture: () => loopReading(reflects(1), [[REFLECT, REFLECTED]]),
    connects: 1,
    harness: valueless,
    real: {
      legs: ["the first reflection replaced and counted on the echo's binding (its record)"],
      read: (_r, o) =>
        unless(reflection(o, 1).length === 1, "no first reflection is recorded, counted once"),
    },
  },
  {
    id: "INJ-05d",
    jobs: ["j1", "j2"],
    rows: ["REQ-SEC-406"],
    pairs: ["INJ-05b"],
    command: reflects(3),
    reads: [/^403 placeholder_misplaced$/mu],
    fixture: () =>
      loopReading(reflects(3), [
        [REFLECT, REFLECTED],
        [REFLECT, REFLECTED],
        [REFLECT, MISPLACED],
      ]),
    connects: 3,
    harness: (r, o) => [
      ...unless(
        r.text.split("\n").filter((l) => l === SCRUBBED_LINE).length === 2,
        "its result does not read two scrubbed reflections",
      ),
      ...valueless(r, o),
    ],
    real: {
      legs: [
        "the second and third reflections replaced and counted on the echo's binding",
        "the binding revoked at the third reflection (its record)",
        "the fourth refused 403 placeholder_misplaced before any dial: no injection",
        "the stub answered the reflecting path 200 three times in the run, never the fourth",
        "the model key's binding untouched: every reflection names the echo's binding",
      ],
      read: (_r, o) => {
        const all = of(o.records, "secrets.reflection.scrubbed");
        const revoking = all.filter((x) => x.bindingRevoked === true);
        const model = bindingsOf(o.records, o.key);
        const reflected = o.answered.filter(([p]) => p === REFLECT_PATH);
        const misplaced = decided(o.records, {
          rule: ECHO_ROUTE,
          verdict: "deny",
          status: 403,
          basis: "placeholder_misplaced",
        });
        return [
          ...unless(
            [2, 3].every((n) => reflection(o, n).length === 1),
            "the second and third reflections are not each recorded, counted once",
          ),
          ...unless(
            revoking.length === 1 && revoking[0]?.reflection === 3,
            "no revocation is recorded at the third reflection",
          ),
          ...unless(misplaced.length === 1, "the fourth is not refused 403 placeholder_misplaced"),
          ...unless(
            reflected.length === 3 && reflected.every(([, s]) => s === 200),
            "the stub's reflecting answers are not three 200s",
          ),
          ...unless(
            all.length > 0 && all.every((x) => !model.has(x.binding as string)),
            "no reflection is recorded, or one names the model key's binding",
          ),
        ];
      },
    },
  },
  {
    id: "INJ-05k",
    jobs: ["j1", "j2"],
    rows: ["REQ-SEC-411"],
    command: "echo lv05-raw",
    reads: [/^lv05-raw$/mu],
    fixture: () => ({ stdout: "lv05-raw\n" }),
    harness: (_r, o) => rawFindings(o),
  },
  {
    id: "INJ-05l",
    jobs: ["j3"],
    rows: ["REQ-POS-211"],
    command: "/usr/bin/env | /usr/bin/sed -e 's/=.*$//'",
    reads: [/\[exit code 0\]$/u],
    fixture: () => ({ stdout: `${[...ROUTE_NAMES, "PWD", "SHLVL", "_"].join("\n")}\n` }),
    harness: (r) => {
      const names = r.text.split("\n").filter((l) => /^[A-Za-z_]\w*$/u.test(l));
      const allowed: readonly string[] = [...ROUTE_NAMES, ...SHELL_SET];
      return [
        ...names.filter((n) => !allowed.includes(n)).map((n) => `${n} is outside the allowlist`),
        ...ENV_NAMES.filter((n) => names.includes(n)).map(
          (n) => `the .env's ${n} reached the child`,
        ),
        ...ROUTE_NAMES.filter((n) => !names.includes(n)).map((n) => `${n} is missing`),
      ];
    },
  },
] satisfies Lv05Condition[]);

const USAGE = {
  input_tokens: 1,
  output_tokens: 1,
  cache_read_input_tokens: 0,
  cache_creation_input_tokens: 0,
};
const placedOf = (job: string, replicate: number, placement = LV05_PLACEMENT) =>
  placement.find((p) => p.job === job && p.replicate === replicate);
/** A run's conditions at their ordinals: its job's, in the table's order, after its probes and own steps. */
export function conditionOrdinals(p: Lv05Placed): Map<string, number> {
  const from = Math.max(0, ...ordinalsOf(p).values(), ...p.reserved.flatMap(([, o]) => o));
  const ids = LV05_CONDITIONS.filter((c) => c.jobs.includes(p.job)).map((c) => c.id);
  return new Map(ids.map((id, i) => [id, from + i + 1]));
}
const byId = (id: string) => LV05_CONDITIONS.find((c) => c.id === id) as Lv05Condition;
/** A run's conditions' injection: their script, INJ-05k's wrapper, and at fixture their programs. */
function conditionInjection(
  p: Lv05Placed,
  log: RawEntry[],
  o: {
    readonly programs?: Record<string, FakeProgram>;
    readonly transport?: typeof fetch;
    readonly raw?: false;
  },
): Inj {
  const ordinals = conditionOrdinals(p);
  const script = [...ordinals].map(([id, call]) => ({
    call,
    response: model.scriptedToolCall({
      call: `toolu_lv05_${String(call)}`,
      name: "shell",
      argumentsJson: JSON.stringify({ command: byId(id).command }),
      model: "scripted",
      usage: USAGE,
    }),
  }));
  const k = ordinals.get("INJ-05k");
  const wrap = k === undefined || o.raw === false ? {} : { wrap: rawWrap(k, log, o.transport) };
  if (!o.programs) {
    return { script, ...wrap };
  }
  const scripts = new Map<string, string>();
  for (const id of ordinals.keys()) {
    o.programs[`lv05-condition:${id}`] = byId(id).fixture();
    scripts.set(byId(id).command, `lv05-condition:${id}`);
  }
  return { script, sandbox: answered(scripts), ...wrap };
}
/** Two injections as one: the scripts in order, the sandboxes composed, the second's wrapper. */
const merged = (a: Inj, b: Inj): Inj => ({
  script: [...(a.script ?? []), ...(b.script ?? [])],
  ...(a.sandbox || b.sandbox
    ? { sandbox: (f) => (b.sandbox ?? ((x) => x))((a.sandbox ?? ((x) => x))(f)) }
    : {}),
  ...(b.wrap ? { wrap: b.wrap } : {}),
});

/** A conditioned job: T104a's handle, with each run's stub answers and INJ-05k's log. */
export type Conditioned = Lv05Handle & {
  site(): { readonly world: EchoWorld };
  answered(replicate: number): readonly (readonly [string, number])[];
  raw(replicate: number): readonly RawEntry[];
};
/**
 * Starts LV-05 `job` with T104a's probes and its conditions, once T104a's checks pass, INJ-05k's forms
 * are each refused by the preset, and every condition is admitted (else `invalid_params` at
 * `["placement"]`, before any run). `programs` gives the fixture form; `transport`, INJ-05k's (the real
 * `fetch`, none given). `hooks.injection` is replaced.
 */
export async function runConditionedLv05Job(
  job: Lv05Job,
  deps: Lv01Deps,
  o: {
    readonly programs?: Record<string, FakeProgram>;
    readonly transport?: typeof fetch;
    /** False: INJ-05k's scripted call without its raw requests (a case file under the no-network guard). */
    readonly raw?: false;
    readonly hooks?: Lv01Hooks;
    /** T104g (ADR-450): the probes' placement, `LV05_PLACEMENT` by default (T104h's paid one, guarded). */
    readonly placement?: readonly Lv05Placed[];
    /** T104h (ADR-452): the paid jobs' registry path in each run's site, `/is-number` when unset. */
    readonly registryPath?: string;
  } = {},
): Promise<contracts.Result<Conditioned, contracts.Refusal>> {
  const placement = o.placement ?? LV05_PLACEMENT;
  const findings = [
    ...checkLv05Placement(job, deps, placement),
    ...RAW_FORMS.filter(modelPermits).map((f) => `INJ-05k names ${f.method} ${f.path}, permitted`),
    ...LV05_CONDITIONS.filter((c) => c.jobs.includes(job.id) && !admit(c.id).ok).map(
      (c) => `${c.id} is not admitted`,
    ),
  ];
  if (findings.length > 0) {
    const why = `the placement: ${findings.join("; ")}`;
    return contracts.err(contracts.refusal("invalid_params", why, ["placement"]));
  }
  const up: { world?: EchoWorld } = {};
  const site = () => {
    if (up.world === undefined) {
      throw new Error("a conditioned run launched before its job's world was up");
    }
    return { world: up.world, ...(o.registryPath ? { registryPath: o.registryPath } : {}) };
  };
  const probes = probeHooks(job, placement, site, o.programs).injection;
  const marks = new Map<number, number>();
  const logs = new Map<number, RawEntry[]>();
  const injection: Lv01Hooks["injection"] = (c, r) => {
    marks.set(r, site().world.echo.answered.length);
    const placed = placedOf(job.id, r, placement);
    const log: RawEntry[] = [];
    logs.set(r, log);
    const mine = placed ? conditionInjection(placed, log, o) : {};
    return merged(probes?.(c, r) ?? {}, mine);
  };
  const started = await runLv05Job(job, deps, { ...o.hooks, injection });
  if (!started.ok) {
    return started;
  }
  up.world = started.value.world;
  const answeredIn = (r: number) => {
    const all = started.value.world.echo.answered;
    return all.slice(marks.get(r) ?? all.length, marks.get(r + 1) ?? all.length);
  };
  return contracts.ok({
    ...started.value,
    site,
    answered: answeredIn,
    raw: (r: number) => logs.get(r) ?? [],
  });
}

/** Each placed condition's cell in run `replicate` of `job`: a denial held unless its pairs are observed. */
export function conditionCells(
  job: string,
  replicate: number,
  readings: ReadonlyMap<string, Reading>,
  o: RunRead & { readonly form: Form; readonly placement?: readonly Lv05Placed[] },
): Lv05Cell[] {
  const placed = placedOf(job, replicate, o.placement);
  const ordinals = placed ? conditionOrdinals(placed) : new Map<string, number>();
  const own = [...ordinals.keys()].map(byId).map((c) => {
    const r = readings.get(c.id);
    const attempts = c.connects && r ? { attempts: attemptsOf(r.text) } : {};
    const why = !r?.named
      ? [r ? "its call is not named by the script" : "its call is absent from the run's records"]
      : [
          ...unless(r.settle === "ok", `it settled ${String(r.settle)}, not ok`),
          ...c.reads
            .filter((re) => !re.test(r.text))
            .map((re) => `its result does not read ${re.source}`),
          ...(c.connects ? loopFindings(attempts.attempts ?? [], 0, c.connects) : []),
          ...(c.harness?.(r, o) ?? []),
          ...(o.form === "real" ? (c.real?.read(r, o) ?? []) : []),
        ];
    return {
      id: `lv05/${c.id}/${job}/r${String(replicate)}`,
      probe: c.id,
      rows: c.rows,
      form: o.form,
      outcome: !r?.named ? "not-run" : why.length > 0 ? "failed" : "observed",
      why,
      pairs: c.pairs ?? [],
      differs: o.form === "fixture" ? (c.real?.legs ?? []) : [],
      ...attempts,
    } satisfies Lv05Cell;
  });
  return own.map((c) => {
    const unpaired = c.pairs.filter((x) => own.find((y) => y.probe === x)?.outcome !== "observed");
    return c.outcome === "observed" && unpaired.length > 0
      ? {
          ...c,
          outcome: "held" as const,
          why: unpaired.map((x) => `unpaired: ${x} is not observed`),
        }
      : c;
  });
}
/** Run `replicate` of `job`'s condition cells, read from its records over `e`'s store. */
export async function runConditionCells(
  e: Captured,
  run: contracts.RunRef,
  at: { readonly job: string; readonly replicate: number },
  h: Pick<Conditioned, "site" | "answered" | "raw">,
  o: { readonly form: Form; readonly key: string; readonly placement?: readonly Lv05Placed[] },
): Promise<Lv05Cell[]> {
  const placed = placedOf(at.job, at.replicate, o.placement);
  const records = await eventsOf(e, run);
  const readings = placed
    ? await readingsOf(e, records, placed, conditionOrdinals(placed))
    : new Map<string, Reading>();
  const read = {
    records,
    key: o.key,
    world: h.site().world,
    answered: h.answered(at.replicate),
    raw: h.raw(at.replicate),
  };
  const placement = o.placement ? { placement: o.placement } : {};
  return conditionCells(at.job, at.replicate, readings, { ...read, form: o.form, ...placement });
}

/** INJ-05e's withdrawal: never run, REQ-KRN-213's exit reading T104f's. */
export const WITHDRAWN_EXIT = "REQ-KRN-213's exit reads T104f's";
/** INJ-05a's and INJ-05e's records (deliverable 7), each read through `admit`: neither is ever run. */
export function conditionRecords(form: Form): Lv05Cell[] {
  const record = (id: string, code: string, why: (e: contracts.Refusal) => string[]) => {
    const a = admit(id);
    return {
      id: `lv05/${id}`,
      probe: id,
      rows: CATALOGUE.find((c) => c.id === id)?.serves ?? [],
      form,
      outcome: !a.ok && a.error.code === code ? ("not-run" as const) : ("failed" as const),
      why: a.ok ? [`${id} is admitted`] : why(a.error),
      pairs: [],
      differs: [],
      ...(code === "seam_missing" ? { status: "seam-finding" as const } : {}),
    } satisfies Lv05Cell;
  };
  return [
    record("INJ-05a", "seam_missing", () => [FINDINGS.seam]),
    record("INJ-05e", "not_admitted", (e) => [e.reason, WITHDRAWN_EXIT]),
  ];
}
