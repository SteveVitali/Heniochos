/**
 * Flow facts, the C0 slice (SD-121; REQ-SEC-702, -703, -704, -705, -707, -718; S5 §4.1–§4.3;
 * ADR-240). Labels are recorded, never enforced: no C0 path refuses a value for its integrity, readers
 * or coverage.
 * - **Authenticated facts.** A fact exists only once this instance committed its record, and only a
 *   fact it minted is accepted as an input: a client-built copy, a model's or a tool's claim is not.
 *   The integrity of a bound source comes from its admitted source kind, never from its content.
 * - **Conservative joins.** A derivation or a model context joins every input with T13's
 *   `joinFlowLabels`: readers by intersection, integrity by least trust, every origin and generation
 *   edge kept. A wider join composes through intermediate derivations, never by dropping an input.
 * - **One commit.** Each fact's record commits in one group with the caller's own drafts for the same
 *   value (a copy's record, say), and its label is sealed as captured content first, so a crash leaves
 *   neither and no consumable fact. Recovery takes current generations from the store and keeps every
 *   provenance edge; an erased source cannot be recovered.
 * - **Restrict-only signals.** Classifiers, scrubbers, hooks and instructions may narrow a label or
 *   add a signal; a waiver is ignored, and both are recorded.
 */
import {
  type CallOptions,
  type ContentRef,
  type ImmutableRef,
  type Refusal,
  type Result,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import {
  type ExposureFact,
  FLOW_LIMITS,
  FLOW_SIGNAL_SOURCES,
  type FLOW_SOURCE_KINDS,
  type FLOW_TRANSFORMS,
  type FlowContextBound,
  type FlowDerivationRecorded,
  type FlowIntegrity,
  type FlowLabel,
  type FlowLabelBound,
  type GenerationTuple,
  type LabeledRef,
  joinFlowLabels,
  joinIntegrity,
  untrustedSinceTrustedInput,
} from "@heniochos/contracts/authority";
import type { AppendReceipt, EventDraft, EventSink } from "@heniochos/contracts/run";
import { AUTHORITY_EVENT_SCHEMAS } from "./kinds.js";

export type FlowSourceKind = (typeof FLOW_SOURCE_KINDS)[number];
export type FlowTransform = (typeof FLOW_TRANSFORMS)[number];
export type SignalSource = (typeof FLOW_SIGNAL_SOURCES)[number];
type Verdict = "permit" | "ask" | "deny";
type SignalRecord = FlowLabelBound["signals"][number];
/** What a flow record shows of its label: integrity, coverage and the signals admitted. */
type PublicFacts = Pick<FlowLabelBound, "integrity" | "coverage" | "signals">;

/** The source a fact is bound from, as the admitted adapter assigns it; `outputTrust` is a tool definition's (K3), `quotes` marks a principal message with quoted parts. */
export interface AdmittedSource {
  readonly kind: FlowSourceKind;
  readonly outputTrust?: "trusted" | "untrusted";
  readonly quotes?: boolean;
}
/**
 * A classifier's, scrubber's, hook's or instruction's input: a restriction (lower integrity, an added
 * reader policy, opaque coverage, or a stricter verdict), an advisory signal, or a waiver, which is
 * always ignored.
 */
export type FlowSignal =
  | {
      readonly by: SignalSource;
      readonly kind: "restrict";
      readonly code: string;
      readonly integrity?: FlowIntegrity;
      readonly readers?: readonly ImmutableRef[];
      readonly opaque?: boolean;
      readonly verdict?: "ask" | "deny";
    }
  | { readonly by: SignalSource; readonly kind: "signal"; readonly code: string }
  | {
      readonly by: SignalSource;
      readonly kind: "waive";
      readonly check: "authority" | "flow";
      readonly code: string;
    };
/** A committed flow fact: its content and sealed label, the label's public integrity and coverage, and the commit that bound it. */
export interface FlowFact {
  readonly labeled: LabeledRef;
  readonly integrity: FlowIntegrity;
  readonly coverage: FlowLabel["coverage"];
  readonly receipt: AppendReceipt;
}
/** Where a label is kept: captured content sealed from its first write, by the composition's store. `authority` never holds a key. */
export interface LabelStore {
  seal(label: FlowLabel, options?: CallOptions): Promise<Result<ContentRef, Refusal>>;
}
/** The store's current generations: the tuple a new source is bound under, and each source edge's current one, or `erased`. */
export interface GenerationReader {
  current(): GenerationTuple;
  edge(source: FlowLabel["sources"][number]): GenerationTuple | "erased";
}
export interface FlowFactsDeps {
  /** The run's sink: one atomic group per fact, durable before the fact is returned. */
  readonly sink: EventSink;
  readonly labels: LabelStore;
  readonly generations: GenerationReader;
}
/** What a write may carry beside its inputs: the signals to admit, and the caller's own drafts for the same value, committed in the fact's group. */
export interface FlowWrite {
  readonly signals?: readonly FlowSignal[];
  readonly with?: readonly EventDraft[];
}
export interface FlowBinding extends FlowWrite {
  /** The reader policies whose intersection may read, or `unknown`, which permits none. */
  readonly readers: readonly ImmutableRef[] | "unknown";
  /** The sealed provenance of the origin: who produced it and where, as encrypted content. */
  readonly provenance: ContentRef;
}
export interface FlowFacts {
  bind(
    source: AdmittedSource,
    content: ContentRef,
    binding: FlowBinding,
    options?: CallOptions,
  ): Promise<Result<FlowFact, Refusal>>;
  derive(
    transform: FlowTransform,
    inputs: readonly FlowFact[],
    content: ContentRef,
    write?: FlowWrite,
    options?: CallOptions,
  ): Promise<Result<FlowFact, Refusal>>;
  /** A whole model context over `inputs` and the prior retained state; S5's indicator is recorded, and it never clears `prior`'s label. */
  context(
    inputs: readonly FlowFact[],
    content: ContentRef,
    write?: FlowWrite & { readonly prior?: FlowFact },
    options?: CallOptions,
  ): Promise<Result<FlowFact, Refusal>>;
  /** Re-binds `fact`'s value, stored again as `content`, to current generations with every provenance edge kept; `source_erased` when a source is gone. */
  recover(
    fact: FlowFact,
    content: ContentRef,
    write?: FlowWrite,
    options?: CallOptions,
  ): Promise<Result<FlowFact, Refusal>>;
  isAuthentic(fact: unknown): fact is FlowFact;
  /** The fact's full label, for the trusted host; undefined for a fact this instance did not mint. */
  label(fact: FlowFact): FlowLabel | undefined;
  /** Whether every source edge is at its current generation, or the first erased one. */
  currency(fact: FlowFact): "current" | "stale" | "erased";
  /** S5's historical exposure indicator over this run's inputs so far. */
  untrustedSinceTrustedInput(): boolean;
}

const ENDORSABLE_TOOLS: readonly FlowSourceKind[] = ["builtin-tool", "package-tool", "host-tool"];
const KEYED = /^hmac-sha256:[0-9a-f]{64}$/u;
const isObject = (v: unknown): v is Readonly<Record<string, unknown>> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const refuse = (code: string, reason: string, path: readonly (string | number)[] = []) =>
  err(refusal(code, reason, path));

/** A captured-content reference bound to immutable bytes: keyed, scoped and epoch-bound (T3's `ContentRef`). */
export const isImmutableContent = (v: unknown): v is ContentRef =>
  isObject(v) &&
  v.digestDomain === "keyed-content@1" &&
  typeof v.digest === "string" &&
  KEYED.test(v.digest) &&
  isObject(v.origin) &&
  typeof v.erasureScope === "string" &&
  Number.isSafeInteger(v.epoch) &&
  (v.epoch as number) >= 0 &&
  Number.isSafeInteger(v.byteLength) &&
  (v.byteLength as number) >= 0;

/** The integrity an admitted source kind gives (S5 §4.1): content never assigns its own trust. */
export function sourceIntegrity(source: AdmittedSource): FlowIntegrity {
  if (source.kind === "principal") {
    return "endorsed";
  }
  if (ENDORSABLE_TOOLS.includes(source.kind)) {
    return source.outputTrust === "trusted" ? "endorsed" : "untrusted";
  }
  return source.kind === "unknown" || source.kind === "opaque-state" ? "unknown" : "untrusted";
}

const record = (by: SignalSource, effect: SignalRecord["effect"], code: string): SignalRecord => ({
  by,
  effect,
  code,
});
const isCode = (c: unknown): c is string =>
  typeof c === "string" && /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/u.test(c) && c.length <= 64;
/**
 * A write's signals before they are admitted: at most 16, each from a source the vocabulary holds. A
 * write with another source is refused `signal_malformed`, a refusal being itself only a restriction.
 */
export function checkSignals(signals: readonly FlowSignal[] = []): Refusal | null {
  if (signals.length > FLOW_LIMITS.signals) {
    return refusal("bounds_exceeded", "a record holds at most 16 signals", ["signals"]);
  }
  const unknown = signals.findIndex(
    (s) => !(FLOW_SIGNAL_SOURCES as readonly string[]).includes(s.by),
  );
  return unknown < 0
    ? null
    : refusal(
        "signal_malformed",
        "a signal comes from a classifier, scrubber, hook or instruction",
        ["signals", unknown],
      );
}
/** A signal with a code outside the snake_case grammar is ignored as malformed, never applied. */
const malformed = (s: FlowSignal): SignalRecord | null =>
  isCode(s.code) ? null : record(s.by, "ignored", "signal_malformed");

/**
 * Narrows `label` by each restriction: integrity only toward less trust, an added reader policy
 * (intersection narrows), opaque coverage. A waiver, or a "restriction" that would raise integrity,
 * is ignored. Every signal is recorded once.
 */
export function restrictLabel(
  label: FlowLabel,
  signals: readonly FlowSignal[] = [],
): { readonly label: FlowLabel; readonly signals: readonly SignalRecord[] } {
  let next = label;
  const out: SignalRecord[] = [];
  for (const s of signals) {
    const bad = malformed(s);
    if (bad) {
      out.push(bad);
      continue;
    }
    if (s.kind !== "restrict") {
      out.push(record(s.by, s.kind === "signal" ? "signalled" : "ignored", s.code));
      continue;
    }
    const raises =
      s.integrity !== undefined &&
      s.integrity !== next.integrity &&
      joinIntegrity(next.integrity, s.integrity) === next.integrity;
    if (raises) {
      out.push(record(s.by, "ignored", s.code));
      continue;
    }
    const readers =
      next.readers.kind === "policies" && s.readers?.length
        ? joinFlowLabels([next, { ...next, readers: { kind: "policies", all: [...s.readers] } }])
            .readers
        : next.readers;
    next = {
      ...next,
      integrity: s.integrity ? joinIntegrity(next.integrity, s.integrity) : next.integrity,
      readers,
      coverage: s.opaque ? "opaque" : next.coverage,
    } as FlowLabel;
    out.push(record(s.by, "restricted", s.code));
  }
  return { label: next, signals: out };
}

const RANK: Readonly<Record<Verdict, number>> = { permit: 0, ask: 1, deny: 2 };
/** Tightens an authority or flow check's verdict by each restriction; a waiver never loosens it and is recorded as ignored. */
export function restrictVerdict(
  verdict: Verdict,
  signals: readonly FlowSignal[] = [],
): { readonly verdict: Verdict; readonly signals: readonly SignalRecord[] } {
  let next = verdict;
  const out: SignalRecord[] = [];
  for (const s of signals) {
    const bad = malformed(s);
    if (bad) {
      out.push(bad);
    } else if (s.kind === "restrict" && s.verdict) {
      next = RANK[s.verdict] > RANK[next] ? s.verdict : next;
      out.push(record(s.by, "restricted", s.code));
    } else {
      out.push(record(s.by, s.kind === "signal" ? "signalled" : "ignored", s.code));
    }
  }
  return { verdict: next, signals: out };
}

const draft = (kind: string, payload: unknown): EventDraft =>
  ({
    kind,
    schema: { ...AUTHORITY_EVENT_SCHEMAS[kind as keyof typeof AUTHORITY_EVENT_SCHEMAS] },
    payload,
  }) as unknown as EventDraft;
const sameTuple = (a: GenerationTuple, b: GenerationTuple): boolean =>
  (Object.keys(a) as (keyof GenerationTuple)[]).every((k) => a[k] === b[k]) &&
  Object.keys(a).length === Object.keys(b).length;

/** The C0 flow-fact binder over the run's sink, its label store and the store's generations. */
export function createFlowFacts(deps: FlowFactsDeps): FlowFacts {
  const minted = new WeakMap<object, FlowLabel>();
  const exposure: ExposureFact[] = [];

  const checkInputs = (inputs: readonly FlowFact[]): Result<readonly FlowLabel[], Refusal> => {
    if (inputs.length === 0 || inputs.length > FLOW_LIMITS.inputs) {
      return refuse("bounds_exceeded", "a flow record joins 1 to 32 inputs", ["inputs"]);
    }
    const labels = inputs.map((f) => (isObject(f) ? minted.get(f) : undefined));
    const forged = labels.findIndex((l) => l === undefined);
    return forged < 0
      ? ok(labels as FlowLabel[])
      : refuse(
          "flow_fact_unauthenticated",
          "only a fact this binder committed is an input; a model's or tool's claim is not",
          ["inputs", forged],
        );
  };

  /** Seals the label, then commits the caller's drafts and the fact's record in one group; only then does the fact exist. */
  const commit = async (
    label: FlowLabel,
    content: ContentRef,
    body: (labeled: LabeledRef, shown: PublicFacts) => readonly [string, object],
    write: FlowWrite | undefined,
    options: CallOptions | undefined,
  ): Promise<Result<FlowFact, Refusal>> => {
    if (!isImmutableContent(content)) {
      return refuse("content_ref_invalid", "a fact binds an immutable keyed content reference", [
        "content",
      ]);
    }
    const malformed = checkSignals(write?.signals);
    if (malformed) {
      return err(malformed);
    }
    const restricted = restrictLabel(label, write?.signals);
    const sealed = await deps.labels.seal(restricted.label, options);
    if (!sealed.ok) {
      return sealed;
    }
    const labeled: LabeledRef = { content, label: sealed.value };
    const [kind, payload] = body(labeled, {
      integrity: restricted.label.integrity,
      coverage: restricted.label.coverage,
      signals: restricted.signals,
    });
    let receipt: AppendReceipt;
    try {
      receipt = await deps.sink.append([...(write?.with ?? []), draft(kind, payload)], options);
    } catch {
      // The group did not commit, so nothing is bound; the refusal names the commit, never the cause's content.
      return refuse("flow_commit_failed", "the fact's group did not commit; nothing is bound", []);
    }
    const fact: FlowFact = Object.freeze({
      labeled,
      integrity: restricted.label.integrity,
      coverage: restricted.label.coverage,
      receipt,
    });
    minted.set(fact, restricted.label);
    return ok(fact);
  };

  const derived = (
    transform: FlowTransform,
    inputs: readonly FlowFact[],
    label: FlowLabel,
    content: ContentRef,
    write: FlowWrite | undefined,
    options: CallOptions | undefined,
  ) =>
    commit(
      label,
      content,
      (labeled, shown): readonly [string, FlowDerivationRecorded] => [
        "flow.derivation.recorded",
        { transform, inputs: inputs.map((f) => f.labeled), derived: labeled, ...shown },
      ],
      write,
      options,
    );

  const api: FlowFacts = {
    async bind(source, content, binding, options) {
      const label: FlowLabel = {
        integrity: sourceIntegrity(source),
        readers:
          binding.readers === "unknown"
            ? { kind: "unknown" }
            : { kind: "policies", all: [...binding.readers] },
        coverage: source.kind === "opaque-state" ? "opaque" : "closed",
        sources: [{ provenance: binding.provenance, generation: deps.generations.current() }],
      } as FlowLabel;
      const fact = await commit(
        label,
        content,
        (labeled, shown): readonly [string, FlowLabelBound] => [
          "flow.label.bound",
          { labeled, source: source.kind, ...shown },
        ],
        binding,
        options,
      );
      if (fact.ok) {
        exposure.push(
          source.kind === "principal"
            ? { kind: "principal-input", quotesUntrusted: source.quotes === true }
            : { kind: "input", integrity: fact.value.integrity },
        );
      }
      return fact;
    },
    async derive(transform, inputs, content, write, options) {
      const labels = checkInputs(inputs);
      if (!labels.ok) {
        return labels;
      }
      const joined = joinFlowLabels(labels.value as [FlowLabel, ...FlowLabel[]]);
      return derived(transform, inputs, joined, content, write, options);
    },
    async context(inputs, content, write, options) {
      const labels = checkInputs(write?.prior ? [...inputs, write.prior] : inputs);
      if (!labels.ok) {
        return labels;
      }
      const joined = joinFlowLabels(labels.value as [FlowLabel, ...FlowLabel[]]);
      const indicator = untrustedSinceTrustedInput(exposure);
      return commit(
        joined,
        content,
        (labeled, shown): readonly [string, FlowContextBound] => [
          "flow.context.bound",
          {
            inputs: inputs.map((f) => f.labeled),
            ...(write?.prior ? { prior: write.prior.labeled } : {}),
            derived: labeled,
            untrustedSinceTrustedInput: indicator,
            ...shown,
          },
        ],
        write,
        options,
      );
    },
    async recover(fact, content, write, options) {
      const labels = checkInputs([fact]);
      if (!labels.ok) {
        return labels;
      }
      const [label] = labels.value as [FlowLabel];
      const sources: FlowLabel["sources"][number][] = [];
      for (const [i, s] of label.sources.entries()) {
        const now = deps.generations.edge(s);
        if (now === "erased") {
          return refuse(
            "source_erased",
            "an erased source cannot be recovered, and a stale copy does not revive it",
            ["sources", i],
          );
        }
        sources.push({ provenance: s.provenance, generation: now });
      }
      const next = { ...label, sources } as FlowLabel;
      return derived("recovery", [fact], next, content, write, options);
    },
    isAuthentic: (fact: unknown): fact is FlowFact => isObject(fact) && minted.has(fact),
    label: (fact) => (isObject(fact) ? minted.get(fact) : undefined),
    currency(fact) {
      const label = isObject(fact) ? minted.get(fact) : undefined;
      let state: "current" | "stale" | "erased" = label ? "current" : "stale";
      for (const s of label?.sources ?? []) {
        const now = deps.generations.edge(s);
        if (now === "erased") {
          return "erased";
        }
        state = sameTuple(now, s.generation) ? state : "stale";
      }
      return state;
    },
    untrustedSinceTrustedInput: () => untrustedSinceTrustedInput(exposure),
  };
  return Object.freeze(api);
}
