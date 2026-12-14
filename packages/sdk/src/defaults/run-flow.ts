/**
 * The composed run's flow facts and its secret-use check (T94l.1 deliverables 1 and 3; D-T70-8's
 * flow-fact, segment and decider-path clauses; REQ-DX-110 as a part; ADR-326), assembly code over
 * `authority`'s exports. Built in `buildRun`, so a start and a resume both bind it:
 * - one `createFlowFacts` per run. Its sink appends through the handed writer (or a takeover's), under
 *   producer `authority`; its label store seals each label as captured content through the run's content
 *   writer, so `authority` holds no key; its generations reader's `current` is the run's decision
 *   context's tuple, and a source's `edge` is its own tuple at the store's epoch and the identity's
 *   generations, never the run's grants or writer, or `erased` once its erasure scope is erased;
 * - at each request, once the recorder names its call and attempt: each held chunk's segment is bound
 *   once per ref and chunk by the source table, then one `flow.context.bound` over its stored body joins
 *   the segment facts no earlier context of this flow joined (its first one again when none is new; a
 *   resume's new flow joins them all once), its prior the run's previous context fact, which joins the
 *   rest (FIX.6; ADR-391), before `model.call.requested` commits; a refusal is the request's and marks
 *   nothing joined, so a request whose facts are refused is never sent;
 * - the decider's secret-use check: `checkSecretUse` over the permit's authorization, a request fact
 *   derived (`arguments`) from the run's latest context fact over the miss's stored arguments, and no
 *   export decision, since no plaintext export exists until T94o. Each verdict is kept with its failed
 *   predicates and code.
 * - the model route's request check (T94n.4c; ADR-351): `checkSecretUse`'s request form over the
 *   consulting call's own context fact, never the latest, verified by the run's request decisions.
 * - a resume's rebind (T94n.1; ADR-336), before its first request: the run's committed flow records, in
 *   record order, are re-admitted through the binder. A root is bound from its sealed label, keeping its
 *   source, readers and provenance, then recovered at current generations, which refuses an erased source
 *   `source_erased`; each derivation and context is derived again over its re-admitted inputs. The facts
 *   seed `latest`, each call's fact and the once-bound table, whose keys the records do not hold: a
 *   segment's re-admitted fact is held by its row and content, and its key takes it at its first request.
 */
import {
  type ContentRef,
  type EventEnvelope,
  type Refusal,
  type Result,
  type RunRef,
  type StoreScope,
  type StreamRef,
  canonicalize,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  DecisionPoint,
  ErasureScopeRef,
  FlowLabel,
  GenerationTuple,
  RequestAuthorization,
} from "@heniochos/contracts/authority";
import { FLOW_LIMITS } from "@heniochos/contracts/authority";
import type { AssemblySegment, InstructionSet } from "@heniochos/contracts/harness";
import {
  type AdmittedSource,
  type ContentReleaseAuthority,
  type FlowFact,
  type FlowFacts,
  type FlowTransform,
  type GenerationReader,
  type LabelStore,
  type RequestDecisions,
  type RequestExact,
  checkSecretUse,
  createFlowFacts,
  isImmutableContent,
  sourceIntegrity,
} from "@heniochos/authority";
import { type Chunk, REQUESTED_WITH_ASSEMBLY } from "@heniochos/context";
import type { SecretUseDeciderDeps } from "@heniochos/egress";
import {
  type LedgerStreamReader,
  type LedgerWriter,
  foldSystem,
  scopeKey,
  systemStream,
} from "@heniochos/ledger";
import { MCP_SUMMARY } from "./run-mcp.js";

const utf8 = (s: string) => new TextEncoder().encode(s);
/** The test-only seam on a run's flow facts and secret-use check (ADR-326); production binds none. */
export interface FlowProbe {
  readonly labels?: (store: LabelStore) => LabelStore;
  readonly generations?: (reader: GenerationReader) => GenerationReader;
  /** The fact the check is given in place of the one minted for the miss. */
  readonly request?: (minted: FlowFact) => unknown;
  /** The store's content read, through which an instruction file's label is read. */
  readonly content?: (
    read: RunFlowInputs["reader"]["content"],
  ) => RunFlowInputs["reader"]["content"];
  /** The captured items the check's request carries in plaintext: none at C0. */
  readonly exports?: () => readonly ContentRef[];
  /** Given the run's flow once it is built. */
  readonly observe?: (flow: RunFlow) => void;
}
export interface RunFlowInputs {
  readonly run: RunRef;
  readonly scope: StoreScope;
  readonly reader: Pick<LedgerStreamReader, "stream" | "content">;
  /** The writer the header hands over, or a resume's taken-over one. */
  readonly writer: () => LedgerWriter | undefined;
  /** The run's decision context's generations, current at the call. */
  readonly generation: () => GenerationTuple;
  /** The run's bound instruction set, whose items name their committed labels. */
  readonly instructions: () => InstructionSet | undefined;
  readonly probe?: FlowProbe;
  /**
   * T70's release, whose `covers` the secret-use check's flow predicate takes: the engine's for a run it
   * starts or resumes (T94n.9a; ADR-364); otherwise it covers nothing.
   */
  readonly releases?: Pick<ContentReleaseAuthority, "covers">;
}
/**
 * One check of the decider's secret use, an effect's or a model request's by its call and attempt
 * (T94n.4c; ADR-351): where a failed check's predicates and code show (ADR-326).
 */
export type CheckedUse = (
  { readonly effect: number } | { readonly call: number; readonly attempt: number }
) & {
  readonly verdict: "permit" | "deny";
  readonly failed: readonly string[];
  readonly code?: string;
};
/** A model request's secret use at its consult (T94n.4c; ADR-351), the subject and the route the consult's own. */
export interface RequestUse {
  readonly authorization: RequestAuthorization;
  readonly subject: RequestExact["subject"];
  /** The generations and the instant current at the consult. */
  readonly generation: GenerationTuple;
  readonly at: string;
  readonly route: {
    readonly secret: string;
    readonly destination: string;
    readonly recipient: string;
  };
}
/** The model route's request check: its verdict on one consult's secret use. */
export type RequestCheck = (use: RequestUse) => Promise<{ readonly verdict: "permit" | "deny" }>;
export interface RunFlow {
  readonly facts: FlowFacts;
  /** Binds call `call`'s request: its segments, each ref and chunk once, then its context fact over its stored body. */
  request(
    call: number,
    chunks: readonly Chunk[],
    body: ContentRef,
    lineage: readonly EventEnvelope[],
  ): Promise<Result<FlowFact, Refusal>>;
  /** The decider's secret-use check, over the point's `verify`. */
  check(verify: DecisionPoint["verify"]): SecretUseDeciderDeps["check"];
  /**
   * The model route's request check (T94n.4c; ADR-351): `checkSecretUse`'s request form over the
   * consulting call's own context fact, with the point's `verify` and the request decisions' `verify`.
   */
  requestCheck(
    verify: DecisionPoint["verify"],
    verifyRequest: RequestDecisions["verify"],
  ): RequestCheck;
  /** Each secret-use check so far. */
  checked(): readonly CheckedUse[];
  /** Each covered request: its call, each segment's key (its ref and chunk) and fact in order, its prior, the facts its context names, and that fact. */
  requests(): readonly CoveredRequest[];
  /** A resume's rebind: the run's committed flow facts re-admitted in record order, before its first request. */
  rebind(): Promise<Result<void, Refusal>>;
}
export interface CoveredRequest {
  readonly call: number;
  readonly segments: readonly { readonly key: string; readonly fact: FlowFact }[];
  readonly prior?: FlowFact;
  readonly inputs: readonly FlowFact[];
  readonly fact: FlowFact;
}
/** A segment's row of the source table (ADR-326): an admitted root, or a derivation of the run's own. */
type Row =
  { readonly root: AdmittedSource } | { readonly derived: FlowTransform; readonly call?: number };
const TRUSTED: AdmittedSource = { kind: "package-tool", outputTrust: "trusted" };
const ROOTS: ReadonlyMap<string, AdmittedSource> = new Map([
  ["plan", TRUSTED],
  ["framework", TRUSTED],
  ["notice", TRUSTED],
  ["runtime", { kind: "host-tool", outputTrust: "trusted" }],
  ["verify", { kind: "builtin-tool", outputTrust: "untrusted" }],
  ["participant", { kind: "external" }],
]);
/** A `context.message.appended` item's kind, by its recorded purpose (ADR-322 decision 10 for a skill's body). */
const CONTEXT_ROOTS: ReadonlyMap<string, AdmittedSource> = new Map([
  ["skill_loaded", { kind: "external" }],
  [MCP_SUMMARY, { kind: "mcp-tool" }],
  ["deployment_facts", { kind: "host-tool", outputTrust: "trusted" }],
]);
/**
 * An instruction file's kind, by its committed label's integrity (ADR-319 decision 5): never more trusted
 * than the label. A label that is missing, unreadable or outside S5's levels gives `unknown`.
 */
const LABELLED: ReadonlyMap<unknown, AdmittedSource> = new Map([
  ["endorsed", { kind: "repository" }],
  ["untrusted", { kind: "repository" }],
]);
/** The source table (ADR-326): each segment's admitted source kind, or the run's derivation it is. */
function rowOf(segment: AssemblySegment, event: EventEnvelope | undefined): Row {
  const p = (event?.payload ?? {}) as { readonly purpose?: string; readonly call?: number };
  switch (segment.source) {
    case "principal":
      return { root: { kind: segment.trust === "endorsed" ? "principal" : "principal-quote" } };
    case "tool":
      return {
        root: {
          kind: "builtin-tool",
          outputTrust: segment.trust === "endorsed" ? "trusted" : "untrusted",
        },
      };
    case "model":
      return { derived: "model-output", ...(typeof p.call === "number" ? { call: p.call } : {}) };
    case "compaction":
      return { derived: "compaction" };
    case "context":
      return { root: CONTEXT_ROOTS.get(p.purpose ?? "") ?? { kind: "unknown" } };
    default:
      return { root: ROOTS.get(segment.source) ?? { kind: "unknown" } };
  }
}
/**
 * A segment's key in the once-bound table: its ref and its chunk. One ref names several segments (the
 * surface event's, each tool declaration; the plan's, the system and framework texts), and a ref whose
 * rendering changed since (a placeholder after a redaction) binds its new bytes (ADR-326). The ref is
 * read in canonical form, so a chunk reused from the prior's stored assembly keeps its key (ADR-355).
 */
const keyOf = (c: Chunk) => {
  const ref = canonicalize(c.segment.ref);
  return `${ref.ok ? ref.value : JSON.stringify(c.segment.ref)}|${c.segment.chunk}`;
};
/**
 * A segment's fact as a rebind holds it for the segment's first request: a root by its source kind,
 * integrity, content and provenance; a derivation by its transform and content, a model turn's under its call.
 */
const seedOf = (row: string, call: number | undefined, content: ContentRef, of?: ContentRef) =>
  `${row}|${String(call ?? "")}|${content.digest}|${of?.digest ?? ""}`;
const rootOf = (source: AdmittedSource) => `${source.kind}:${sourceIntegrity(source)}`;
const FLOW_KINDS = ["flow.label.bound", "flow.derivation.recorded", "flow.context.bound"];
/** The derivations a segment's fact can be (`rowOf`). */
const SEGMENT_DERIVATIONS: readonly string[] = ["model-output", "compaction"];
/** The source kinds whose sealed label's integrity is their output trust. */
const TOOL_KINDS: ReadonlySet<string> = new Set(["builtin-tool", "package-tool", "host-tool"]);
type Labeled = { readonly content: ContentRef; readonly label: ContentRef };
const callOf = (row: Row) => ("derived" in row ? (row.call ?? 0) : 0);
const refused = (code: string, reason: string): Result<never, Refusal> =>
  err(refusal(code, reason, ["flow"]));

/** The run's flow facts over its writer and the store. */
export function runFlow(inputs: RunFlowInputs): RunFlow {
  const { run, scope, probe } = inputs;
  const releases = inputs.releases ?? { covers: () => false };
  const writer = (): LedgerWriter => {
    const w = inputs.writer();
    if (!w) {
      throw new RangeError("the run's writer is handed over before any flow fact");
    }
    return w;
  };
  const capture = async (
    bytes: Uint8Array,
    mediaType: string,
    children: readonly ContentRef[] = [],
  ): Promise<ContentRef> => {
    const r = await writer().content.capture({ bytes, mediaType }, { children });
    if (!r.ok) {
      throw new RangeError(r.error.reason);
    }
    return r.value.ref as ContentRef;
  };
  // The store's erased scopes, folded again before each read of a source's currency.
  let erased = foldSystem([]).erased;
  const refresh = async () => {
    const records = [];
    for await (const e of inputs.reader.stream(systemStream(scope))) {
      records.push(e);
    }
    erased = foldSystem(records).erased;
  };
  const generations: GenerationReader = {
    current: () => inputs.generation(),
    edge(source) {
      const p = source.provenance;
      const at = { scope: p.origin, erasureScope: p.erasureScope } as ErasureScopeRef;
      if (erased.has(scopeKey(at, p.epoch))) {
        return "erased";
      }
      const now = inputs.generation();
      return {
        ...source.generation,
        storeEpoch: now.storeEpoch,
        session: now.session,
        principalPolicy: now.principalPolicy,
      };
    },
  };
  const labels: LabelStore = {
    async seal(label: FlowLabel) {
      try {
        // Only the sealed label names its sources' provenance, so each commits as the label's child (ADR-319).
        const from = label.sources.map((s) => s.provenance);
        return ok(await capture(utf8(JSON.stringify(label)), "application/json", from));
      } catch (e) {
        return refused("label_unsealed", e instanceof Error ? e.message : "the label is unsealed");
      }
    },
  };
  const facts = createFlowFacts({
    sink: { append: (group, options) => writer().append(group, options) },
    labels: probe?.labels?.(labels) ?? labels,
    generations: probe?.generations?.(generations) ?? generations,
  });
  // The once-bound table, the provenance records by value, the latest context fact and each call's.
  const bound = new Map<string, FlowFact>();
  const provenances = new Map<string, ContentRef>();
  const byCall = new Map<number, FlowFact>();
  let latest: FlowFact | undefined;
  // The segment facts a committed context of the run's chain joined, directly or composed (ADR-391): each
  // is behind `latest`, so the next context joins it through its prior. A resumed run's flow starts empty.
  const chained = new Set<FlowFact>();
  const checks: CheckedUse[] = [];
  const covered: CoveredRequest[] = [];
  const provenanceOf = async (value: object): Promise<ContentRef> => {
    const key = JSON.stringify(value);
    const known = provenances.get(key);
    if (known) {
      return known;
    }
    const ref = await capture(utf8(key), "application/json");
    provenances.set(key, ref);
    return ref;
  };
  const content = inputs.reader.content.bind(inputs.reader);
  const read = probe?.content?.(content) ?? content;
  /** The kind an instruction file's committed label gives, read through the run's own reader; one item names the ref, or none does. */
  const labelled = async (ref: AssemblySegment["ref"]): Promise<AdmittedSource> => {
    const key = JSON.stringify(ref);
    const named = (inputs.instructions()?.items ?? []).filter(
      (x) => JSON.stringify(x.item.version) === key,
    );
    try {
      const [entry] = named;
      const r = entry && named.length === 1 ? await read(entry.label) : undefined;
      const label: unknown =
        r?.state === "ok" ? JSON.parse(new TextDecoder().decode(r.bytes)) : undefined;
      return (
        LABELLED.get((label as { integrity?: unknown } | undefined)?.integrity) ?? {
          kind: "unknown",
        }
      );
    } catch {
      return { kind: "unknown" };
    }
  };
  // A rebind's re-admitted segment facts, by `seedOf` (T94n.1).
  const seeded = new Map<string, FlowFact>();
  /** One segment's fact: its key's fact if bound, else a rebind's for its row and content, else bound by its row. */
  const segmentFact = async (
    c: Chunk,
    event: EventEnvelope | undefined,
  ): Promise<Result<FlowFact, Refusal>> => {
    const key = keyOf(c);
    const known = bound.get(key);
    if (known) {
      return ok(known);
    }
    const ref = isImmutableContent(c.segment.ref)
      ? (c.segment.ref as ContentRef)
      : await capture(c.bytes, "application/octet-stream");
    const row =
      c.segment.source === "instructions"
        ? { root: await labelled(c.segment.ref) }
        : rowOf(c.segment, event);
    // A model turn derives from its own call's context fact, a summary from the latest one; one with no
    // fact for its parent, in this process or rebound, is an `unknown` root (ADR-326; ADR-336).
    const from =
      "derived" in row && row.derived === "compaction" ? latest : byCall.get(callOf(row));
    const source = "root" in row ? row.root : { kind: "unknown" as const };
    const provenance =
      "derived" in row && from
        ? undefined
        : await provenanceOf({ run: run.run, source: c.segment.source, tier: c.segment.tier });
    const seed = seeded.get(
      "derived" in row && from
        ? seedOf(row.derived, row.derived === "model-output" ? callOf(row) : undefined, ref)
        : seedOf(rootOf(source), undefined, ref, provenance),
    );
    const made = seed
      ? ok(seed)
      : "derived" in row && from
        ? await facts.derive(row.derived, [from], ref)
        : await facts.bind(source, ref, {
            readers: "unknown",
            provenance: provenance as ContentRef,
          });
    if (made.ok) {
      bound.set(key, made.value);
    }
    return made;
  };
  /** The rebind: each committed flow record re-admitted in record order, a fact re-admitted twice taken once. */
  const rebind = async (): Promise<Result<void, Refusal>> => {
    try {
      await refresh();
      const records: EventEnvelope[] = [];
      // Each call by its body's digest: a record at revision 1 names its body; one at revision 2 names its
      // chunk manifest, so its body is the last context fact's before it, which the hook commits first (ADR-355).
      const callAt = new Map<string, number>();
      let body: string | undefined;
      for await (const e of inputs.reader.stream({ kind: "run", ref: run } as StreamRef)) {
        const p = e.payload as {
          readonly call?: number;
          readonly request?: ContentRef;
          readonly derived?: Labeled;
        };
        if (e.kind === "model.call.requested" && p.request && typeof p.call === "number") {
          const at = e.schema.id === REQUESTED_WITH_ASSEMBLY ? body : p.request.digest;
          if (at !== undefined) {
            callAt.set(at, p.call);
          }
          body = undefined;
        } else if (FLOW_KINDS.includes(e.kind)) {
          body = e.kind === "flow.context.bound" ? p.derived?.content.digest : body;
          records.push(e);
        }
      }
      const factOf = new Map<string, FlowFact>();
      const once = new Map<string, FlowFact>();
      const ids = new Map<FlowFact, number>();
      const idOf = (f: FlowFact) => ids.get(f) ?? (ids.set(f, ids.size), ids.size - 1);
      for (const e of records) {
        const p = e.payload as {
          readonly labeled?: Labeled;
          readonly derived?: Labeled;
          readonly inputs?: readonly Labeled[];
          readonly prior?: Labeled;
          readonly source?: AdmittedSource["kind"];
          readonly transform?: FlowTransform;
        };
        const to = (p.labeled ?? p.derived) as Labeled;
        const given = (p.inputs ?? []).map((l) => factOf.get(l.label.digest));
        const prior = p.prior ? factOf.get(p.prior.label.digest) : undefined;
        // A secret-use check's request fact is never an input.
        if (p.transform === "arguments") {
          continue;
        }
        if (!given.every((f) => f !== undefined) || (p.prior && !prior)) {
          return refused("flow_fact_unbound", "a flow record joins a fact no record re-admits");
        }
        const held = given as FlowFact[];
        // An earlier rebind's recovery stands for its input, which this rebind recovered again.
        if (p.transform === "recovery" && held[0]) {
          factOf.set(to.label.digest, held[0]);
          continue;
        }
        let [key, seed] = [`${e.kind}|${p.transform ?? ""}|${held.map(idOf).join(",")}`, ""];
        let make: () => Promise<Result<FlowFact, Refusal>>;
        if (e.kind === "flow.label.bound") {
          const r = await read(to.label);
          if (r.state !== "ok") {
            return refused("flow_fact_unbound", "a committed fact's label does not read");
          }
          const label = JSON.parse(new TextDecoder().decode(r.bytes)) as FlowLabel;
          const kind = p.source as AdmittedSource["kind"];
          const provenance = label.sources[0]?.provenance as ContentRef;
          const trust =
            label.integrity === "endorsed" ? ("trusted" as const) : ("untrusted" as const);
          const source: AdmittedSource = TOOL_KINDS.has(kind)
            ? { kind, outputTrust: trust }
            : { kind };
          const readers = label.readers.kind === "policies" ? label.readers.all : "unknown";
          seed = seedOf(rootOf(source), undefined, to.content, provenance);
          key = `${seed}|${JSON.stringify(readers)}`;
          // Bound from its sealed label, which its integrity and coverage keep, then recovered at current
          // generations: an erased source refuses `source_erased`.
          make = async () => {
            const b = await facts.bind(source, to.content, { readers, provenance });
            const now = b.ok ? facts.label(b.value) : undefined;
            if (b.ok && (now?.integrity !== label.integrity || now.coverage !== label.coverage)) {
              return refused(
                "flow_fact_unbound",
                "a rebound root keeps its sealed label's integrity",
              );
            }
            return b.ok ? facts.recover(b.value, to.content) : b;
          };
        } else {
          const call = callAt.get(held[0]?.labeled.content.digest ?? "");
          const transform = p.transform as FlowTransform;
          seed = SEGMENT_DERIVATIONS.includes(transform)
            ? seedOf(transform, transform === "model-output" ? call : undefined, to.content)
            : "";
          key = `${key}|${prior ? idOf(prior) : ""}|${to.content.digest}`;
          make = () =>
            e.kind === "flow.context.bound"
              ? facts.context(held, to.content, prior ? { prior } : {})
              : facts.derive(transform, held, to.content);
        }
        const known = once.get(key);
        const made = known ? ok(known) : await make();
        if (!made.ok) {
          return made;
        }
        factOf.set(to.label.digest, made.value);
        once.set(key, made.value);
        if (seed) {
          seeded.set(seed, made.value);
        }
        if (e.kind === "flow.context.bound") {
          latest = made.value;
          const call = callAt.get(to.content.digest);
          if (call !== undefined) {
            byCall.set(call, made.value);
          }
        }
      }
      return ok(undefined);
    } catch (e) {
      return refused("flow_commit_failed", e instanceof Error ? e.message : "no fact is rebound");
    }
  };
  async function request(
    call: number,
    chunks: readonly Chunk[],
    body: ContentRef,
    lineage: readonly EventEnvelope[],
  ): Promise<Result<FlowFact, Refusal>> {
    if (chunks.length === 0) {
      return refused("request_unassembled", "a request's facts bind the chunks held for it");
    }
    try {
      const bySeq = new Map(lineage.map((e) => [Number(e.seq), e]));
      const inputs: FlowFact[] = [];
      const segments: CoveredRequest["segments"][number][] = [];
      for (const c of chunks) {
        const seq = (c.segment.ref as { seq?: unknown }).seq;
        const event = typeof seq === "number" ? bySeq.get(seq) : undefined;
        const f = await segmentFact(c, event);
        if (!f.ok) {
          return f;
        }
        segments.push({ key: keyOf(c), fact: f.value });
        if (!inputs.includes(f.value)) {
          inputs.push(f.value);
        }
      }
      // Only the facts the chain has not joined, `prior` joining the rest; with none, the first again, since
      // a record's inputs are never empty (ADR-391). A join past the record's inputs composes through
      // intermediate derivations over the request's body.
      const prior = latest;
      const fresh = inputs.filter((f) => !chained.has(f));
      let joined = fresh.length > 0 ? fresh : inputs.slice(0, 1);
      while (joined.length + (prior ? 1 : 0) > FLOW_LIMITS.inputs) {
        const next: FlowFact[] = [];
        for (let at = 0; at < joined.length; at += FLOW_LIMITS.inputs) {
          const d = await facts.derive(
            "retained-state",
            joined.slice(at, at + FLOW_LIMITS.inputs),
            body,
          );
          if (!d.ok) {
            return d;
          }
          next.push(d.value);
        }
        joined = next;
      }
      const made = await facts.context(joined, body, prior ? { prior } : {});
      if (made.ok) {
        for (const f of fresh) {
          chained.add(f);
        }
        latest = made.value;
        byCall.set(call, made.value);
        covered.push({
          call,
          segments,
          ...(prior ? { prior } : {}),
          inputs: joined,
          fact: made.value,
        });
      }
      return made;
    } catch (e) {
      return refused("flow_commit_failed", e instanceof Error ? e.message : "no fact is bound");
    }
  }
  const flow: RunFlow = {
    facts,
    request,
    check: (verify) => async (use) => {
      const named = use.effect.requirements.find((r) => r.kind === "secret.use")?.scope as
        { readonly name?: string } | undefined;
      const minted = latest
        ? await facts.derive("arguments", [latest], use.effect.args as ContentRef)
        : refused("flow_fact_unbound", "the miss follows the run's first request");
      await refresh();
      const destination = `${use.facts.host}:${String(use.facts.port)}`;
      const v = minted.ok
        ? checkSecretUse(
            {
              authorization: use.authorization,
              effect: use.effect,
              generation: use.context.generation,
              route: { secret: named?.name ?? "", destination, recipient: destination },
              request: (probe?.request?.(minted.value) ?? minted.value) as FlowFact,
              exports: probe?.exports?.() ?? [],
            },
            { verify, facts, releases },
          )
        : { verdict: "deny" as const, failed: ["integrity"], code: minted.error.code };
      checks.push({
        effect: use.effect.effect.ordinal,
        verdict: v.verdict,
        failed: v.failed,
        ...(v.code ? { code: v.code } : {}),
      });
      return { verdict: v.verdict };
    },
    requestCheck: (verify, verifyRequest) => async (use) => {
      // The call's own fact, taken at entry, so a later attempt's bind cannot replace it mid-check;
      // the erased scopes are folded before its currency is read, as `check` folds them.
      const own = byCall.get(use.subject.call);
      await refresh();
      const v = own
        ? checkSecretUse(
            {
              ...use,
              request: (probe?.request?.(own) ?? own) as FlowFact,
              exports: probe?.exports?.() ?? [],
            },
            { verify, verifyRequest, facts, releases },
          )
        : { verdict: "deny" as const, failed: ["integrity"], code: "flow_fact_unbound" };
      checks.push({
        call: use.subject.call,
        attempt: use.subject.attempt,
        verdict: v.verdict,
        failed: v.failed,
        ...(v.code ? { code: v.code } : {}),
      });
      return { verdict: v.verdict };
    },
    checked: () => [...checks],
    requests: () => [...covered],
    rebind,
  };
  probe?.observe?.(flow);
  return flow;
}
