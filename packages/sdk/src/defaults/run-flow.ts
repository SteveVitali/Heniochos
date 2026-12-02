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
 *   once per ref by the source table, then one `flow.context.bound` joins them over the request's stored
 *   body, its prior the run's previous context fact, before `model.call.requested` commits; a refusal is
 *   the request's, so a request whose facts are refused is never sent;
 * - the decider's secret-use check: `checkSecretUse` over the permit's authorization, a request fact
 *   derived (`arguments`) from the run's latest context fact over the miss's stored arguments, and the
 *   engine's release authority, if any. Each verdict is kept with its failed predicates and code.
 */
import {
  type ContentRef,
  type EventEnvelope,
  type Refusal,
  type Result,
  type RunRef,
  type StoreScope,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  DecisionPoint,
  ErasureScopeRef,
  FlowLabel,
  GenerationTuple,
} from "@heniochos/contracts/authority";
import type { AssemblySegment } from "@heniochos/contracts/harness";
import {
  type AdmittedSource,
  type ContentReleaseAuthority,
  type FlowFact,
  type FlowFacts,
  type FlowTransform,
  type GenerationReader,
  type LabelStore,
  checkSecretUse,
  createFlowFacts,
  isImmutableContent,
} from "@heniochos/authority";
import type { Chunk } from "@heniochos/context";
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
const FLOW_INPUTS = 32;
/** The test-only seam on a run's flow facts and secret-use check (ADR-326); production binds none. */
export interface FlowProbe {
  readonly labels?: (store: LabelStore) => LabelStore;
  readonly generations?: (reader: GenerationReader) => GenerationReader;
  /** The fact the check is given in place of the one minted for the miss. */
  readonly request?: (minted: FlowFact) => unknown;
  /** The captured items the check's request carries in plaintext: none at C0. */
  readonly exports?: () => readonly ContentRef[];
  /** Given the run's flow once it is built. */
  readonly observe?: (flow: RunFlow) => void;
}
export interface RunFlowInputs {
  readonly run: RunRef;
  readonly scope: StoreScope;
  readonly reader: Pick<LedgerStreamReader, "stream">;
  /** The writer the header hands over, or a resume's taken-over one. */
  readonly writer: () => LedgerWriter | undefined;
  /** The run's decision context's generations, current at the call. */
  readonly generation: () => GenerationTuple;
  readonly probe?: FlowProbe;
}
/** One check of the decider's secret use: where a failed check's predicates and code show (ADR-326). */
export interface CheckedUse {
  readonly effect: number;
  readonly verdict: "permit" | "deny";
  readonly failed: readonly string[];
  readonly code?: string;
}
export interface RunFlow {
  readonly facts: FlowFacts;
  /** Binds call `call`'s request: its segments, each ref once, then its context fact over its stored body. */
  request(
    call: number,
    chunks: readonly Chunk[],
    body: ContentRef,
    lineage: readonly EventEnvelope[],
  ): Promise<Result<FlowFact, Refusal>>;
  /** The decider's secret-use check, over the point's `verify` and the release authority's `covers`. */
  check(
    verify: DecisionPoint["verify"],
    releases: () => Pick<ContentReleaseAuthority, "covers"> | undefined,
  ): SecretUseDeciderDeps["check"];
  /** Each secret-use check so far. */
  checked(): readonly CheckedUse[];
  /** Each covered request: its call, each segment's key (its ref and chunk) and fact in order, the facts its context joined, and that fact. */
  requests(): readonly CoveredRequest[];
}
export interface CoveredRequest {
  readonly call: number;
  readonly segments: readonly { readonly key: string; readonly fact: FlowFact }[];
  readonly inputs: readonly FlowFact[];
  readonly fact: FlowFact;
}
/** A segment's row of the source table (ADR-326): an admitted root, or a derivation of the run's own. */
type Row =
  { readonly root: AdmittedSource } | { readonly derived: FlowTransform; readonly call?: number };
const TRUSTED: AdmittedSource = { kind: "package-tool", outputTrust: "trusted" };
const ROOTS: Readonly<Record<string, AdmittedSource>> = Object.freeze({
  plan: TRUSTED,
  framework: TRUSTED,
  notice: TRUSTED,
  runtime: { kind: "host-tool", outputTrust: "trusted" },
  instructions: { kind: "repository" },
  verify: { kind: "builtin-tool", outputTrust: "untrusted" },
  participant: { kind: "external" },
});
/** A `context.message.appended` item's kind, by its recorded purpose (ADR-322 decision 10 for a skill's body). */
const CONTEXT_ROOTS: Readonly<Record<string, AdmittedSource>> = Object.freeze({
  skill_loaded: { kind: "external" },
  [MCP_SUMMARY]: { kind: "mcp-tool" },
  deployment_facts: { kind: "host-tool", outputTrust: "trusted" },
});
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
      return { root: CONTEXT_ROOTS[p.purpose ?? ""] ?? { kind: "unknown" } };
    default:
      return { root: ROOTS[segment.source] ?? { kind: "unknown" } };
  }
}
/**
 * A segment's key in the once-bound table: its ref and its chunk. One ref names several segments (the
 * surface event's, each tool declaration; the plan's, the system and framework texts), and a ref whose
 * rendering changed since (a placeholder after a redaction) binds its new bytes (ADR-326).
 */
const keyOf = (c: Chunk) => `${JSON.stringify(c.segment.ref)}|${c.segment.chunk}`;
const refused = (code: string, reason: string): Result<never, Refusal> =>
  err(refusal(code, reason, ["flow"]));

/** The run's flow facts over its writer and the store. */
export function runFlow(inputs: RunFlowInputs): RunFlow {
  const { run, scope, probe } = inputs;
  const writer = (): LedgerWriter => {
    const w = inputs.writer();
    if (!w) {
      throw new RangeError("the run's writer is handed over before any flow fact");
    }
    return w;
  };
  const capture = async (bytes: Uint8Array, mediaType: string): Promise<ContentRef> => {
    const r = await writer().content.capture({ bytes, mediaType });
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
        return ok(await capture(utf8(JSON.stringify(label)), "application/json"));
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
  // The once-per-ref table, the provenance records by value, the latest context fact and each call's.
  const bound = new Map<string, FlowFact>();
  const provenances = new Map<string, ContentRef>();
  const byCall = new Map<number, FlowFact>();
  let latest: FlowFact | undefined;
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
  /** One segment's fact: its ref's fact if bound, else bound by its row, over its content. */
  const segmentFact = async (
    c: Chunk,
    event: EventEnvelope | undefined,
  ): Promise<Result<FlowFact, Refusal>> => {
    const key = keyOf(c);
    const known = bound.get(key);
    if (known) {
      return ok(known);
    }
    const content = isImmutableContent(c.segment.ref)
      ? (c.segment.ref as ContentRef)
      : await capture(c.bytes, "application/octet-stream");
    const row = rowOf(c.segment, event);
    // A model turn derives from its own call's context fact, a summary from the latest one.
    const from =
      "derived" in row
        ? ((row.call === undefined ? undefined : byCall.get(row.call)) ?? latest)
        : undefined;
    const made =
      "derived" in row && from
        ? await facts.derive(row.derived, [from], content)
        : await facts.bind("root" in row ? row.root : { kind: "unknown" }, content, {
            readers: "unknown",
            provenance: await provenanceOf({
              run: run.run,
              source: c.segment.source,
              tier: c.segment.tier,
            }),
          });
    if (made.ok) {
      bound.set(key, made.value);
    }
    return made;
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
        const f = await segmentFact(c, typeof seq === "number" ? bySeq.get(seq) : undefined);
        if (!f.ok) {
          return f;
        }
        segments.push({ key: keyOf(c), fact: f.value });
        if (!inputs.includes(f.value)) {
          inputs.push(f.value);
        }
      }
      // A join past the record's inputs composes through intermediate derivations over the request's body.
      let joined = inputs;
      while (joined.length + (latest ? 1 : 0) > FLOW_INPUTS) {
        const next: FlowFact[] = [];
        for (let at = 0; at < joined.length; at += FLOW_INPUTS) {
          const d = await facts.derive("retained-state", joined.slice(at, at + FLOW_INPUTS), body);
          if (!d.ok) {
            return d;
          }
          next.push(d.value);
        }
        joined = next;
      }
      const made = await facts.context(joined, body, latest ? { prior: latest } : {});
      if (made.ok) {
        latest = made.value;
        byCall.set(call, made.value);
        covered.push({ call, segments, inputs: joined, fact: made.value });
      }
      return made;
    } catch (e) {
      return refused("flow_commit_failed", e instanceof Error ? e.message : "no fact is bound");
    }
  }
  const flow: RunFlow = {
    facts,
    request,
    check: (verify, releases) => async (use) => {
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
            { verify, facts, releases: releases() ?? { covers: () => false } },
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
    checked: () => [...checks],
    requests: () => [...covered],
  };
  probe?.observe?.(flow);
  return flow;
}
