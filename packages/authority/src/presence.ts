/**
 * No presence verifier at C0 (SD-111; REQ-ARCH-1500, REQ-SEC-615, REQ-ARCH-806, REQ-PLAT-522,
 * REQ-POS-522; L6:407; S7:673; ADR-137). C0 admits no presence verifier, so the `human-interactive`
 * approval class is unavailable and nothing here can verify presence: every check below ends in a
 * typed refusal, never a fabricated pass, and never a prompt.
 *
 * - `checkApprovalClass` admits `routine` and `principal` and refuses `human-interactive` with
 *   `PRESENCE_VERIFIER_NOT_ADMITTED`, the code that names the missing verifier.
 * - `checkPresenceEvidence` refuses absent evidence, client-asserted evidence and each of the six
 *   signals that are never presence at any tier (`PRESENCE_NEGATIVES`); a well-formed proof is refused
 *   too, because its verifier is not admitted.
 * - `resolvePresence` gives an approval resolution's presence member: `not-required` when no admitted
 *   presence requirement applies, so offered evidence is never consumed, and a refusal for
 *   `human-interactive`. C0 never records `consumed`.
 * - `refuseWeakening` refuses each weaker sandbox mode, a command outside the sandbox and a provenance
 *   exception for want of the verifier, and a request to disable per-call approval of an unsandboxed
 *   command at every tier, with or without an unsafe acknowledgement. Each refusal is recorded on the
 *   run through the injected recorder before it returns.
 */
import {
  type ImmutableRef,
  type RecordRef,
  type Refusal,
  type Result,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import {
  APPROVAL_CLASSES,
  PRESENCE_VERIFIER_NOT_ADMITTED,
  type CapabilityRequirement,
  type Presence,
  type UnsandboxedExecution,
  type WEAKER_MODES,
} from "@heniochos/contracts/authority";
import type { ApprovalClass } from "./policy.js";
import { normalizeCapability } from "./scopes.js";

/** What is never presence evidence, at any tier (REQ-ARCH-1500; L6:407; REQ-HST-220's negative). */
export const PRESENCE_NEGATIVES = [
  "tty",
  "keystroke",
  "accessibility-automation",
  "active-socket",
  "peer-flag",
  "cookie",
] as const;
/** The provenance exceptions a human-interactive answer would have to approve (S7:471): a downgrade, and an absence waiver. */
export const PROVENANCE_EXCEPTIONS = ["downgrade", "absence"] as const;
export type WeakerMode = (typeof WEAKER_MODES)[number];

type Path = readonly (string | number)[];
const isObject = (v: unknown): v is Readonly<Record<string, unknown>> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isRecordRef = (r: unknown): r is RecordRef =>
  isObject(r) && typeof r.hash === "string" && Number.isSafeInteger(r.seq);

/** SD-111's refusal: what was asked for needs the presence verifier, which C0 does not admit. */
export const verifierNotAdmitted = (what: string, path: Path): Refusal =>
  refusal(
    PRESENCE_VERIFIER_NOT_ADMITTED,
    `${what} needs an admitted presence verifier, and C0 admits none`,
    path,
  );

/** An approval class, if C0 can offer it: `human-interactive` is refused for want of the presence verifier, and anything else is `invalid_params`. */
export function checkApprovalClass(approvalClass: unknown): Result<ApprovalClass, Refusal> {
  if (!(APPROVAL_CLASSES as readonly unknown[]).includes(approvalClass)) {
    return err(
      refusal("invalid_params", "an approval class is routine, principal or human-interactive", [
        "approvalClass",
      ]),
    );
  }
  return approvalClass === "human-interactive"
    ? err(verifierNotAdmitted("the human-interactive approval class", ["approvalClass"]))
    : ok(approvalClass as ApprovalClass);
}

/** A proof's shape (`heniochos/presence-proof@1`'s binding members): what a verifier would have issued. */
const isProof = (v: Readonly<Record<string, unknown>>): boolean =>
  isObject(v.verifier) &&
  ["principal", "session", "challenge", "target", "expiresAt"].every(
    (k) => typeof v[k] === "string",
  ) &&
  isObject(v.attestation);

/**
 * Presence evidence as a caller presents it. At C0 every answer is a refusal: `presence_absent`,
 * `presence_not_evidence` for one of `PRESENCE_NEGATIVES`, `presence_client_asserted` for anything
 * that is not a verifier's proof, and `PRESENCE_VERIFIER_NOT_ADMITTED` for a proof, whose verifier C0
 * does not admit. Being fresh, bound to the auth session, run and digest, and unused are checked only
 * after admission, so C0 never reaches them.
 */
export function checkPresenceEvidence(evidence: unknown): Result<never, Refusal> {
  if (evidence === undefined || evidence === null) {
    return err(
      refusal("presence_absent", "presence needs evidence, and none was given", ["evidence"]),
    );
  }
  const signal =
    typeof evidence === "string" ? evidence : isObject(evidence) ? evidence.kind : undefined;
  const negative = PRESENCE_NEGATIVES.find((n) => n === signal);
  if (negative) {
    return err(
      refusal(
        "presence_not_evidence",
        `a ${negative} signal is never presence evidence, at any tier`,
        ["evidence", "kind"],
      ),
    );
  }
  if (!isObject(evidence) || !isProof(evidence)) {
    return err(
      refusal(
        "presence_client_asserted",
        "client-asserted evidence is not presence; only an admitted verifier's bound, one-use proof is",
        ["evidence"],
      ),
    );
  }
  return err(verifierNotAdmitted("a presence proof", ["evidence", "verifier"]));
}

/** An approval resolution's presence input: the approval's class, its eligibility record, and any evidence offered with the answer. */
export interface PresenceResolution {
  readonly approvalClass: ApprovalClass;
  readonly eligibility: ImmutableRef;
  readonly evidence?: unknown;
}
/**
 * The resolution's presence member (REQ-ARCH-806). Presence is consumed only when an admitted presence
 * requirement applies; `routine` and `principal` carry none, so they record `not-required` and offered
 * evidence is left unconsumed. `human-interactive` would require it, and C0 cannot meet it, so it is
 * refused. C0 never records `consumed`.
 */
export function resolvePresence(input: PresenceResolution): Result<Presence, Refusal> {
  const c = checkApprovalClass(input?.approvalClass);
  if (!c.ok) {
    return c;
  }
  const e = input.eligibility;
  if (!isObject(e) || !isObject(e.schema) || typeof e.digest !== "string") {
    return err(
      refusal("invalid_params", "a resolution names its eligibility record", ["eligibility"]),
    );
  }
  return ok(Object.freeze({ kind: "not-required", eligibility: e }) as Presence);
}

/**
 * A request to weaken enforcement: a weaker sandbox mode (`sandbox.weaken` of any `WEAKER_MODES`
 * value), a command outside the sandbox (`exec` with `sandbox.weaken{mode:'none', placement:'exec'}`),
 * a provenance exception, or a request to disable per-call approval of an unsandboxed command.
 */
export type WeakeningRequest =
  | { readonly kind: "weaker-mode"; readonly requirement: CapabilityRequirement }
  | { readonly kind: "unsandboxed-command"; readonly execution: UnsandboxedExecution }
  | {
      readonly kind: "provenance-exception";
      readonly exception: (typeof PROVENANCE_EXCEPTIONS)[number];
    }
  | {
      readonly kind: "approval-disable";
      readonly backend: string;
      readonly acknowledgement?: "unsafe";
    };
/** The fact a refusal leaves on the run: structural fields only, so no argument-derived content is held inline. */
export interface WeakeningRefused {
  readonly request: WeakeningRequest["kind"] | "invalid";
  readonly mode?: WeakerMode;
  readonly exception?: (typeof PROVENANCE_EXCEPTIONS)[number];
  readonly acknowledged?: boolean;
  readonly refusal: Refusal;
}
/** Makes the refusal durable on the run and returns its committed record. */
export type WeakeningRecorder = (fact: WeakeningRefused) => Promise<RecordRef>;
/** A weakening request's outcome: always a refusal, with its record, or `null` when the recorder failed. It is never a prompt. */
export interface WeakeningOutcome {
  readonly refusal: Refusal;
  readonly record: RecordRef | null;
}

/** The refusal and its fact for one request; nothing here permits or asks. */
function weakening(request: unknown): WeakeningRefused {
  const r = isObject(request) ? request : {};
  switch (r.kind) {
    case "weaker-mode": {
      const c = normalizeCapability(r.requirement);
      if (c.ok && c.value.kind === "sandbox.weaken") {
        const mode = (c.value.scope as unknown as { mode: WeakerMode }).mode;
        return {
          request: "weaker-mode",
          mode,
          refusal: verifierNotAdmitted(`the weaker sandbox mode ${mode}`, ["requirement"]),
        };
      }
      break;
    }
    case "unsandboxed-command": {
      const x = isObject(r.execution) ? r.execution : {};
      const exec = normalizeCapability(x.exec);
      const weaken = normalizeCapability(x.weaken);
      const scope = weaken.ok ? (weaken.value.scope as unknown as Record<string, unknown>) : {};
      if (
        exec.ok &&
        exec.value.kind === "exec" &&
        weaken.ok &&
        weaken.value.kind === "sandbox.weaken" &&
        scope.mode === "none" &&
        scope.placement === "exec"
      ) {
        return {
          request: "unsandboxed-command",
          mode: "none",
          refusal: verifierNotAdmitted("running a command outside the sandbox", ["execution"]),
        };
      }
      break;
    }
    case "provenance-exception": {
      const exception = PROVENANCE_EXCEPTIONS.find((e) => e === r.exception);
      if (exception) {
        return {
          request: "provenance-exception",
          exception,
          refusal: verifierNotAdmitted(`a provenance ${exception} exception`, ["exception"]),
        };
      }
      break;
    }
    case "approval-disable":
      return {
        request: "approval-disable",
        acknowledged: r.acknowledgement !== undefined,
        refusal: refusal(
          "approval_disable_refused",
          "per-call approval of a command outside the sandbox is never disabled, with or without an unsafe acknowledgement",
          ["acknowledgement"],
        ),
      };
  }
  return {
    request: "invalid",
    refusal: refusal("invalid_params", "not a weakening request; it is refused all the same", []),
  };
}

/**
 * Refuses a weakening request (REQ-ARCH-1500, REQ-PLAT-522, REQ-POS-522) and records the refusal on
 * the run first. A weaker mode, an unsandboxed command and a provenance exception are refused with
 * `PRESENCE_VERIFIER_NOT_ADMITTED`; disabling per-call approval of an unsandboxed command is refused
 * `approval_disable_refused` whatever acknowledgement comes with it; anything else is `invalid_params`.
 */
export async function refuseWeakening(
  request: unknown,
  record: WeakeningRecorder,
): Promise<WeakeningOutcome> {
  const fact = Object.freeze(weakening(request));
  let ref: RecordRef | null = null;
  try {
    const r = typeof record === "function" ? await record(fact) : null;
    ref = isRecordRef(r) ? r : null;
  } catch {
    ref = null;
  }
  return Object.freeze({ refusal: fact.refusal, record: ref });
}
