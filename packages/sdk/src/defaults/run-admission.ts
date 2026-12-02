/**
 * The composed run's admission (D-T49-4; D-T90a-2's admission clause; D-T56-5's selection clause;
 * ADR-301). The kernel's admission seam builds one `createAuthority` per run, since neither its
 * `header` nor its `append` carries a run id, and admits the run with its facts, its definition and
 * repository layers, its one placement, the definition's mode as `selection`, and as `backend` a
 * factory over the composition's `sandbox(request)`. The order:
 * 1. the kernel calls `admit` before its header; authority probes the backend (the factory's
 *    provider, whose reports this seam keeps) and calls `deps.header` with `authority.grants.bound`;
 * 2. the seam answers `admitted` from inside `deps.header`, with those probe reports and that body;
 * 3. the kernel commits the header group and settles `deps.header` through `recorded`;
 * 4. authority's `admit` then returns the run's `RunAuthority`.
 * A refusal before the header is authority's, by its K1 cause. The egress half is egress's
 * `checkEnforceability` over the broker's report (`BROKER_ENFORCEMENT`), and the operator layer is the
 * host's identity's.
 * T94k.1 (ADR-321) admits each configured MCP server's `mcp-stdio` placement after the `exec` one,
 * checks the admission store against the workspace roots and every probed profile before answering
 * (`checkAdmissionStore`, refused `definition_invalid`), and gives the kernel's late admission
 * (ADR-320) when the run has one.
 */
import {
  type RecordRef,
  type Refusal,
  type Result,
  type RunRef,
  type StoreScope,
  refusal,
} from "@heniochos/contracts";
import type { AuthorizationGuard } from "@heniochos/contracts/authority";
import type { SandboxProfile } from "@heniochos/contracts/authority";
import type { ProbeReport } from "@heniochos/contracts/compute";
import type { EventDraft, EventSink, RunWriter } from "@heniochos/contracts/run";
import {
  type AdmissionFacts,
  type AuthorityConfig,
  type AuthorityDeps,
  type EnforcementBackend,
  type ModeRequest,
  type PlacementInput,
  type PolicyLayerInput,
  type RunAuthority,
  createAuthority,
} from "@heniochos/authority";
import { BROKER_ENFORCEMENT, checkEnforceability } from "@heniochos/egress";
import { checkAdmissionStore } from "@heniochos/instructions";
import type {
  AdmissionAnswer,
  AdmissionRequest,
  KernelAdmission,
  LateAdmissionAnswer,
} from "@heniochos/kernel";
import type { SandboxRecorder } from "@heniochos/sandbox";
import type { RunSandbox, RunSandboxRequest } from "./run-sandbox.js";

/** What one run's admission is built from. */
export interface RunAdmissionInputs {
  readonly scope: StoreScope;
  readonly config: AuthorityConfig;
  readonly identity?: AuthorityDeps["identity"];
  readonly ids: () => string;
  readonly facts: AdmissionFacts;
  readonly layers?: readonly PolicyLayerInput[];
  readonly placement: PlacementInput;
  /** The run's other placements, admitted after `placement`: each MCP server's `mcp-stdio` one (T94k.1). */
  readonly others?: readonly PlacementInput[];
  /** The admission store and the workspace roots it must lie outside, with every probed profile's roots (T94k.1). */
  readonly store?: { readonly admissions: string; readonly repositories: readonly string[] };
  /** The kernel's late admission, after the run's first `openTurn` (T94k.1; ADR-320). */
  readonly late?: (run: RunRef) => Promise<LateAdmissionAnswer>;
  readonly selection?: ModeRequest;
  readonly sandbox: (request: RunSandboxRequest) => Result<RunSandbox, Refusal>;
  /** The sandbox core's recorder and the fence's sink over the request's part sink. */
  readonly record: (sink: EventSink) => {
    readonly record: SandboxRecorder;
    readonly sink: EventSink;
  };
  readonly authorizations: AuthorizationGuard;
  /** The run's mode, for a resume's sandbox core (the kernel passes it at admission). */
  readonly mode?: RunSandboxRequest["mode"];
  /** SD-199's long-HITL check over the run's resolved envelope (`ledger`'s `longHitl`; T94f). */
  readonly hitl?: AuthorityDeps["hitl"];
  /** The run's writer, once its header committed: a mid-run grant change appends through it. */
  readonly writer: () => RunWriter | undefined;
}
/** The kernel's admission seam, and what it took: the run's authority and its sandbox. */
export interface RunAdmissionSeam extends KernelAdmission {
  readonly authority: () => RunAuthority | undefined;
  /** The run's authority once authority's `admit` has returned after its header settled; none if it refused (T94e). */
  readonly authorized: () => Promise<RunAuthority | undefined>;
  readonly sandbox: () => RunSandbox | undefined;
  /** The sandbox core's recorder admission built over the run's part sink. */
  readonly recorder: () => SandboxRecorder | undefined;
  /** The probe reports the run's admission answered with (T94j; ADR-317): its placement's enforcement. */
  readonly probes: () => readonly ProbeReport[];
  /**
   * A resume's form of the seam (T94f; ADR-307): the kernel calls no admission on a resume, so the
   * reopened authority is taken, and the run's sandbox core and recorder are built over `sink`, the
   * composition's part sink over the taken-over writer. `authority()` and `authorized()` then answer it.
   */
  readonly resumed: (authority: RunAuthority, sink: EventSink) => Refusal | null;
}

const refused = (
  cause: Extract<AdmissionAnswer, { kind: "refused" }>["cause"],
  why: Refusal,
): AdmissionAnswer => ({ kind: "refused", cause, refusal: why });

/** The run's admission seam over a per-run `createAuthority`. */
export function runAdmission(inputs: RunAdmissionInputs): RunAdmissionSeam {
  let authority: RunAuthority | undefined;
  let made: RunSandbox | undefined;
  let recorder: SandboxRecorder | undefined;
  let admitted: readonly ProbeReport[] = [];
  let settle: ((r: Result<RecordRef, Refusal>) => void) | undefined;
  let taken: (a: RunAuthority | undefined) => void = () => undefined;
  const authorized = new Promise<RunAuthority | undefined>((resolve) => {
    taken = resolve;
  });
  const append = async (draft: EventDraft): Promise<RecordRef> => {
    const writer = inputs.writer();
    if (!writer) {
      throw new RangeError("a grant change appends on a run whose header committed");
    }
    const receipt = await writer.append([draft]);
    return {
      stream: { kind: "run", ref: writer.run },
      seq: receipt.last,
      hash: receipt.head.hash,
    } as RecordRef;
  };
  return {
    authority: () => authority,
    authorized: () => authorized,
    sandbox: () => made,
    recorder: () => recorder,
    probes: () => admitted,
    resumed(reopened, sink) {
      const { record, sink: part } = inputs.record(sink);
      recorder = record;
      const r = inputs.sandbox({
        run: { scope: inputs.scope, run: reopened.runId } as RunRef,
        ...(inputs.mode ? { mode: inputs.mode } : {}),
        sink: part,
        record,
        authorizations: inputs.authorizations,
      });
      if (!r.ok) {
        taken(undefined);
        return r.error;
      }
      made = r.value;
      authority = reopened;
      taken(reopened);
      return null;
    },
    admit(request: AdmissionRequest): Promise<AdmissionAnswer> {
      return new Promise<AdmissionAnswer>((answer) => {
        const probes: ProbeReport[] = [];
        const profiles: SandboxProfile[] = [];
        const header: AuthorityDeps["header"] = (grantsBound) => {
          // The store lies outside every repository and every root a probed profile reaches (REQ-SEC-314).
          const store = inputs.store;
          const exposed = store
            ? checkAdmissionStore(store.admissions, { repositories: store.repositories, profiles })
            : undefined;
          if (exposed && !exposed.ok) {
            answer(refused("definition_invalid", exposed.error));
            return Promise.reject(new RangeError(exposed.error.reason));
          }
          admitted = [...probes];
          answer({ kind: "admitted", probes: admitted, grantsBound });
          return new Promise<RecordRef>((resolve, reject) => {
            settle = (r) => (r.ok ? resolve(r.value) : reject(new RangeError(r.error.reason)));
          });
        };
        const built = createAuthority(inputs.config, {
          store: inputs.scope,
          ids: inputs.ids,
          header,
          append,
          ...(inputs.hitl ? { hitl: inputs.hitl } : {}),
          egress: (policy) =>
            checkEnforceability(policy, BROKER_ENFORCEMENT) as ReturnType<
              NonNullable<AuthorityDeps["egress"]>
            >,
          ...(inputs.identity ? { identity: inputs.identity } : {}),
        });
        if (!built.ok) {
          taken(undefined);
          answer(refused("definition_invalid", built.error));
          return;
        }
        // Authority calls this inside `admit`, before the header: the provider it probes is the run's sandbox backend.
        const backend = (): EnforcementBackend | undefined => {
          const { record, sink } = inputs.record(request.sink);
          recorder = record;
          const r = inputs.sandbox({
            run: request.run,
            ...(request.mode ? { mode: request.mode } : {}),
            sink,
            record,
            authorizations: inputs.authorizations,
          });
          made = r.ok ? r.value : undefined;
          const provider = made?.provider;
          return provider
            ? {
                capabilities: provider.capabilities,
                probe: async (profile) => {
                  profiles.push(profile);
                  const report = await provider.probe(profile);
                  probes.push(report);
                  return report;
                },
              }
            : undefined;
        };
        built.value
          .admit({
            runId: request.run.run,
            facts: inputs.facts,
            ...(inputs.layers ? { layers: inputs.layers } : {}),
            placements: [inputs.placement, ...(inputs.others ?? [])],
            backend: backend as () => EnforcementBackend,
            ...(inputs.selection ? { selection: inputs.selection } : {}),
          })
          .then(
            (r) => {
              if (r.ok) {
                authority = r.value;
              } else {
                answer(refused(r.error.cause, r.error.refusal));
              }
              taken(authority);
            },
            () => {
              taken(undefined);
              answer(
                refused(
                  "definition_invalid",
                  refusal("admission_failed", "authority's admission threw"),
                ),
              );
            },
          );
      });
    },
    recorded(_run: RunRef, outcome: Result<RecordRef, Refusal>) {
      settle?.(outcome);
    },
    ...(inputs.late ? { late: inputs.late } : {}),
  };
}
