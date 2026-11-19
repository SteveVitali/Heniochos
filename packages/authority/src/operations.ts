/**
 * The recovery operations under current authority (SD-120; REQ-SEC-634, -635; spec §2.5 invariant 2;
 * S7 F9 and §5.4; ADR-219). Cancel, compensation, undo, unknown attestation and unpark are five typed
 * requests, each authorized now through the principal boundary (T31's `authorize`, action
 * `run.control`), and none is an approval. Each answers the typed record its owning part's registered
 * kind commits; `authority` produces none of those kinds, and no operation dispatches, re-executes or
 * retries an effect behind its caller.
 *
 * - **cancel** is the `cancelled` terminal outcome `ledger.run.cancelled` carries; T41's `cancel` commits
 *   it with no recovery and no retry. An ordinary cancel undoes nothing.
 * - **compensation** and **undo** are new effects, each with its own decision: a compensation's through
 *   the revalidator (purpose `compensation`), an undo's through a fresh `decide`. Neither is the original
 *   effect, and neither reuses its permit or approval; a deny refuses the operation.
 * - **attest** is a factual reconciliation input with its recorded evidence: the `effects.effect.resolved`
 *   resolution `by: principal`, or none for leave-unknown, the default. It mints no authorization.
 * - **unpark** is the `ledger.run.unparked` body T41's `unpark` records; it extends no counter and
 *   approves no effect.
 *
 * A repeat of an operation id with the same request answers its first record, after the current check,
 * except that a compensation or an undo is decided again, so its record never replays a permit; the same
 * id with another request is `operation_conflict`.
 */
import {
  type CallOptions,
  type ContentRef,
  type RecordRef,
  type Refusal,
  type Result,
  type RunRef,
  type RunUnparkedBody,
  canonicalize,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  Decision,
  DecisionContext,
  DecisionPoint,
  ProposedEffect,
  RevalidationRequest,
  Revalidator,
} from "@heniochos/contracts/authority";
import type { EffectResolution, TerminalOutcome } from "@heniochos/contracts/run";
import type { LocalIdentity } from "./identity.js";

/** REQ-SEC-634's five operations, in S7 §5.4's order. */
export const RECOVERY_OPERATIONS = Object.freeze([
  "cancel",
  "compensation",
  "undo",
  "attest",
  "unpark",
] as const);
export type RecoveryOperation = (typeof RECOVERY_OPERATIONS)[number];
/** The principal method each operation declares (`PRINCIPAL_METHODS.runs`, action `run.control`). */
const METHODS: Readonly<Record<RecoveryOperation, string>> = {
  cancel: "runs.cancel",
  compensation: "runs.compensate",
  undo: "runs.undo",
  attest: "runs.attest",
  unpark: "runs.unpark",
};

export type RecoveryOperationRequest =
  | { readonly kind: "cancel"; readonly operation: string; readonly reason: ContentRef }
  | {
      readonly kind: "compensation";
      readonly operation: string;
      readonly of: number;
      readonly proposal: ProposedEffect;
    }
  | {
      readonly kind: "undo";
      readonly operation: string;
      readonly of: number;
      readonly proposal: ProposedEffect;
    }
  | {
      readonly kind: "attest";
      readonly operation: string;
      readonly effect: number;
      readonly attestation: "applied" | "not_applied" | "unknown";
      readonly evidence?: RecordRef;
    }
  | { readonly kind: "unpark"; readonly operation: string };
type Base = { readonly operation: string; readonly principal: string };
export type RecoveryOperationRecord =
  | (Base & {
      readonly kind: "cancel";
      readonly terminal: Extract<TerminalOutcome, { readonly kind: "cancelled" }>;
    })
  | (Base & {
      readonly kind: "compensation" | "undo";
      readonly of: number;
      readonly proposal: ProposedEffect;
      readonly decision: Exclude<Decision, { readonly verdict: "deny" }>;
    })
  | (Base & {
      readonly kind: "attest";
      readonly effect: number;
      readonly resolution?: EffectResolution;
    })
  | (Base & { readonly kind: "unpark"; readonly unpark: RunUnparkedBody });

export interface RecoveryOperationsDeps {
  readonly run: RunRef;
  /** The principal boundary (T31's `LocalIdentity.authorize`): current rights, at every call. */
  readonly identity: Pick<LocalIdentity, "authorize">;
  readonly point: DecisionPoint;
  readonly revalidator: Revalidator;
  /** The decision context current now. */
  readonly current: () => DecisionContext;
}
export interface RecoveryOperations {
  request(
    credential: unknown,
    request: RecoveryOperationRequest,
    options?: CallOptions,
  ): Promise<Result<RecoveryOperationRecord, Refusal>>;
}

const ID = /^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u;
const isObject = (v: unknown): v is Readonly<Record<string, unknown>> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const canon = (v: unknown): string | undefined => {
  const c = canonicalize(v);
  return c.ok ? c.value : undefined;
};

/** REQ-SEC-635's default for the gate's `onUnknown`: an unattended run's external unknown fails its continuation; an attended run surfaces it (C0; `ask` is C1). */
export function unknownPolicy(residency: DecisionContext["residency"]): {
  readonly external: "fail" | "surface";
} {
  return Object.freeze({ external: residency === "attached" ? "surface" : "fail" });
}

/** One run's recovery operations over the principal boundary, its decision point and its revalidator. */
export function createRecoveryOperations(
  deps: RecoveryOperationsDeps,
): Result<RecoveryOperations, Refusal> {
  if (
    !isObject(deps) ||
    !isObject(deps.run) ||
    typeof deps.identity?.authorize !== "function" ||
    typeof deps.point?.decide !== "function" ||
    typeof deps.revalidator?.revalidate !== "function" ||
    typeof deps.current !== "function"
  ) {
    return err(
      refusal(
        "config_invalid",
        "the operations take the run, the principal boundary, its decision point, its revalidator and the current context",
        ["deps"],
      ),
    );
  }
  const done = new Map<
    string,
    { readonly request: string; readonly record: RecoveryOperationRecord }
  >();
  const no = (code: string, reason: string, path: readonly (string | number)[] = ["request"]) =>
    err(refusal(code, reason, path));
  const sameRun = (p: ProposedEffect) => canon(p?.effect?.run) === canon(deps.run);

  /** A compensation's or an undo's own current decision: a deny refuses the operation, and nothing is retried. */
  async function decided(
    r: Extract<RecoveryOperationRequest, { readonly kind: "compensation" | "undo" }>,
    context: DecisionContext,
    options?: CallOptions,
  ): Promise<Result<Exclude<Decision, { readonly verdict: "deny" }>, Refusal>> {
    let d: Decision;
    try {
      d =
        r.kind === "compensation"
          ? await deps.revalidator.revalidate(
              {
                purpose: "compensation",
                effect: r.proposal.effect,
                recorded: { kind: "none" },
              } as RevalidationRequest,
              r.proposal,
              context,
              options,
            )
          : await deps.point.decide(r.proposal, context, options);
    } catch {
      return no(
        "decision_unavailable",
        "the operation's effect could not be decided; nothing is recorded",
        ["proposal"],
      );
    }
    return d.verdict === "deny"
      ? no(d.reason.code, `the ${r.kind} is denied under current authority`, ["proposal"])
      : ok(d);
  }
  async function perform(
    principal: string,
    r: RecoveryOperationRequest,
    options?: CallOptions,
  ): Promise<Result<RecoveryOperationRecord, Refusal>> {
    const base = { operation: r.operation, principal };
    switch (r.kind) {
      case "cancel":
        if (!isObject(r.reason) || typeof r.reason.digest !== "string") {
          return no("invalid_params", "a cancel's reason is captured content, by reference", [
            "reason",
          ]);
        }
        return ok({
          ...base,
          kind: "cancel",
          terminal: {
            kind: "cancelled",
            by: "principal",
            reason: r.reason,
            cause: "operator",
          } as Extract<TerminalOutcome, { readonly kind: "cancelled" }>,
        });
      case "compensation":
      case "undo": {
        // A compensation or an undo is a new effect of this run, never the effect it answers.
        if (
          !Number.isSafeInteger(r.of) ||
          r.of < 1 ||
          !isObject(r.proposal) ||
          !sameRun(r.proposal) ||
          r.proposal.effect.ordinal === r.of ||
          r.proposal.repeatOf !== undefined
        ) {
          return no(
            "invalid_params",
            `a ${r.kind} is a new effect of this run, apart from the effect it answers`,
            ["proposal"],
          );
        }
        let context: DecisionContext;
        try {
          context = deps.current();
        } catch {
          return no("context_unavailable", "the current decision context could not be read", [
            "current",
          ]);
        }
        const d = await decided(r, context, options);
        return d.ok
          ? ok({
              ...base,
              kind: r.kind,
              of: r.of,
              proposal: structuredClone(r.proposal),
              decision: d.value,
            })
          : d;
      }
      case "attest": {
        if (
          !Number.isSafeInteger(r.effect) ||
          r.effect < 1 ||
          !["applied", "not_applied", "unknown"].includes(r.attestation)
        ) {
          return no(
            "invalid_params",
            "an attestation names an effect and applied, not_applied or unknown",
            ["attestation"],
          );
        }
        // Leave-unknown is the default and records no resolution; a definite claim cites its recorded source.
        if (r.attestation === "unknown") {
          return ok({ ...base, kind: "attest", effect: r.effect });
        }
        if (typeof r.evidence?.hash !== "string") {
          return no("invalid_params", "a definite attestation cites the record it rests on", [
            "evidence",
          ]);
        }
        return ok({
          ...base,
          kind: "attest",
          effect: r.effect,
          resolution: {
            resolution: r.attestation,
            by: "principal",
            evidence: r.evidence,
          } as EffectResolution,
        });
      }
      case "unpark":
        return ok({
          ...base,
          kind: "unpark",
          unpark: {
            by: { kind: "principal", id: principal },
            operation: r.operation,
          } as RunUnparkedBody,
        });
      default:
        return no("invalid_params", `an operation is one of ${RECOVERY_OPERATIONS.join(", ")}`, [
          "kind",
        ]);
    }
  }

  const operations: RecoveryOperations = {
    async request(credential, r, options) {
      options?.signal?.throwIfAborted();
      const kind =
        isObject(r) && typeof r.kind === "string" && Object.hasOwn(METHODS, r.kind)
          ? (r.kind as RecoveryOperation)
          : undefined;
      if (!kind) {
        return no("invalid_params", `an operation is one of ${RECOVERY_OPERATIONS.join(", ")}`, [
          "kind",
        ]);
      }
      // Current authority first, at every call, a repeat included.
      const who = deps.identity.authorize(credential, {
        method: METHODS[kind],
        action: "run.control",
      });
      if (!who.ok) {
        return who;
      }
      if (typeof r.operation !== "string" || !ID.test(r.operation)) {
        return no("invalid_params", "an operation id is a short identifier the client chose", [
          "operation",
        ]);
      }
      const text = canon(r);
      if (text === undefined) {
        return no("invalid_params", "a request is plain data", ["request"]);
      }
      const principal = who.value.subject.principal as string;
      const key = canon({ principal, operation: r.operation }) as string;
      const prior = done.get(key);
      if (prior && prior.request !== text) {
        return no("operation_conflict", "this operation id was used for another request", [
          "operation",
        ]);
      }
      // A compensation's or an undo's decision is never replayed: a repeat decides again, now.
      if (prior && kind !== "compensation" && kind !== "undo") {
        return ok(prior.record);
      }
      const out = await perform(principal, r, options);
      if (!out.ok) {
        return out;
      }
      const record = Object.freeze(out.value);
      done.set(key, { request: text, record });
      return ok(record);
    },
  };
  return ok(Object.freeze(operations));
}
