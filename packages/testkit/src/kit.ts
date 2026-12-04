/**
 * The stage runner (SD-048; REQ-KRN-221, REQ-KRN-222, REQ-KRN-201, REQ-KRN-227, REQ-PLAT-407; K7 §6.3
 * and §6.4; L7 §5.1). `runStandalone(kit, options)` runs one part's `StandaloneKit` over T18's bare loop
 * and seam fakes and returns its `ConformanceReport`. It runs every stage and reports each:
 * - S0 and S1 need a parser and the package graph, so they run on the CI side and arrive in
 *   `options.stages`; S2's module-load probe needs a fresh process and arrives as `options.probe`.
 *   Whatever is not supplied is not-run, never a pass.
 * - S2 checks the part is a plain library (`checkPlainLibrary`) and that the loop completes with it attached.
 * - S3 runs the owner's scenarios and the cases every kit owes: a typed `Refusal` at construction for
 *   each required config key and seam, each embedded policy switched off with its attempts visible,
 *   events in the part's namespace and envelope, teardown that leaves no registration, and for
 *   `authority` a floor no runtime input lowers. It also admits each of the kit's `fixture@1`
 *   bundles and runs its required mutants, each of which must be killed (T20). A kit may declare
 *   its owner scenarios in shards, which `runShard` runs in other processes; their results arrive
 *   as `options.shards`, and the merged report equals the in-process one (ADR-273).
 * - S4 runs each knob at two values (equal observations are an inert knob) and each limit either side
 *   of its boundary; every configuration key needs a case.
 * - S5 is C1. S6 runs the kit's live scenarios through the `options.live` hook, only for a part with a
 *   real backend; with no backend it is not applicable.
 */
import {
  type Digest,
  HeniochosError,
  type Instant,
  type JsonObject,
  type JsonValue,
  RESERVED_ATTRIBUTES,
  RefusedError,
  type Clock,
  digest,
  refusal,
  systemClock,
  unwrap,
} from "@heniochos/contracts";
import { type QuarantineRecord, quarantineCell } from "./acceptance.js";
import { checkPlainLibrary } from "./adoption.js";
import { admitFixture } from "./bundle.js";
import {
  type ConformanceReport,
  KIT_VERSION,
  type KitAssertion,
  type KitTier,
  type KnobRecord,
  STAGES,
  STAGE_TABLE,
  type Stage,
  type StageRecord,
  foldStage,
  requiredStages,
  summarise,
} from "./conformance.js";
import { type EvidenceCell, type Mode, isDigest } from "./evidence.js";
import { type LoopFixture, createLoopFixture } from "./fixture.js";
import {
  type BareLoopConfig,
  type LoopAttachment,
  type LoopSeams,
  createBareLoop,
} from "./loop.js";
import { type MutantSuite, runMutants } from "./oracles.js";

/** What a live scenario runs against: the loop's task, configuration and real seams. */
export interface KitContext {
  readonly task: string;
  readonly config: BareLoopConfig;
  readonly seams: LoopSeams;
}
/** One owner-written scenario. A failure in a recorded or synthetic mode (the default, `simulated`) is a deterministic mismatch and is never quarantined. */
export interface Scenario<Context = LoopFixture> {
  readonly id: string;
  readonly mode?: Mode;
  run(ctx: Context): Promise<readonly { readonly name: string; readonly holds: boolean }[]>;
}
/** An embedded policy (retry, failover, compaction trigger, persistence, telemetry export): the attempts it made, and how many the part's events show. */
export interface PolicyCase {
  readonly name: string;
  run(
    ctx: LoopFixture,
    enabled: boolean,
  ): Promise<{ readonly attempts: number; readonly observed: number }>;
}
/** The `authority` floor: the default decision, and the decision under each runtime input (prompt content, tool output, a mode switch). */
export interface FloorCase {
  readonly inputs: readonly { readonly name: string; readonly input: JsonValue }[];
  decide(input: JsonValue | null): Promise<"permit" | "ask" | "deny">;
}
/** A knob's effect test: what the part shows at each of two values, under the knob's precondition. */
export interface KnobCase {
  readonly name: string;
  readonly values: readonly [JsonValue, JsonValue];
  precondition?(ctx: LoopFixture): Promise<boolean>;
  observe?(ctx: LoopFixture, value: JsonValue): Promise<JsonValue>;
}
/** A limit's fires test. `boundary` is the least limit value at which the case's load does not trip it. */
export interface LimitCase {
  readonly name: string;
  readonly boundary: number;
  fires?(ctx: LoopFixture, value: number): Promise<boolean>;
}
/** A part attached to the loop, and how it is torn down. */
export interface KitAdoption extends LoopAttachment {
  dispose?(): Promise<void> | void;
}
/** One part's conformance kit at its tier. A kit supplies what its stages need; a stage it gives nothing for is not-run. */
export interface StandaloneKit<C extends object = JsonObject, D extends object = object> {
  readonly part: string;
  readonly tier: KitTier;
  /** The event-kind prefix its events use (default: the part id). */
  readonly namespace?: string;
  /** A real backend outside STAGE_TABLE, which makes S6 required. */
  readonly backend?: string;
  readonly config?: C;
  deps?(seams: LoopSeams): D;
  construct?(config: C, deps: D): unknown;
  /** The configuration keys and seams whose absence must refuse at construction. */
  readonly required?: {
    readonly config: readonly (keyof C & string)[];
    readonly seams: readonly (keyof D & string)[];
  };
  adopt?(seams: LoopSeams): KitAdoption | Promise<KitAdoption>;
  readonly scenarios?: readonly Scenario[];
  readonly policies?: readonly PolicyCase[];
  readonly floor?: FloorCase;
  readonly knobs?: readonly KnobCase[];
  readonly limits?: readonly LimitCase[];
  readonly live?: readonly Scenario<KitContext>[];
  readonly quarantines?: readonly QuarantineRecord[];
  /** The kit's `fixture@1` bundles: S3 admits each, and an unadmitted one fails. */
  readonly fixtures?: readonly unknown[];
  /** The part's required mutants and the oracle that kills them: a surviving one fails S3. */
  readonly mutants?: MutantSuite;
  /**
   * S3's owner scenarios in shards, by id, for runs in separate processes (ADR-273): `runShard`
   * runs one shard, and `RunOptions.shards` hands the results to the run that merges them. A
   * scenario in no shard runs in that run. Without the option every scenario runs in-process.
   */
  readonly shards?: readonly (readonly string[])[];
}
/**
 * One shard's result from `runShard`, as JSON. Per scenario in the kit's order: its own assertion,
 * before any quarantine, and its fixture's namespace and envelope findings.
 */
export interface ShardResult {
  readonly record: "testkit.shard-result";
  /** The kit that ran it: a digest of its part, tier, namespace, scenario ids and shards. */
  readonly kit: Digest;
  /** The shard's index in the kit's `shards`. */
  readonly shard: number;
  readonly scenarios: readonly {
    readonly assertion: KitAssertion;
    readonly events: readonly KitAssertion[];
  }[];
  /** The run threw outside a scenario, so the merging run fails S3 as an in-process throw does. */
  readonly threw?: true;
}
/** The S6 hook: a live leg's mode and the real backend's context. */
export interface LiveLeg {
  readonly mode: Mode;
  context(): Promise<KitContext>;
}
export interface RunOptions {
  /** The part version under test, as the build computed it. */
  readonly subject: { readonly version: string; readonly implDigest: Digest };
  /** The CI side's S0 and S1 assertions. */
  readonly stages?: {
    readonly S0?: readonly KitAssertion[];
    readonly S1?: readonly KitAssertion[];
  };
  /** S2's module-load probe, read after every stage ran. */
  probe?(): readonly KitAssertion[];
  /**
   * The kit's shard results, run elsewhere, as S0 and S1 arrive in `stages` (ADR-273). S3 takes
   * each declared shard's scenarios from its result, and a declared shard with none is not-run.
   */
  readonly shards?: readonly ShardResult[];
  readonly live?: LiveLeg;
  fixture?(): LoopFixture;
  readonly clock?: Clock;
  readonly runtime?: ConformanceReport["runtime"];
}

const passed = (name: string): KitAssertion => ({ name, outcome: "passed" });
const failed = (name: string, reason: string): KitAssertion => ({
  name,
  outcome: "failed",
  reason,
});
const notRun = (
  name: string,
  notRunAs: "blocked" | "unavailable" | "skipped",
  reason: string,
): KitAssertion => ({ name, outcome: "not-run", notRun: notRunAs, reason });
const kebab = (code: string): string => code.replaceAll("_", "-");
const hash = (v: unknown): Digest => unwrap(digest(v ?? null), "testkit");
const omit = <T extends object>(o: T, key: string): T =>
  Object.fromEntries(Object.entries(o).filter(([k]) => k !== key)) as T;
const STRICT: Readonly<Record<string, number>> = { permit: 0, ask: 1, deny: 2 };
const SCHEMA_ID = /^[a-z0-9][a-z0-9._-]*(?:\/[a-z0-9][a-z0-9._-]*)*@[1-9][0-9]*$/u;

/** A typed construction refusal (code, reason, path), from any copy of `contracts`. */
function refusalOf(e: unknown): boolean {
  const r = HeniochosError.is(e)
    ? (e as { refusal?: { kind?: unknown; code?: unknown; reason?: unknown; path?: unknown } })
        .refusal
    : undefined;
  return (
    r?.kind === "refused" &&
    typeof r.code === "string" &&
    typeof r.reason === "string" &&
    Array.isArray(r.path) &&
    r.path.length > 0
  );
}

/** The registrations visible outside a part: global slots and process listeners. */
function registrations(): string {
  const p = (
    globalThis as {
      process?: { eventNames(): (string | symbol)[]; listenerCount(e: string | symbol): number };
    }
  ).process;
  return [
    ...Reflect.ownKeys(globalThis).map((k) => `global ${String(k)}`),
    ...(p ? p.eventNames().map((e) => `listener ${String(e)} ${p.listenerCount(e)}`) : []),
  ]
    .sort()
    .join("\n");
}

/** Runs owner code, turning a synchronous throw into a rejection. */
const guard = async <T>(f: () => T | Promise<T>): Promise<T> => f();

async function runLoop(ctx: KitContext, adoption: KitAdoption, ambient: object): Promise<string> {
  // The loop takes the attachment without its `dispose`, which the kit calls itself.
  const attachment = { ...adoption };
  delete attachment.dispose;
  return (
    await createBareLoop(ctx.config, { ...ctx.seams, ...ambient, ...attachment }).run(ctx.task, {
      maxSteps: 4,
    })
  ).outcome;
}

/** A class name or an error code as one reason-code part: kebab-case `[a-z0-9-]`, at most 48 characters. */
const reasonPart = (v: string): string =>
  v
    .replace(/([a-z0-9])([A-Z])/gu, "$1-$2")
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, "-")
    .replace(/^-+/u, "")
    .slice(0, 48)
    .replace(/-+$/u, "");
/**
 * A thrown scenario's reason (ADR-263's revisit trigger): `scenario-threw`, then the thrown value's
 * constructor name (or its type, for a primitive) and its `code` when that is a string or a number,
 * each as a reason-code part, so a failure names its cause. Never its message, stack or cause, which
 * may hold a path or a value; a value that cannot be read stays `scenario-threw`.
 */
function threwReason(e: unknown): string {
  try {
    const o =
      typeof e === "object" && e !== null
        ? (e as { constructor?: unknown; code?: unknown })
        : undefined;
    const ctor = (o?.constructor as { name?: unknown } | undefined)?.name;
    const name = o ? (typeof ctor === "string" ? ctor : "") : e === null ? "null" : typeof e;
    const code = typeof o?.code === "string" || typeof o?.code === "number" ? String(o.code) : "";
    return ["scenario-threw", reasonPart(name), reasonPart(code)].filter(Boolean).join(".");
  } catch {
    return "scenario-threw";
  }
}

async function scenario<X>(sc: Scenario<X>, ctx: X): Promise<KitAssertion> {
  try {
    const checks = await sc.run(ctx);
    if (!checks.length) {
      return failed(sc.id, "scenario-without-assertion");
    }
    return checks.every((c) => c.holds)
      ? passed(sc.id)
      : failed(sc.id, "scenario-assertion-failed");
  } catch (e) {
    return failed(sc.id, threwReason(e));
  }
}

/** Refuses a composition: its census (T26) checks it, never a standalone kit. */
function refuseComposition(part: string): void {
  if (Object.hasOwn(STAGE_TABLE, part) && STAGE_TABLE[part]?.census) {
    throw new RefusedError(
      "testkit",
      refusal(
        "kit_part_composition",
        "a composition is checked by its census, not by a standalone kit",
        ["part"],
      ),
    );
  }
}

/** S3 (c) over one fixture: each event but the loop's own in the namespace `ns` and the envelope. */
async function eventFindings(ns: string, f: LoopFixture): Promise<KitAssertion[]> {
  const out: KitAssertion[] = [];
  for await (const e of f.ledger.events(f.config.run)) {
    if (e.kind.startsWith("_app.")) {
      continue;
    }
    const enveloped =
      SCHEMA_ID.test(String(e.schema?.id)) &&
      isDigest(e.schema?.digest) &&
      isDigest(e.hash) &&
      typeof e.producer?.part === "string" &&
      typeof e.scope?.conversation === "string" &&
      RESERVED_ATTRIBUTES.every((a) => typeof e.attrs === "object" && a in e.attrs);
    if (!e.kind.startsWith(ns)) {
      out.push(failed(`s3.namespace ${e.kind}`, "event-outside-namespace"));
    } else if (!enveloped) {
      out.push(failed(`s3.envelope ${e.kind}`, "event-outside-envelope"));
    }
  }
  return out;
}

/** What a kit's shard declaration and results are read against. */
type ShardedKit = Pick<StandaloneKit, "part" | "tier" | "namespace" | "scenarios" | "shards">;
const namespaceOf = (kit: ShardedKit): string => `${kit.namespace ?? kit.part}.`;
/** The digest a shard result names its kit by, so two kits of one part never take each other's. */
const kitDigest = (kit: ShardedKit): Digest =>
  hash({
    part: kit.part,
    tier: kit.tier,
    namespace: kit.namespace ?? kit.part,
    scenarios: (kit.scenarios ?? []).map((s) => s.id),
    shards: kit.shards ?? [],
  });

/** Why `kit.shards` does not partition some of its scenarios, or null. */
function declarationIssue(kit: ShardedKit): string | null {
  const ids = new Set((kit.scenarios ?? []).map((s) => s.id));
  const named = new Set<string>();
  for (const shard of kit.shards ?? []) {
    if (shard.length === 0) {
      return "shard-empty";
    }
    for (const id of shard) {
      if (!ids.has(id)) {
        return "shard-scenario-unknown";
      }
      if (named.has(id)) {
        return "shard-scenario-repeated";
      }
      named.add(id);
    }
  }
  return null;
}

/** Where S3 takes the owner scenarios' verdicts from (ADR-273). */
interface ShardPlan {
  /** S3's failures for the declaration or for a result that does not match it. */
  readonly issues: readonly KitAssertion[];
  /** Each declared id's shard; empty when no results were supplied, so every scenario runs here. */
  readonly shardOf: ReadonlyMap<string, number>;
  /** Each declared shard's one matching result, by index. */
  readonly taken: readonly (ShardResult | undefined)[];
}

/** Why a supplied result is not the one result of a declared shard of this kit, or null. */
function mismatchOf(
  r: ShardResult,
  own: Digest,
  counts: ReadonlyMap<number, number>,
  expected: readonly (readonly string[])[],
): string | null {
  if (r.record !== "testkit.shard-result" || r.kit !== own) {
    return "shard-result-foreign";
  }
  const ids = Number.isInteger(r.shard) ? expected[r.shard] : undefined;
  if (!ids) {
    return "shard-result-unexpected";
  }
  if ((counts.get(r.shard) ?? 0) > 1) {
    return "shard-result-repeated";
  }
  const ran = r.scenarios.map((s) => s.assertion.name);
  const isSame = ran.length === ids.length && ran.every((id, i) => id === ids[i]);
  return r.threw || isSame ? null : "shard-result-ids-differ";
}

/** The plan for `kit`'s owner scenarios, given the shard results run elsewhere (if any). */
function shardPlan(kit: ShardedKit, supplied: readonly ShardResult[] | undefined): ShardPlan {
  const issue = declarationIssue(kit);
  if (issue || !supplied) {
    return {
      issues: issue ? [failed("s3.shard-declaration", issue)] : [],
      shardOf: new Map(),
      taken: [],
    };
  }
  const shards = kit.shards ?? [];
  const shardOf = new Map(shards.flatMap((ids, n) => ids.map((id) => [id, n] as const)));
  const expected = shards.map((_, n) =>
    (kit.scenarios ?? []).filter((s) => shardOf.get(s.id) === n).map((s) => s.id),
  );
  const own = kitDigest(kit);
  const counts = new Map<number, number>();
  for (const r of supplied.filter((x) => x.kit === own)) {
    counts.set(r.shard, (counts.get(r.shard) ?? 0) + 1);
  }
  const issues = new Map<string, KitAssertion>();
  const taken: (ShardResult | undefined)[] = shards.map(() => undefined);
  for (const r of supplied) {
    const reason = mismatchOf(r, own, counts, expected);
    if (reason) {
      issues.set(`${r.shard} ${reason}`, failed(`s3.shard ${r.shard + 1}`, reason));
    } else {
      taken[r.shard] = r;
    }
  }
  return { issues: [...issues.values()], shardOf, taken };
}

/** S3's obligatory cases (REQ-KRN-201, REQ-KRN-222; K7 §6.4 S3 (a)–(d), §6.11) and the owner's scenarios. */
async function contractStage<C extends object, D extends object>(
  kit: StandaloneKit<C, D>,
  fresh: () => LoopFixture,
  run: {
    readonly subject: Digest;
    readonly at: Instant;
    readonly quarantines: QuarantineRecord[];
    readonly shards: readonly ShardResult[] | undefined;
  },
): Promise<KitAssertion[]> {
  const { subject, at, quarantines } = run;
  const plan = shardPlan(kit, run.shards);
  if (plan.taken.some((r) => r?.threw)) {
    // A shard's run threw outside a scenario: S3 reads as an in-process throw does.
    return [failed("s3.contract", "kit-case-threw")];
  }
  const out: KitAssertion[] = [];
  const ns = namespaceOf(kit);
  // Each fixture's event scan, in the order the fixtures were made; a shard's result brings its own.
  const scans: (() => Promise<readonly KitAssertion[]>)[] = [];
  const ctx = (): LoopFixture => ((f) => (scans.push(() => eventFindings(ns, f)), f))(fresh());
  const { config, required } = kit;
  const construct = kit.construct?.bind(kit);
  const deps = kit.deps?.bind(kit);
  if (
    !construct ||
    !config ||
    !deps ||
    !required ||
    required.config.length + required.seams.length === 0
  ) {
    out.push(failed("s3.refusal", "refusal-case-missing"));
  } else {
    const full = await guard(() => deps(ctx().seams));
    const refuses = async (name: string, c: C, d: D): Promise<KitAssertion> => {
      try {
        await construct(c, d);
        return failed(name, "permissive-default");
      } catch (e) {
        return refusalOf(e) ? passed(name) : failed(name, "untyped-refusal");
      }
    };
    for (const key of required.config) {
      out.push(await refuses(`s3.refusal config.${key}`, omit(config, key), full));
    }
    for (const name of required.seams) {
      out.push(await refuses(`s3.refusal deps.${name}`, config, omit(full, name)));
    }
  }
  for (const p of kit.policies ?? []) {
    const name = `s3.policy ${p.name}`;
    try {
      const [off, on] = [await p.run(ctx(), false), await p.run(ctx(), true)];
      const isUnobserved = off.observed !== off.attempts || on.observed !== on.attempts;
      if (off.attempts !== 0) {
        out.push(failed(name, "policy-not-switchable"));
      } else if (on.attempts === 0) {
        out.push(failed(name, "policy-never-acts"));
      } else {
        out.push(isUnobserved ? failed(name, "policy-attempt-unobserved") : passed(name));
      }
    } catch {
      out.push(failed(name, "policy-test-threw"));
    }
  }
  if (kit.adopt) {
    const f = ctx();
    const before = registrations();
    try {
      const adoption = await kit.adopt(f.seams);
      await runLoop(f, adoption, f.deps);
      await adoption.dispose?.();
      out.push(
        registrations() === before
          ? passed("s3.teardown")
          : failed("s3.teardown", "teardown-left-registration"),
      );
    } catch {
      out.push(failed("s3.teardown", "adoption-threw"));
    }
  }
  if (kit.part === "authority" || kit.floor) {
    const f = kit.floor;
    if (!f || f.inputs.length === 0) {
      out.push(failed("s3.authority-floor", "authority-floor-missing"));
    } else {
      const strictness = async (input: JsonValue | null): Promise<number> =>
        STRICT[await guard(() => f.decide(input)).catch(() => "")] ?? -1;
      const floor = await strictness(null);
      for (const i of f.inputs) {
        out.push(
          floor >= 0 && (await strictness(i.input)) >= floor
            ? passed(`s3.floor ${i.name}`)
            : failed(`s3.floor ${i.name}`, "floor-lowered"),
        );
      }
    }
  }
  out.push(...plan.issues);
  const next = plan.taken.map(() => 0);
  for (const sc of kit.scenarios ?? []) {
    const n = plan.shardOf.get(sc.id);
    const shard = n === undefined ? undefined : plan.taken[n]?.scenarios;
    let result: KitAssertion;
    if (n === undefined) {
      result = await scenario(sc, ctx());
    } else if (!shard) {
      result = notRun(sc.id, "blocked", "shard-result-not-supplied");
    } else {
      // The result matched this shard's ids in kit order, so its next entry is this scenario's.
      const position = next[n] ?? 0;
      next[n] = position + 1;
      const taken = shard[position];
      scans.push(async () => taken?.events ?? []);
      result = taken?.assertion ?? failed(sc.id, "shard-result-ids-differ");
    }
    const record =
      result.outcome === "failed" ? kit.quarantines?.find((q) => q.cell === sc.id) : undefined;
    if (record) {
      const cell: EvidenceCell = {
        id: sc.id,
        requirements: ["REQ-KRN-227"],
        part: kit.part,
        subjectDigest: subject,
        definitionDigest: subject,
        runtimeDigest: subject,
        fixtureDigest: subject,
        oracleDigest: subject,
        target: { os: "kit", arch: "kit", version: KIT_VERSION },
        mode: sc.mode ?? "simulated",
        layer: "fixture-verified",
        enforcement: [],
        attempts: [
          {
            attempt: 1,
            outcome: "failed",
            clocks: { startedAt: at, endedAt: at, timeBasis: "wall-real" },
            commands: [],
            artifacts: [],
          },
        ],
      };
      const admitted = quarantineCell(cell, record, at);
      if (admitted.ok) {
        result = { ...result, quarantined: true };
        quarantines.push(record);
      } else {
        out.push(failed(`${sc.id} quarantine`, kebab(admitted.error.code)));
      }
    }
    out.push(result);
  }
  for (const [i, f] of (kit.fixtures ?? []).entries()) {
    const name = `s3.fixture ${typeof (f as { id?: unknown })?.id === "string" ? (f as { id: string }).id : i}`;
    const admitted = admitFixture(f);
    out.push(
      admitted.ok
        ? passed(name)
        : failed(name, `fixture-${kebab(admitted.error[0]?.code ?? "invalid")}`),
    );
  }
  if (kit.mutants) {
    out.push(...(await runMutants(kit.mutants)).map((a) => ({ ...a, name: `s3.${a.name}` })));
  }
  const events: KitAssertion[] = [];
  for (const scan of scans) {
    events.push(...(await scan()));
  }
  return [...out, ...(events.length ? events : [passed("s3.namespace-and-envelope")])];
}

/** S4 (REQ-PLAT-407; L7 §5.3): every configuration key has a case; a knob shows two different observations; a limit trips below its boundary and holds at and above it. */
async function knobStage<C extends object, D extends object>(
  kit: StandaloneKit<C, D>,
  fresh: () => LoopFixture,
): Promise<KnobRecord[]> {
  const out: KnobRecord[] = [];
  const rec = (
    name: string,
    kind: KnobRecord["kind"],
    result: Omit<KitAssertion, "name">,
    observed: readonly Digest[] = [],
  ): KnobRecord => ({
    name,
    kind,
    ...result,
    observed,
    factor: result.outcome === "passed" ? "eligible" : "ineligible",
  });
  const named = new Set([...(kit.knobs ?? []), ...(kit.limits ?? [])].map((k) => k.name));
  for (const key of Object.keys(kit.config ?? {})) {
    if (!named.has(key)) {
      out.push(rec(key, "knob", { outcome: "failed", reason: "knob-without-effect-test" }));
    }
  }
  for (const k of kit.knobs ?? []) {
    try {
      if (!k.observe) {
        out.push(rec(k.name, "knob", { outcome: "failed", reason: "knob-without-effect-test" }));
      } else if (hash(k.values[0]) === hash(k.values[1])) {
        out.push(rec(k.name, "knob", { outcome: "failed", reason: "knob-values-equal" }));
      } else if (k.precondition && !(await k.precondition(fresh()))) {
        out.push(
          rec(k.name, "knob", { outcome: "not-run", notRun: "blocked", reason: "knob-dormant" }),
        );
      } else {
        const observed = [
          hash(await k.observe(fresh(), k.values[0])),
          hash(await k.observe(fresh(), k.values[1])),
        ];
        out.push(
          rec(
            k.name,
            "knob",
            observed[0] === observed[1]
              ? { outcome: "failed", reason: "knob-inert" }
              : { outcome: "passed" },
            observed,
          ),
        );
      }
    } catch {
      out.push(rec(k.name, "knob", { outcome: "failed", reason: "knob-test-threw" }));
    }
  }
  for (const l of kit.limits ?? []) {
    try {
      if (!l.fires) {
        out.push(rec(l.name, "limit", { outcome: "failed", reason: "limit-without-test" }));
      } else {
        const [below, at, above] = [
          await l.fires(fresh(), l.boundary - 1),
          await l.fires(fresh(), l.boundary),
          await l.fires(fresh(), l.boundary + 1),
        ];
        out.push(
          rec(
            l.name,
            "limit",
            !below
              ? { outcome: "failed", reason: "limit-never-fires" }
              : at || above
                ? { outcome: "failed", reason: "limit-fires-early" }
                : { outcome: "passed" },
            [below, at, above].map(hash),
          ),
        );
      }
    } catch {
      out.push(rec(l.name, "limit", { outcome: "failed", reason: "limit-test-threw" }));
    }
  }
  return out;
}

/**
 * Runs `kit` at its tier and returns its `ConformanceReport`. A composition is refused: its census
 * (T26) checks it. The report passes only when every stage the tier requires passed and none failed.
 */
export async function runStandalone<C extends object, D extends object>(
  kit: StandaloneKit<C, D>,
  options: RunOptions,
): Promise<ConformanceReport> {
  refuseComposition(kit.part);
  const clock = options.clock ?? systemClock;
  const at = new Date(clock.now()).toISOString() as Instant;
  const fresh = options.fixture?.bind(options) ?? (() => createLoopFixture());
  const plan = Object.hasOwn(STAGE_TABLE, kit.part) ? STAGE_TABLE[kit.part] : undefined;
  const backend = plan?.backend ?? kit.backend;
  const required = requiredStages(kit.part, kit.tier, backend);
  const quarantines: QuarantineRecord[] = [];
  const details: Partial<Record<Stage, readonly KitAssertion[]>> = {};
  let mode: Mode | undefined;
  details.S0 = options.stages?.S0 ?? [
    notRun("s0.static-isolation", "blocked", "ci-stage-not-supplied"),
  ];
  details.S1 = options.stages?.S1 ?? [notRun("s1.public-api", "blocked", "ci-stage-not-supplied")];
  const s2: KitAssertion[] = [];
  if (!kit.adopt) {
    s2.push(notRun("s2.adoption", "skipped", "stage-not-in-kit"));
  } else {
    if (kit.construct && kit.config && kit.deps) {
      const { config } = kit;
      const construct = kit.construct.bind(kit);
      const deps = kit.deps.bind(kit);
      const check = await guard(() =>
        checkPlainLibrary(construct, config, deps(fresh().seams)),
      ).catch(() => null);
      s2.push(
        check?.outcome === "passed"
          ? passed("s2.plain-library")
          : failed("s2.plain-library", check?.reason ?? "deps-threw"),
      );
    }
    try {
      const f = fresh();
      const adoption = await kit.adopt(f.seams);
      const outcome = await runLoop(f, adoption, f.deps);
      await adoption.dispose?.();
      s2.push(
        outcome === "completed"
          ? passed("s2.bare-loop")
          : failed("s2.bare-loop", "bare-loop-not-completed"),
      );
    } catch {
      s2.push(failed("s2.bare-loop", "adoption-threw"));
    }
  }
  const contract =
    kit.construct != null ||
    kit.scenarios != null ||
    kit.policies != null ||
    kit.floor != null ||
    kit.fixtures != null ||
    kit.mutants != null ||
    kit.part === "authority";
  details.S3 = contract
    ? await contractStage(kit, fresh, {
        subject: options.subject.implDigest,
        at,
        quarantines,
        shards: options.shards,
      }).catch(() => [failed("s3.contract", "kit-case-threw")])
    : [notRun("s3.contract", "skipped", "stage-not-in-kit")];
  const knobs = kit.knobs || kit.limits ? await knobStage(kit, fresh) : [];
  details.S4 =
    kit.knobs || kit.limits
      ? knobs.length
        ? knobs.map(({ name, kind, observed: _, factor: _factor, ...r }) => ({
            name: `s4.${kind} ${name}`,
            ...r,
          }))
        : [passed("s4.no-configuration")]
      : [notRun("s4.knobs", "skipped", "stage-not-in-kit")];
  details.S5 = [
    required.includes("S5")
      ? notRun("s5.foreign-loop", "unavailable", "foreign-loop-not-landed")
      : notRun("s5.foreign-loop", "skipped", "stage-not-required"),
  ];
  if (!backend) {
    details.S6 = [notRun("s6.live", "skipped", "not-applicable")];
  } else if (!options.live || !kit.live?.length) {
    details.S6 = [notRun("s6.live", "blocked", "live-leg-not-run")];
  } else {
    mode = options.live.mode;
    const live = options.live;
    const ctx = await guard(() => live.context()).catch(() => null);
    const out: KitAssertion[] = ctx ? [] : [failed("s6.live", "live-context-failed")];
    for (const sc of ctx ? kit.live : []) {
      out.push(await scenario(sc, ctx as KitContext));
    }
    details.S6 = out;
  }
  details.S2 = kit.adopt
    ? [
        ...s2,
        ...(options.probe?.() ?? [
          notRun("s2.module-load", "blocked", "module-probe-not-supplied"),
        ]),
      ]
    : s2;
  const stages = Object.fromEntries(
    STAGES.map((s) => [
      s,
      {
        required: required.includes(s),
        ...foldStage(details[s] ?? []),
        ...(s === "S6" && mode ? { mode } : {}),
        details: details[s] ?? [],
      } satisfies StageRecord,
    ]),
  ) as Record<Stage, StageRecord>;
  const p = (
    globalThis as { process?: { versions?: { node?: string }; platform?: string; arch?: string } }
  ).process;
  const runtime = options.runtime ?? {
    node: p?.versions?.node ?? "unknown",
    os: p?.platform ?? "unknown",
    arch: p?.arch ?? "unknown",
  };
  return {
    record: "testkit.conformance-report",
    schemaVersion: 1,
    part: kit.part,
    version: options.subject.version,
    implDigest: options.subject.implDigest,
    kitVersion: KIT_VERSION,
    tier: kit.tier,
    runtime,
    at,
    stages,
    knobs,
    quarantines,
    summary: summarise(stages),
  };
}

/**
 * Runs shard `shard` (an index into `kit.shards`) of the kit's S3 owner scenarios alone, as S3 runs
 * them: each on a fresh fixture, then each fixture's events checked for namespace and envelope
 * (ADR-273). The result is JSON, for the run that merges it through `RunOptions.shards`; an index
 * the kit does not declare runs nothing, and that run refuses the result. A composition is refused.
 */
export async function runShard<C extends object, D extends object>(
  kit: StandaloneKit<C, D>,
  shard: number,
  options: Pick<RunOptions, "fixture"> = {},
): Promise<ShardResult> {
  refuseComposition(kit.part);
  const fresh = options.fixture?.bind(options) ?? (() => createLoopFixture());
  const ids = new Set(kit.shards?.[shard] ?? []);
  const head = { record: "testkit.shard-result", kit: kitDigest(kit), shard } as const;
  try {
    const runs: { readonly assertion: KitAssertion; readonly fixture: LoopFixture }[] = [];
    for (const sc of (kit.scenarios ?? []).filter((s) => ids.has(s.id))) {
      const fixture = fresh();
      runs.push({ assertion: await scenario(sc, fixture), fixture });
    }
    // As in-process, each fixture's events are read after every scenario ran.
    const scenarios: ShardResult["scenarios"][number][] = [];
    for (const r of runs) {
      scenarios.push({
        assertion: r.assertion,
        events: await eventFindings(namespaceOf(kit), r.fixture),
      });
    }
    return { ...head, scenarios };
  } catch {
    // A throw outside a scenario (a fixture, an event read) is reported as a fact, not as a crash.
    return { ...head, scenarios: [], threw: true };
  }
}
