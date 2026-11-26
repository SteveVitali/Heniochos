/**
 * The local slice of the `SandboxProvider` interface every backend implements, the probe report, and
 * the checks over a backend's capability record (SD-090; ADR-176; REQ-SEC-500, -501, REQ-POS-604, -605,
 * -811; S2 §4.4 and §4.6). The record is T10's `heniochos/sandbox-capabilities@1`: what a backend
 * claims. A claim is never authority. The record alone can refuse a backend before a run starts, and
 * a grant it cannot enforce at configuration time; only the probe, run at admission under the run's
 * real profile, can admit one, and only for the dimensions it reports enforced.
 */
import {
  type CallOptions,
  type Digest,
  type EventStream,
  type Id,
  type Refusal,
  type RunRef,
  digest,
  unwrap,
} from "@heniochos/contracts";
import type { SandboxProfile } from "@heniochos/contracts/authority";
import {
  type ComputeFence,
  type ExecHandle,
  type HolderGeneration,
  type InteractiveExec,
  PREREQUISITES,
  PROBE_DIMENSIONS,
  type ProbeDimension,
  type ProbeReport,
  type SandboxCapabilities,
} from "@heniochos/contracts/compute";
import { refuse } from "./refusals.js";

/**
 * The probe report and its dimensions (S2's `ProbeReport`, refined by REQ-SEC-101 to name a failed
 * prerequisite) are `contracts/compute` records since T49 (ADR-188), so that `authority` reads a probe
 * at admission without importing `sandbox`; they are re-exported here unchanged in meaning.
 */
export {
  PROBE_DIMENSIONS,
  type DimensionProbe,
  type ProbeDimension,
  type ProbeReport,
} from "@heniochos/contracts/compute";

/** A placement as its backend knows it: the provider's id and what it serves. It never holds a credential. */
export interface SandboxSessionRef {
  readonly backend: string;
  readonly provider: string;
  readonly run: RunRef;
  readonly placement: Id<"placement">;
  readonly fence: HolderGeneration;
}
/** What `create` allocates and `setup` renders: one placement of one run under its admitted profile. */
export interface SandboxCreateRequest {
  readonly run: RunRef;
  readonly placement: Id<"placement">;
  readonly fence: HolderGeneration;
  readonly profile: SandboxProfile;
}

/**
 * A placement's handle as its backend returns it: T10's `ExecHandle`, and T82's `InteractiveExec`
 * for long-lived commands where the backend serves them (T82a; ADR-272). The core reaches a backend's
 * long-lived commands only through `interactive`, behind the same checks a command passes.
 */
export interface PlacementHandle extends ExecHandle {
  readonly interactive?: InteractiveExec;
}

/**
 * The provider interface, C0 local slice (REQ-SEC-500: create, resume, list by run, fence, delete
 * snapshot). Creation is split so that the core can record the reference before any fallible step:
 * `create` only allocates it, and `setup` renders the profile and starts the placement. A backend
 * declares whether its placements are file-only or execution-capable. Background start, snapshots,
 * terminals and ports are later slices.
 */
export interface SandboxProvider {
  readonly capabilities: SandboxCapabilities;
  readonly access: "file-only" | "execution-capable";
  probe(profile: SandboxProfile, options?: CallOptions): Promise<ProbeReport>;
  create(
    request: SandboxCreateRequest,
    options?: CallOptions,
  ): Promise<SandboxSessionRef | Refusal>;
  setup(
    reference: SandboxSessionRef,
    request: SandboxCreateRequest,
    options?: CallOptions,
  ): Promise<PlacementHandle | Refusal>;
  resume(reference: SandboxSessionRef, options?: CallOptions): Promise<PlacementHandle | Refusal>;
  list(by: { readonly run: RunRef }, options?: CallOptions): EventStream<SandboxSessionRef>;
  readonly fence: ComputeFence;
  deleteSnapshot(snapshot: string, options?: CallOptions): Promise<Refusal>;
}

/** A policy over backends that the record alone decides: the isolation classes it accepts. */
export interface BackendPolicy {
  readonly isolation?: readonly SandboxCapabilities["isolation"][];
}

/** Whether the record claims each dimension in full; a partial claim is no claim. */
const claims = (
  e: SandboxCapabilities["enforcement"],
): Readonly<Record<ProbeDimension, boolean>> => ({
  fsRead: e.fsRead.roots && e.fsRead.denyBelowRoot,
  fsWrite: e.fsWrite.roots && e.fsWrite.protectedPaths,
  net: e.net.denyAll,
  proc: e.proc.killTree,
  env: e.env.allowlistOnly,
});

export const capabilitiesDigest = (record: SandboxCapabilities): Digest =>
  unwrap(digest(record), "sandbox");
export const profileDigest = (profile: SandboxProfile): Digest =>
  unwrap(digest(profile), "sandbox");

/**
 * Refuses a backend from its record alone, before anything starts (REQ-POS-604, -605; REQ-ARCH-1005):
 * an executor without OS-level confinement is never a sandbox, no remote backend is placed at C0, the
 * policy's isolation classes bind, and a dimension the record does not claim cannot be enforced,
 * because at C0 every profile uses all five (an absent member is deny, and the credential forbids are in every profile).
 */
export function checkBackend(
  record: SandboxCapabilities,
  policy: BackendPolicy = {},
): Refusal | null {
  if (record.isolation === "none") {
    return refuse(
      "unconfined_backend",
      "an executor without OS-level confinement is never presented as a sandbox",
      ["isolation"],
    );
  }
  if (record.backend.location !== "local") {
    return refuse("remote_backend_unplaced", "no remote backend is placed at C0", [
      "backend",
      "location",
    ]);
  }
  if (policy.isolation && !policy.isolation.includes(record.isolation)) {
    return refuse(
      "backend_refused_by_policy",
      "the backend's isolation class is not one the policy accepts",
      ["policy", "isolation"],
    );
  }
  const claimed = claims(record.enforcement);
  const missing = PROBE_DIMENSIONS.find((d) => !claimed[d]);
  return missing
    ? refuse(
        "dimension_unclaimed",
        `the backend does not claim the ${missing} dimension, which every profile needs`,
        ["enforcement", missing],
      )
    : null;
}

/**
 * Refuses, at configuration time, a grant the backend cannot enforce (REQ-POS-811): a broker
 * allow-list on a backend whose network is all-or-nothing, or an endpoint kind its broker hop cannot
 * carry. Nothing is accepted and then ignored.
 */
export function checkProfile(record: SandboxCapabilities, profile: SandboxProfile): Refusal | null {
  const net = profile.net;
  if (net?.mode !== "broker") {
    return null;
  }
  const hop = record.enforcement.net.brokerHop;
  if (hop === "none") {
    return refuse(
      "grant_unenforceable",
      "a network allow-list needs a broker hop, and this backend's network is all-or-nothing",
      ["net"],
    );
  }
  const i = net.endpoints.findIndex((e) =>
    e.kind === "unix" ? hop !== "unix" : hop !== "loopback",
  );
  return i < 0
    ? null
    : refuse("grant_unenforceable", "the backend's broker hop cannot carry this endpoint kind", [
        "net",
        "endpoints",
        i,
      ]);
}

/**
 * Admits a profile on the probe's report alone (REQ-SEC-501, -101): the report must be for this
 * backend, this record and this profile, its level not `none`, and every dimension enforced; a
 * dimension that is not names the prerequisite that failed, and one that names none of REQ-SEC-101's
 * is a report this check cannot read.
 */
export function checkProbe(
  record: SandboxCapabilities,
  profile: SandboxProfile,
  report: ProbeReport,
): Refusal | null {
  if (
    report?.backend !== record.backend.id ||
    report.capabilities !== capabilitiesDigest(record) ||
    report.profile !== profileDigest(profile)
  ) {
    return refuse(
      "capability_probe_mismatch",
      "the probe report is not for this backend, record and profile",
      ["probe"],
    );
  }
  for (const d of PROBE_DIMENSIONS) {
    const p = report.dimensions?.[d];
    if (p?.state === "enforced") {
      continue;
    }
    if (
      p &&
      (p.state === "partial" || p.state === "none") &&
      (PREREQUISITES as readonly unknown[]).includes(p.prerequisite)
    ) {
      return refuse(
        "enforcement_unavailable",
        `the probe could not establish ${d}: ${p.prerequisite}; the record's claim is not authority`,
        ["probe", d, p.prerequisite],
      );
    }
    return refuse(
      "capability_probe_mismatch",
      p
        ? `the probe reports ${d} unenforced without naming a REQ-SEC-101 prerequisite`
        : `the probe reports nothing for ${d}, which the record claims`,
      ["probe", d],
    );
  }
  return report.level === "none"
    ? refuse("capability_probe_mismatch", "the probe reports no enforcement level", [
        "probe",
        "level",
      ])
    : null;
}
