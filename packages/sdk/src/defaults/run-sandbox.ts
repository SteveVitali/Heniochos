/**
 * The `sandbox` field's per-run builder (D-T61-4's composition half; ADR-299; REQ-POS-1306). From the
 * admission seam's request (the run, its mode and its part sink; T94c binds the seam) it builds the
 * run's one sandbox core over the macOS backend:
 * - the variant: `read-only-workspace` for a `read-only` or `plan` run, `workspace` otherwise;
 * - the fence's recorder, appending `sandbox.fence.applied` through the run's part sink;
 * - the host's `macosFacts` as the core's platform, and its `checkHelper`;
 * - the orchestrator's environment, as the host port gives it, never a default;
 * - the imported secrets' names, so no command starts while one is back in that environment;
 * - the broker's keyed fingerprints of the run's bound secrets, read by the backend and by
 *   `spawnGuard`, the core's guard;
 * - the layout's roots and temp parent.
 * Off macOS no backend is built, so the core refuses with its own reason (`backend_missing` on
 * Linux, `os_unsupported` elsewhere), never a weaker backend.
 */
import type { RegisteredFingerprints, RunRef } from "@heniochos/contracts";
import type { AuthorizationGuard } from "@heniochos/contracts/authority";
import type { EventDraft, EventSink } from "@heniochos/contracts/run";
import type { RunMode } from "@heniochos/kernel";
import {
  type Sandbox,
  type SandboxProvider,
  type SandboxRecorder,
  createSandbox,
} from "@heniochos/sandbox";
import { type FenceRecorder, createMacosBackend, spawnGuard } from "@heniochos/sandbox/macos";
import type { CompositionHost, CompositionRoots } from "./host.js";

/** The committed body schema of `sandbox.fence.applied`, by id and the digest of its committed file (a test holds it equal). */
const FENCE_APPLIED = Object.freeze({
  id: "heniochos/sandbox-fence-applied@1",
  digest: "sha256:426df01951b16654535d6d90801651f6567caf6fe23cb1fd5374d23d0bb568ae",
} as const);

/** What a run's sandbox is built from: the admission request's members and the run's other seams. */
export interface RunSandboxRequest {
  readonly run: RunRef;
  /** The run's mode (`kernel.strategy.bound`'s), which picks the profile variant. */
  readonly mode?: RunMode;
  /** The run's part sink, which takes the sandbox's own kinds (T64a); the fence's recorder appends through it. */
  readonly sink: EventSink;
  /** The sandbox core's recorder of admissions and references (D-T46-7; T94c binds it). */
  readonly record: SandboxRecorder;
  /** The broker client's keyed fingerprints of the run's bound secrets (`EgressBrokerHandle.fingerprints`; T94e binds the call). */
  readonly fingerprints?: RegisteredFingerprints;
  /** The decision point's authorization guard (D-T55-6's composition binding; T94c). */
  readonly authorizations?: AuthorizationGuard;
}
/** A run's sandbox core, and the backend it dispatches to (none off macOS). */
export interface RunSandbox {
  readonly sandbox: Sandbox;
  readonly provider?: SandboxProvider;
}

/** The fence's recorder over the run's part sink: one `sandbox.fence.applied` group, answered with its record. */
export function fenceRecorder(run: RunRef, sink: EventSink): FenceRecorder {
  return async (body) => {
    const draft: EventDraft = {
      kind: "sandbox.fence.applied",
      schema: { ...FENCE_APPLIED },
      payload: body,
    };
    const receipt = await sink.append([draft]);
    return { stream: { kind: "run", ref: run }, seq: receipt.last, hash: receipt.head.hash };
  };
}

/** Builds the run's sandbox over the host's facts and the installation's roots. */
export function buildRunSandbox(
  host: CompositionHost,
  roots: CompositionRoots,
  importedSecrets: readonly string[],
  request: RunSandboxRequest,
): RunSandbox {
  const facts = host.macosFacts();
  const fingerprints = () => request.fingerprints;
  const provider =
    facts.os === "darwin"
      ? createMacosBackend(
          {
            roots: roots.sandbox,
            temp: roots.temp,
            variant:
              request.mode === "read-only" || request.mode === "plan"
                ? "read-only-workspace"
                : "workspace",
            importedSecrets,
          },
          {
            record: fenceRecorder(request.run, request.sink),
            fingerprints,
            environment: host.environment(),
            facts: () => facts,
            helper: () => host.checkHelper(),
          },
        )
      : undefined;
  const sandbox = createSandbox(
    { run: request.run },
    {
      record: request.record,
      ...(provider ? { macos: provider } : {}),
      platform: () => facts,
      guard: spawnGuard(fingerprints),
      ...(request.authorizations ? { authorizations: request.authorizations } : {}),
    },
  );
  return Object.freeze({ sandbox, ...(provider ? { provider } : {}) });
}
