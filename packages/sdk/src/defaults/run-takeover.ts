/**
 * What a composed run's resume reads from its store (T94f deliverables 1, 3 and 5; ADR-307): the bound
 * grant record and the later revocations its authority is reopened from, the recorded placement and probe
 * reports, the taker's holder generation, and a completed call's usage. Each is read through the scope's
 * reader alone, so a resume rebuilds the run from its store (REQ-RUN-400).
 */
import {
  type CallOptions,
  type EventEnvelope,
  type JsonValue,
  type RecordRef,
  RefusedError,
  type RunRef,
  refusal,
} from "@heniochos/contracts";
import type { GrantRevoked, GrantsBoundBodyV4R2 } from "@heniochos/contracts/authority";
import type { HolderGeneration, ProbeReport } from "@heniochos/contracts/compute";
import type { ModelEvent, UsageRecord } from "@heniochos/contracts/model";
import type { ProposedEffect } from "@heniochos/contracts/authority";
import type {
  DispatchPermit,
  EffectIntendedBody,
  EffectOutcome,
  EffectProposal,
  LedgerReader,
  RecoveringEffect,
  RecoveryActions,
} from "@heniochos/contracts/run";
import type { RecordedAuthority } from "@heniochos/authority";
import { parseToolArguments } from "@heniochos/model";
import type { RunLedger } from "@heniochos/ledger";
import type { SandboxSessionRef } from "@heniochos/sandbox";

/** The fence's stop record, which a repeat's re-decision reads back as its stop evidence (D-T63-3). */
export const FENCE_APPLIED = "sandbox.fence.applied";

/** The run's authority records, its recorded placement and probe reports, in one pass over its stream. */
export interface RecordedRun {
  readonly bound?: RecordedAuthority["bound"];
  readonly revoked: readonly GrantRevoked[];
  readonly reference?: SandboxSessionRef;
  readonly probes: readonly ProbeReport[];
}
/**
 * Reads them; given `placement`, the recorded session is that placement's, never another's: a run with
 * an MCP server records its `mcp-stdio` placement's session too, after the `exec` one (T94k.1; ADR-321).
 */
export async function recordedRun(
  reader: Pick<LedgerReader, "events">,
  run: RunRef,
  placement?: string,
): Promise<RecordedRun> {
  let bound: RecordedAuthority["bound"] | undefined;
  let reference: SandboxSessionRef | undefined;
  const [revoked, probes]: [GrantRevoked[], ProbeReport[]] = [[], []];
  for await (const e of reader.events(run, {
    kinds: [
      "authority.grants.bound",
      "authority.grant.revoked",
      "sandbox.session.created",
      "sandbox.probe.recorded",
    ],
  })) {
    const p = e.payload as Record<string, unknown>;
    if (e.kind === "authority.grants.bound") {
      bound ??= {
        ref: { stream: { kind: "run", ref: run }, seq: e.seq, hash: e.hash } as RecordRef,
        schema: e.schema,
        // Revision 2's body, whose inline set the reopen reads (ADR-306); a revision-1 body is refused there.
        payload: e.payload as GrantsBoundBodyV4R2,
      };
    } else if (e.kind === "authority.grant.revoked") {
      revoked.push(e.payload as GrantRevoked);
    } else if (e.kind === "sandbox.session.created") {
      const r = (p.reference ?? p) as SandboxSessionRef;
      // The recorded body names no run: the session is this stream's own run's (T94n; ADR-335).
      const { backend, provider, fence } = r;
      reference =
        placement === undefined || r.placement === placement
          ? { backend, provider, run, placement: r.placement, fence }
          : reference;
    } else {
      probes.push((p.report ?? p) as ProbeReport);
    }
  }
  return { ...(bound ? { bound } : {}), revoked, ...(reference ? { reference } : {}), probes };
}

/**
 * The taker's holder generation (deliverable 3; ruling 0 for T94f, point 6): the holder instance and
 * fence of the run's last `ledger.run.resumed`, which the takeover committed before `recover` appends.
 */
export async function takerGeneration(
  reader: Pick<LedgerReader, "events">,
  run: RunRef,
): Promise<HolderGeneration> {
  let last: { holder?: { instance?: string }; fence?: number } | undefined;
  for await (const e of reader.events(run, { kinds: ["ledger.run.resumed"] })) {
    last = e.payload as typeof last;
  }
  if (!last?.holder?.instance || !last.fence) {
    throw new RangeError("the run has no committed takeover");
  }
  return { holder: last.holder.instance, generation: last.fence } as unknown as HolderGeneration;
}

/**
 * A completed call's recorded usage (D-T77a-1; REQ-KRN-136): the `model.call.completed` body's usage
 * artifact, read through the store. One the store cannot read gives none, so the guard charges the
 * call at its bound.
 */
export async function completedUsage(
  reader: Pick<RunLedger["reader"], "content">,
  completed: EventEnvelope,
): Promise<UsageRecord | undefined> {
  const ref = (completed.payload as { usage?: unknown }).usage;
  if (!ref) {
    return undefined;
  }
  try {
    const r = await reader.content(ref as never);
    return r.state === "ok"
      ? (JSON.parse(new TextDecoder().decode(r.bytes)) as UsageRecord)
      : undefined;
  } catch {
    return undefined;
  }
}

type ToolCall = Extract<ModelEvent, { type: "tool_call" }>;
/** The records that answer a proposed call: a dispatch's intent (its decide group's first), and the plane's rejection. */
const ANSWERS = ["effects.effect.intended", "tools.call.rejected"];
/**
 * The call id one answer names (T94n.7a, ADR-358): a model-proposed call's intent at revision 2 names it in
 * `surface.toolCallId`, and a rejection's stored raw call in `call`. A tool-initiated call's answer names no
 * batch call (`null`): its intent carries its parent's ordinal, and its rejection's stored call its parent's
 * id. Any other answer cannot be read (`undefined`): an intent with neither (a run recorded before revision
 * 2, a kernel-origin intent, or an id the draft left out), or a rejection whose stored call is not `ok`, not
 * JSON or names no call. Nothing here throws.
 */
async function answeredId(
  reader: Pick<RunLedger["reader"], "content">,
  answer: EventEnvelope,
): Promise<string | null | undefined> {
  const body = answer.payload as
    | {
        readonly parent?: unknown;
        readonly surface?: { toolCallId?: unknown };
        readonly call?: unknown;
      }
    | undefined;
  if (answer.kind === ANSWERS[0]) {
    const id = body?.surface?.toolCallId;
    return typeof body?.parent === "number" ? null : typeof id === "string" ? id : undefined;
  }
  if (body?.call === undefined) {
    return undefined;
  }
  try {
    const r = await reader.content(body.call as never);
    const raw =
      r.state === "ok" ? (JSON.parse(new TextDecoder().decode(r.bytes)) as unknown) : null;
    if (typeof raw !== "object" || raw === null) {
      return undefined;
    }
    const { call } = raw as { call?: unknown };
    return Object.hasOwn(raw, "parent") ? null : typeof call === "string" ? call : undefined;
  } catch {
    return undefined;
  }
}
/**
 * A closed step's proposed calls (ADR-340; REQ-KRN-415), for `kernel`'s restore: the tool calls of the completed
 * call's stored response (`model`'s `heniochos/model/response@1` assistant turn), in order, each as the stream
 * built it, read through the run's reader alone, with the ids the record's answers after the completion name
 * (T94n.7a, ADR-358), in record order. A tool-initiated call's answer, and an id naming none of the calls, are
 * passed by; a repeated id is passed as found, so the kernel's check suspends the resume. None when any answer's
 * id cannot be read, or when answers follow and none names a call. A response the store cannot read, another
 * form, or a malformed call part throws, so the resume suspends.
 */
export async function proposedCalls(
  reader: Pick<RunLedger["reader"], "events" | "content">,
  completed: EventEnvelope,
): Promise<
  { readonly calls: readonly ToolCall[]; readonly answered: readonly string[] } | undefined
> {
  // Read whole before any content read, so no stored call is opened while the stream is iterated.
  const answers: EventEnvelope[] = [];
  for await (const e of reader.events(completed.stream.ref as RunRef, {
    after: completed.seq,
    kinds: ANSWERS,
  })) {
    if (ANSWERS.includes(e.kind)) {
      answers.push(e);
    }
  }
  const ids: string[] = [];
  for (const e of answers) {
    const id = await answeredId(reader, e);
    if (id === undefined) {
      return undefined;
    }
    if (id !== null) {
      ids.push(id);
    }
  }
  const read = await reader.content(
    (completed.payload as { response?: unknown }).response as never,
  );
  if (read.state !== "ok") {
    throw new RangeError(`the completion's stored response is ${read.state}`);
  }
  const stored = JSON.parse(new TextDecoder().decode(read.bytes)) as {
    readonly v?: unknown;
    readonly role?: unknown;
    readonly content?: unknown;
  };
  if (
    stored.v !== "heniochos/model/response@1" ||
    stored.role !== "assistant" ||
    !Array.isArray(stored.content)
  ) {
    throw new RangeError("the completion's stored response is not model's assistant turn");
  }
  const calls = (stored.content as readonly Partial<ToolCall>[])
    .filter((p) => p.type === "tool_call")
    .map((p): ToolCall => {
      const { call, name, argumentsJson } = p;
      if (
        typeof call !== "string" ||
        typeof name !== "string" ||
        typeof argumentsJson !== "string"
      ) {
        throw new RangeError("a stored tool call part is not a tool call");
      }
      return {
        type: "tool_call",
        call,
        name,
        argumentsJson,
        parsed: parseToolArguments(argumentsJson),
      };
    });
  const answered = ids.filter((id) => calls.some((c) => c.call === id));
  return answers.length > 0 && answered.length === 0 ? undefined : { calls, answered };
}

/** One open effect's proposing step as recovery rebuilds it from the record, and the execute that re-runs it. */
export interface RecoveryStep {
  readonly presented: ProposedEffect;
  execute(permit: DispatchPermit, options?: CallOptions): Promise<EffectOutcome>;
}
/** Rebuilds effect `ordinal`'s step from its committed intent and its arguments' content; none when it cannot. */
export type StepRebuild = (
  ordinal: number,
  intent: EffectIntendedBody,
  args: JsonValue,
) => Promise<RecoveryStep | undefined>;

/** The step a proposal presents, at the recorded effect, with the intent's stored arguments and class (R3 §3.10). */
export const presentedOf = (
  run: RunRef,
  ordinal: number,
  intent: EffectIntendedBody,
  p: Pick<EffectProposal, "requirements" | "origin" | "preview" | "mediation">,
): ProposedEffect =>
  ({
    effect: { run, ordinal },
    args: intent.args,
    argsDigest: intent.delivery.argsDigest,
    requirements: p.requirements,
    origin: p.origin,
    effectClass: intent.delivery.class,
    preview: p.preview,
    mediation: p.mediation,
    ...(intent.repeatOf === undefined ? {} : { repeatOf: intent.repeatOf }),
  }) as ProposedEffect;

/**
 * Each open effect's step, rebuilt before the resumer (T94n; ADR-335): the gate's recovery calls
 * `propose` synchronously, so every effect not settled with a committed outcome has its intent and its
 * arguments' content read here, from the run's record alone. One whose arguments cannot be read, or
 * that `rebuild` cannot rebuild, has no step.
 */
export async function openSteps(
  reader: Pick<RunLedger["reader"], "events" | "content">,
  run: RunRef,
  rebuild: StepRebuild,
): Promise<ReadonlyMap<number, RecoveryStep>> {
  const open = new Map<number, EffectIntendedBody>();
  for await (const e of reader.events(run, {
    kinds: ["effects.effect.intended", "effects.effect.settled"],
  })) {
    const n = (e.scope as { effect?: number } | undefined)?.effect;
    const outcome = (e.payload as { outcome?: { kind?: string } }).outcome?.kind;
    if (n !== undefined && e.kind === "effects.effect.intended") {
      open.set(n, e.payload as EffectIntendedBody);
    } else if (n !== undefined && outcome !== "unknown") {
      open.delete(n);
    }
  }
  const steps = new Map<number, RecoveryStep>();
  for (const [n, intent] of open) {
    const args = await argsOf(reader, intent);
    const step = args === undefined ? undefined : await rebuild(n, intent, args);
    if (step) {
      steps.set(n, step);
    }
  }
  return steps;
}
/** An intent's arguments, read through the store; undefined when the store cannot read them. */
export async function argsOf(
  reader: Pick<RunLedger["reader"], "content">,
  intent: EffectIntendedBody,
): Promise<JsonValue | undefined> {
  try {
    const r = await reader.content(intent.args as never);
    return r.state === "ok"
      ? (JSON.parse(new TextDecoder().decode(r.bytes)) as JsonValue)
      : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Recovery's actions on a composed run (ADR-307; T94n, ADR-335): the table over `steps`. A step it holds
 * is presented and re-executed as rebuilt; any other is refused `recovery_unsupported`, naming its tool,
 * which rejects the resume, so nothing of it runs (ADR-307 decision 8, ADR-308 decision 1).
 */
export function recoveryActions(
  steps: ReadonlyMap<number, RecoveryStep> = new Map(),
): RecoveryActions {
  const unsupported = (tool: unknown) =>
    new RefusedError(
      "sdk",
      refusal(
        "recovery_unsupported",
        `the composed run cannot rebuild ${JSON.stringify(tool)}'s step from its record`,
        ["recovery", "actions"],
      ),
    );
  const step = (effect: RecoveringEffect): RecoveryStep => {
    const s = steps.get(effect.effect);
    if (!s) {
      throw unsupported(effect.intent.tool);
    }
    return s;
  };
  return {
    propose: (effect) => step(effect).presented,
    execute: async (effect, permit, options) => step(effect).execute(permit, options),
  };
}
