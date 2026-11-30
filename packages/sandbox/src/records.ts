/**
 * The sandbox core's two run records (D-T46-7; S2 §4.8; ADR-301): the draft of an admission,
 * `sandbox.probe.recorded`, and of a placement's reference, `sandbox.session.created`, each under its
 * committed body schema. A composition's `SandboxRecorder` appends them on the run before the core
 * answers. A probe's facts are copied as they are, at most 16 short values: a report past that bound
 * is refused `bounds_exceeded`, so the record is never cut and the core answers `not_recorded`.
 */
import { type Refusal, type Result, err, ok, refusal } from "@heniochos/contracts";
import type {
  SandboxProbeRecordedBody,
  SandboxSessionCreatedBody,
} from "@heniochos/contracts/compute";
import type { EventDraft } from "@heniochos/contracts/run";
import type { SandboxSessionRef } from "./provider.js";
import type { SandboxAdmission } from "./sandbox.js";

/** The two records' committed body schemas, by id and the digest of each committed file (a test holds them equal). */
export const SANDBOX_RECORD_SCHEMAS = Object.freeze({
  "sandbox.probe.recorded": Object.freeze({
    id: "heniochos/sandbox-probe-recorded@1",
    digest: "sha256:b0428ac3418b290a07adabc36b6a8f7502284b935e9a2ef8c4ca449d51e9e903",
  }),
  "sandbox.session.created": Object.freeze({
    id: "heniochos/sandbox-session-created@1",
    digest: "sha256:b89bb51251a01b31aabe3d3098daf0f14adff1c12919d4eab8eb92a06276665a",
  }),
} as const);
const FACT_NAME = /^[a-z][a-zA-Z0-9]{0,63}$/u;
const MAX_FACTS = 16;
const MAX_FACT_LENGTH = 256;

/** `sandbox.probe.recorded`'s draft over an admission, or `bounds_exceeded` for facts past the body's bound. */
export function probeRecordedDraft(admission: SandboxAdmission): Result<EventDraft, Refusal> {
  const { probe } = admission;
  const facts = Object.entries(probe.facts);
  const over = facts.find(([k, v]) => !FACT_NAME.test(k) || v.length > MAX_FACT_LENGTH);
  if (facts.length > MAX_FACTS || over) {
    return err(
      refusal(
        "bounds_exceeded",
        `sandbox.probe.recorded holds at most ${MAX_FACTS} facts, each a camel-case name and at most ${MAX_FACT_LENGTH} characters`,
        ["admission", "probe", "facts", ...(over ? [over[0]] : [])],
      ),
    );
  }
  const body: SandboxProbeRecordedBody = {
    placement: admission.placement,
    backend: probe.backend,
    capabilities: admission.capabilities,
    profile: probe.profile,
    admission: admission.digest,
    at: probe.at,
    level: probe.level,
    enforcement: admission.enforcement,
    dimensions: probe.dimensions,
    facts: probe.facts,
    ...(probe.custody ? { custody: probe.custody } : {}),
  };
  return ok({
    kind: "sandbox.probe.recorded",
    schema: { ...SANDBOX_RECORD_SCHEMAS["sandbox.probe.recorded"] },
    payload: body,
  } as unknown as EventDraft);
}

/** `sandbox.session.created`'s draft over a placement's reference and the admission it serves. */
export function placementCreatedDraft(
  reference: SandboxSessionRef,
  admission: SandboxAdmission,
): EventDraft {
  const body: SandboxSessionCreatedBody = {
    backend: reference.backend,
    provider: reference.provider,
    placement: reference.placement,
    fence: reference.fence,
    capabilities: admission.capabilities,
    enforcement: admission.enforcement,
  };
  return {
    kind: "sandbox.session.created",
    schema: { ...SANDBOX_RECORD_SCHEMAS["sandbox.session.created"] },
    payload: body,
  } as unknown as EventDraft;
}
