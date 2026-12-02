/**
 * What a composed run's resume reads from its store (T94f deliverables 1, 3 and 5; ADR-307): the bound
 * grant record and the later revocations its authority is reopened from, the recorded placement and probe
 * reports, the taker's holder generation, and a completed call's usage. Each is read through the scope's
 * reader alone, so a resume rebuilds the run from its store (REQ-RUN-400).
 */
import {
  type EventEnvelope,
  type RecordRef,
  RefusedError,
  type RunRef,
  refusal,
} from "@heniochos/contracts";
import type { GrantRevoked, GrantsBoundBodyV4R2 } from "@heniochos/contracts/authority";
import type { HolderGeneration, ProbeReport } from "@heniochos/contracts/compute";
import type { UsageRecord } from "@heniochos/contracts/model";
import type { LedgerReader, RecoveryActions } from "@heniochos/contracts/run";
import type { RecordedAuthority } from "@heniochos/authority";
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
      reference = placement === undefined || r.placement === placement ? r : reference;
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

/**
 * Recovery's actions on a composed run (ADR-307): every effect's re-execution is its owning insert's,
 * so at this insert each in-doubt effect is refused typed, naming its tool, and recovery surfaces it.
 * The built-ins' re-executed edit is T94n's (worker ruling 1 for T94f), and the approval flows' T94j's.
 */
export function recoveryActions(): RecoveryActions {
  const unsupported = (tool: unknown) =>
    new RefusedError(
      "sdk",
      refusal(
        "recovery_unsupported",
        `the composed run has no re-execution for ${JSON.stringify(tool)} at this insert`,
        ["recovery", "actions"],
      ),
    );
  return {
    propose(effect) {
      throw unsupported(effect.intent.tool);
    },
    execute(effect) {
      return Promise.reject(unsupported(effect.intent.tool));
    },
  };
}
