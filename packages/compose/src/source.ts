/**
 * The code-built plan `compose` resolves, and what resolving returns (SD-050, SD-051; ADR-107 to
 * ADR-110; spec §4.2; K7 §3.3, §4.3, §4.4 and §5.9). A plan is its base components in document
 * order, an ordered stack of overlays, the records of its bound seams, and the facts recorded beside
 * its digest. It is plain data: a component is its declaration from `contracts/compose`, never its
 * factory, so resolving runs no component code and imports nothing.
 */
import type { Digest, JsonObject, RunRef } from "@heniochos/contracts";
import type { AdmittedSubject } from "@heniochos/contracts/authority";
import type {
  ComponentDeclaration,
  ComponentPlacement,
  ResolvedPlan,
  RunSettings,
  SlotKey,
} from "@heniochos/contracts/compose";
import type { PlanBinding } from "@heniochos/contracts/run";
import type { ExecutionEnvelopeResolver } from "./envelope.js";
import type { DormantKnob, SandboxedExecRequest } from "./knobs.js";
import type { CredentialCheck } from "./secrets.js";

/** `<package>#<export>`: the package-scoped name of a component's code, never a bare string. */
export type ComponentKind = ComponentDeclaration["kind"];

/**
 * Where a component's code comes from, as the host states it; a component never states it about
 * itself. `application` is the host's own code, such as an inline closure. Absent, the digest
 * decides: an artifact an installed Heniochos release lists is first-party, and any other code is a
 * third-party or promoted package, placed only under an active admission (REQ-SEC-301).
 */
export type ComponentOrigin =
  { readonly kind: "application" } | { readonly kind: "model-authored"; readonly run: RunRef };

/** One use of a component in a code-built plan. */
export interface PlanComponent {
  readonly declaration: ComponentDeclaration;
  /** The digest of the code that runs: the installed package artifact, or a packed local build. Without it the plan is unidentified. */
  readonly implDigest?: Digest;
  /** The instance name an overlay replaces or excludes it by; its kind when not given. */
  readonly name?: string;
  /** The slot it fills, one of its declaration's `fills`; needed only when it declares more than one. */
  readonly slot?: SlotKey;
  /** The knob values set; every other declared knob takes its default. */
  readonly config?: JsonObject;
  /** The placement the host asks for; its declaration's when not given. Never moved by resolution. */
  readonly placement?: ComponentPlacement;
  readonly origin?: ComponentOrigin;
}

/**
 * One layer over the plan, applied in order. Its components replace the same-named component in
 * place, in the same slot, or join the plan; its exclusions then remove components by name.
 */
export interface PlanOverlay {
  readonly components?: readonly PlanComponent[];
  readonly exclude?: readonly string[];
  /** Editor text: never part of the plan or its digest. */
  readonly description?: string;
}

/**
 * The bound seams' records as a code-built plan holds them: the execution envelope either resolved,
 * or as `RunSettings` carries it, a profile plus overrides that compiling resolves (REQ-DX-140).
 */
export type PlanBindings = Omit<ResolvedPlan["bindings"], "envelope"> & {
  readonly envelope: ResolvedPlan["bindings"]["envelope"] | RunSettings["envelope"];
};

/**
 * What compiling may call and how strict it is: the injected envelope resolver, `budget`'s
 * `resolveEnvelope` (T43), never imported; the host's credential checks, run on every string of the
 * plan beside the credential-pattern set (T60's keyed fingerprints; SD-201); and `production`, set by
 * a production composition, which then refuses a plan marked `researchOnly` (REQ-DX-144).
 */
export interface CompileOptions {
  readonly resolveEnvelope?: ExecutionEnvelopeResolver;
  readonly credentialChecks?: readonly CredentialCheck[];
  readonly production?: boolean;
}

/** A plan built in code (K7 §5.9): what `toPlan` and `resolvePlan` take. */
export interface CodePlan {
  /** The base components, built-in and the host's own, in document order. */
  readonly components: readonly PlanComponent[];
  readonly overlays?: readonly PlanOverlay[];
  /** The bound seams' records, as the plan holds them: the run seams are bound here and never fill a slot. */
  readonly bindings: PlanBindings;
  /** A hosted participant's adapter and reported version; the version is recorded, never digested. */
  readonly hosted?: ResolvedPlan["hosted"];
  /** Facts recorded beside the plan digest, never in it (REQ-DX-141). */
  readonly beside?: { readonly priceTable?: Digest; readonly capabilities?: Digest };
  /** Editor text and annotations: never part of the plan or its digest. */
  readonly description?: string;
  readonly annotations?: JsonObject;
}

/** The run a plan is resolved for, and the current trust facts its placements are checked against. */
export interface ResolveContext extends CompileOptions {
  /** The run: its store scope is what an admission's scope must cover, and its id what a model-authored component must not share. */
  readonly run: RunRef;
  /** The artifact digests that installed Heniochos releases list: code with one of them is first-party. */
  readonly firstParty?: readonly Digest[];
  /** The admission the host holds for each installed component kind (`heniochos/admission@1`). */
  readonly admissions?: Readonly<Record<ComponentKind, AdmittedSubject>>;
  /** Revalidating the placements of a recorded plan on resume: a superseded admission still serves it. */
  readonly resume?: boolean;
}

/** One admission a resolved placement relied on: recorded beside the plan digest, never in it. */
export interface PlacementAdmission {
  readonly instance: string;
  readonly admission: AdmittedSubject["admission"];
}

/** A resolved plan, its digest, the binding recorded beside the digest, its creation order and the admissions it relied on. */
export interface PlanResolution {
  /** The canonical resolved plan, frozen. */
  readonly plan: ResolvedPlan;
  readonly planDigest: Digest;
  /** The run header's plan binding without the stored plan, which the assembly adds when it stores it. */
  readonly binding: Omit<PlanBinding, "plan">;
  /** Instance ids in creation order: each after every component it `requires`, plan order breaking ties. */
  readonly creation: readonly string[];
  /** Empty from `toPlan`, which checks no placement; from `resolvePlan`, one per admitted third-party placement. */
  readonly admissions: readonly PlacementAdmission[];
  /** Each knob the plan sets where its precondition cannot hold (K7 §5.6 rule 5): reported, never refused at C0. */
  readonly dormant: readonly DormantKnob[];
  /** Each executable the plan references, in plan order: argv data for a `sandboxed-exec` effect the run's `DecisionPoint` decides; compose runs none (REQ-KRN-211). */
  readonly exec: readonly SandboxedExecRequest[];
}
