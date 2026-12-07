/**
 * `authority`'s C0 entry point (SD-112; S3 §3.7, §3.12, §4.8; REQ-SEC-215, -216, -240, -438,
 * REQ-POS-518; ADR-186). `createAuthority` takes the host's configuration (its operator and user
 * policy layers, the protected roots, the broker's endpoints, the operator settings) and refuses one
 * that fails to parse or validate; no permissive default is substituted. `admit` resolves the run's
 * layers, compiles the bound version, probes the bound backend under each compiled profile and runs
 * the enforceability check. Only with no issue does it record `authority.grants.bound`, through the
 * injected header seam the composition places in the run's header group after the plan binding (the
 * ledger's order, ADR-186), and open the grant table; it returns a `RunAuthority` or a typed
 * `AdmissionRefusal` with every issue. A backend given as a factory is called and judged exactly as
 * one given as a value, so a factory never bypasses the check (P5 F23; REQ-POS-518).
 *
 * Every later grant-set change that adds or keeps authority is compiled and judged the same way before
 * its record, and refused with its issues; a revocation only removes authority and is never refused.
 * The run sees its grants only through `GrantSetView`; the table stays internal.
 *
 * T56 (SD-116; ADR-206): a run's mode selection is judged first, so a blanket mode or a long-HITL
 * wait is refused before anything is recorded and no run starts; its presets, with every preset the
 * host's layers name, expand into grants, and `authority.grants.bound` names each by reference (the
 * `heniochos/grant-preset@1` schema and the document's digest) beside the egress preset documents,
 * within `GRANTS_BOUND_LIMITS.presets`.
 */
import {
  type Digest,
  type JsonValue,
  type RecordRef,
  type Refusal,
  type Result,
  type SchemaRef,
  type StoreScope,
  canonicalize,
  digest,
  err,
  ok,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import {
  type EgressPreset,
  GRANTS_BOUND_LIMITS,
  type GrantIssued,
  type GrantRevoked,
  type GrantsBoundBodyV4R2,
  type ProtectedRoot,
  type STANDING_IMPORT_REFUSALS,
} from "@heniochos/contracts/authority";
import type { EventDraft, LongHitlRefusal } from "@heniochos/contracts/run";
import {
  type BrokerEndpoint,
  type CompiledAuthority,
  PLACEMENT_KINDS,
  type PlacementInput,
  compileAuthority,
} from "./compile.js";
import { CUSTODY_PURPOSES } from "./custody.js";
import {
  type EgressCheck,
  type EnforceabilityIssue,
  type EnforcementBackend,
  checkEnforceability,
  causeOf,
} from "./enforce.js";
import {
  type Grant,
  type GrantChange,
  type GrantSetView,
  type GrantTable,
  type NarrowingProposal,
  type ReopenedSet,
  type RevocationCause,
  openGrantTable,
} from "./grants.js";
import { ADMISSION_SCHEMAS, grantRevokedDraft } from "./kinds.js";
import type { OperatorLayer, OperatorSettings } from "./operator.js";
import {
  type AdmissionFacts,
  type PolicyLayerInput,
  type PolicyResolution,
  parsePolicy,
  resolvePolicy,
} from "./policy.js";
import { verifierNotAdmitted } from "./presence.js";
import { GRANT_PRESETS, type HitlCheck, type ModeRequest, selectMode } from "./presets.js";

/** The host's configuration: its own policy layers (operator and user), the protected roots as data, the broker's endpoints and the operator settings. */
export interface AuthorityConfig {
  readonly policies?: readonly PolicyLayerInput[];
  readonly roots: readonly ProtectedRoot[];
  readonly broker?: readonly BrokerEndpoint[];
  readonly operator?: OperatorSettings;
}
export interface AuthorityDeps {
  readonly store: StoreScope;
  readonly ids: () => string;
  /** Places `authority.grants.bound` in the run's header group (`RunHeader.grantsBound`) and returns its committed record. */
  readonly header: (grantsBound: {
    readonly schema: SchemaRef;
    readonly payload: GrantsBoundBodyV4R2;
  }) => Promise<RecordRef>;
  /** Appends a mid-run grant change's draft, such as `authority.grant.revoked`, and returns its committed record. */
  readonly append?: (draft: EventDraft) => Promise<RecordRef>;
  /** The trusted host's operator-layer binder (`LocalIdentity.bindOperatorLayer`). */
  readonly identity?: {
    bindOperatorLayer(
      floor: PolicyResolution["floor"],
      settings?: OperatorSettings,
    ): Result<OperatorLayer, Refusal>;
  };
  /** The egress half of the check, which the composition binds to its enforcer (egress's `checkEnforceability`). */
  readonly egress?: EgressCheck;
  /** SD-199's long-HITL check over the run's execution envelope, which a selection's approval wait is judged by (`ledger`'s `longHitl` with the policy bound). */
  readonly hitl?: HitlCheck;
}
/** One run's admission: its id and facts, its own definition and repository layers, its placements, the bound backend (or a factory for it) and any fallback asked for. */
export interface RunAdmission {
  readonly runId: string;
  readonly facts: AdmissionFacts;
  readonly layers?: readonly PolicyLayerInput[];
  readonly placements?: readonly PlacementInput[];
  readonly backend?: EnforcementBackend | (() => EnforcementBackend | Promise<EnforcementBackend>);
  readonly fallback?: "remote" | "local-vm" | "human-interactive";
  /** The run's start request for its mode (T56): the sandbox preset, mediation mode and execution profile, judged by `selectMode`. */
  readonly selection?: ModeRequest;
  /** Standing grants another run minted that this admission would reload (REQ-SEC-220): refused `standing-import-unavailable` at C0 (OQ-09; T58). */
  readonly standing?: readonly GrantIssued[];
}
/** Why admission refused: the typed refusal, its K1 reason (S3 §3.7) and every enforceability issue. */
export interface AdmissionRefusal {
  readonly refusal: Refusal;
  readonly cause:
    "denied" | "enforcement_unavailable" | "definition_invalid" | "unsupported_requirement";
  readonly issues: readonly EnforceabilityIssue[];
  /** SD-199's value, unchanged, when a long-HITL wait was refused (OQ-12 A). */
  readonly hitl?: LongHitlRefusal;
  /** The v4 use refusal, unchanged, when the run would reload a standing grant: cross-run import is refused at C0 (OQ-09; REQ-ARCH-1008; T58). */
  readonly standing?: (typeof STANDING_IMPORT_REFUSALS)[1];
}
/** A run's authority after admission: its bound record, the read-only view, the cached compile per version, and the grant-set changes, each judged before its record. */
export interface RunAuthority {
  readonly runId: string;
  readonly bound: RecordRef;
  view(): GrantSetView;
  compile(): CompiledAuthority;
  /** How many versions were compiled; a version compiled once is served from its cache. */
  compiles(): number;
  narrow(p: NarrowingProposal): Promise<Result<GrantSetView, AdmissionRefusal>>;
  revoke(grant: string, cause: RevocationCause): Promise<Result<GrantSetView, AdmissionRefusal>>;
}
export interface Authority {
  admit(r: RunAdmission): Promise<Result<RunAuthority, AdmissionRefusal>>;
}

/** Each run's grant table, kept off the package index (ADR-133); this module's `tableOf` is for the approval stages (T57, T58) and the tests. */
const TABLES = new WeakMap<RunAuthority, GrantTable>();
export const tableOf = (run: RunAuthority): GrantTable | undefined => TABLES.get(run);
const ID = /^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u;
const absolute = (p: unknown): p is string =>
  typeof p === "string" &&
  p.startsWith("/") &&
  !p.includes("\u0000") &&
  (p === "/" ||
    p
      .slice(1)
      .split("/")
      .every((s) => s !== "" && s !== "." && s !== ".."));
const refused = (
  r: Refusal,
  cause: AdmissionRefusal["cause"] = "definition_invalid",
  issues: readonly EnforceabilityIssue[] = [],
): AdmissionRefusal => Object.freeze({ refusal: r, cause, issues });
/** What a reopen brings in place of a policy resolution: the recorded resolution, operator layer, set and record (T94f). */
interface Reopen {
  readonly resolution: PolicyResolution;
  readonly operator?: OperatorLayer;
  readonly set: ReopenedSet;
  readonly ref: RecordRef;
}
type Reopener = (
  r: RunAdmission,
  recorded: Reopen,
) => Promise<Result<RunAuthority, AdmissionRefusal>>;
/** Each authority's reopen, kept off its interface (a member there would change `Authority`'s signature). */
const REOPENS = new WeakMap<Authority, Reopener>();
/** A run's authority records, as the composition reads them from the run's stream (T94f; ADR-306). */
export interface RecordedAuthority {
  readonly runId: string;
  /** The run's `authority.grants.bound` record: its committed reference, its schema and its body. */
  readonly bound: {
    readonly ref: RecordRef;
    readonly schema: { readonly id: string };
    readonly payload: unknown;
  };
  /** The run's later `authority.grant.revoked` bodies in commit order; a mint's `authority.grant.issued` is T94j's. */
  readonly revoked?: readonly GrantRevoked[];
  /** The run's placements, compiled as at admission. */
  readonly placements?: readonly PlacementInput[];
  /** The bound backend, which judges a later narrowing; a revocation is never judged. */
  readonly backend?: RunAdmission["backend"];
}
/**
 * Reopens a run's `RunAuthority` from its records alone (T94f; ADR-306; REQ-RUN-400): the set its
 * revision-2 `authority.grants.bound` holds, with the recorded grant ids, and each later revocation
 * applied. No policy is resolved again and nothing is appended; each version's digest must equal its
 * record's. The table registers where `tableOf` finds it. Refusals: `schema_version_unsupported` (a run
 * recorded before revision 2), `body_invalid`, `digest_mismatch`, and `config_invalid` for an authority
 * `createAuthority` did not make.
 */
export async function reopenAuthority(
  authority: Authority,
  recorded: RecordedAuthority,
): Promise<Result<RunAuthority, AdmissionRefusal>> {
  const reopen = REOPENS.get(authority);
  if (!reopen) {
    return err(
      refused(
        refusal("config_invalid", "a reopen is over an authority createAuthority made", [
          "authority",
        ]),
      ),
    );
  }
  if (recorded?.bound?.schema?.id !== ADMISSION_SCHEMAS["authority.grants.bound"].id) {
    return err(
      refused(
        refusal(
          "schema_version_unsupported",
          "a run recorded before revision 2 of authority.grants.bound holds no grant set to reopen from the ledger",
          ["bound", "schema"],
        ),
        "unsupported_requirement",
      ),
    );
  }
  const body = recorded.bound.payload as Partial<GrantsBoundBodyV4R2> | undefined;
  const set = body?.set;
  if (
    !set ||
    !Array.isArray(set.grants) ||
    !Array.isArray(set.forbids) ||
    typeof set.floor?.digest !== "string" ||
    typeof body.grantSetDigest !== "string"
  ) {
    return err(
      refused(
        refusal("body_invalid", "the bound record's body holds the run's grant set", [
          "bound",
          "payload",
          "set",
        ]),
      ),
    );
  }
  const resolution = {
    grants: [],
    forbids: (
      set.forbids as readonly {
        readonly id: string;
        readonly layer: string;
        readonly capability: unknown;
      }[]
    ).map((f) => ({ ruleId: f.id, layer: f.layer, capability: f.capability })),
    floor: set.floor,
    unmatched: set.unmatched,
    outcomes: [],
    presets: [],
    approvals: [],
    policyDigests: [],
    mode: body.mode,
  } as unknown as PolicyResolution;
  return reopen(
    {
      runId: recorded.runId,
      facts: {} as AdmissionFacts,
      ...(recorded.placements ? { placements: recorded.placements } : {}),
      ...(recorded.backend ? { backend: recorded.backend } : {}),
    },
    {
      resolution,
      ...(set.operator ? { operator: set.operator as OperatorLayer } : {}),
      set: {
        grants: set.grants as readonly Grant[],
        digest: body.grantSetDigest,
        revoked: recorded.revoked ?? [],
      },
      ref: recorded.bound.ref,
    },
  );
}
const fromIssues = (issues: readonly EnforceabilityIssue[]): AdmissionRefusal => {
  const first = issues[0] as EnforceabilityIssue;
  return refused(
    refusal(first.code, `${issues.length} enforceability issue(s); the first: ${first.reason}`, [
      "issues",
      0,
    ]),
    causeOf(first.code),
    issues,
  );
};

/** Checks the host's configuration; a policy that does not parse, a missing custody or keystore root, or a malformed seam refuses here. */
function checkConfig(config: AuthorityConfig, deps: AuthorityDeps): Refusal | null {
  if (
    !deps ||
    typeof deps.header !== "function" ||
    typeof deps.ids !== "function" ||
    typeof deps.store !== "object"
  ) {
    return refusal(
      "config_invalid",
      "authority takes the store, an id source and the header seam",
      ["deps"],
    );
  }
  for (const [i, l] of (config?.policies ?? []).entries()) {
    if (l?.layer !== "operator" && l?.layer !== "user") {
      return refusal(
        "config_invalid",
        "the host configures the operator and user layers; a run brings its definition and repository layers",
        ["policies", i, "layer"],
      );
    }
    const doc = parsePolicy(l.document);
    if (!doc.ok) {
      return refusal(doc.error.code, doc.error.reason, [
        "policies",
        i,
        "document",
        ...(doc.error.path ?? []),
      ]);
    }
  }
  const roots: readonly ProtectedRoot[] = Array.isArray(config?.roots) ? config.roots : [];
  for (const [i, r] of roots.entries()) {
    if (!absolute(r?.root) || !["keystore", "custody", "secrets"].includes(r?.purpose)) {
      return refusal(
        "config_invalid",
        "a protected root is an absolute, resolved path of purpose keystore, custody or secrets",
        ["roots", i],
      );
    }
  }
  for (const purpose of CUSTODY_PURPOSES) {
    if (!roots.some((r) => r.purpose === purpose)) {
      return refusal(
        "config_invalid",
        `every profile denies the ${purpose} root, so the host configures it; it is never guessed`,
        ["roots"],
      );
    }
  }
  return null;
}

/** Whether absolute path `p` is `root` or inside it. */
const inside = (p: string, root: string): boolean =>
  root === "/" || p === root || p.startsWith(`${root}/`);

/**
 * Checks the run's placements: unique ids, C0 kinds, absolute workspace roots and forbids, and read-only
 * roots (T94n.5) that are absolute, resolved, an `exec` placement's, and apart from every workspace root.
 */
function checkPlacements(ps: readonly PlacementInput[]): Refusal | null {
  for (const [i, p] of ps.entries()) {
    if (!ID.test(p?.id ?? "")) {
      return refusal("config_invalid", "a placement is named by an identifier", [
        "placements",
        i,
        "id",
      ]);
    }
    if (!(PLACEMENT_KINDS as readonly unknown[]).includes(p.kind)) {
      return refusal(
        "feature_unavailable",
        "C0 compiles exec, mcp-stdio and browser placements; a component host and a hosted participant are refused at C0",
        ["placements", i, "kind"],
      );
    }
    if (
      !(p.workspace ?? []).every(absolute) ||
      !(p.forbids ?? []).every((f) => absolute(f?.path))
    ) {
      return refusal("config_invalid", "workspace roots and forbids are absolute, resolved paths", [
        "placements",
        i,
      ]);
    }
    const readOnly = p.readOnly ?? [];
    const workspaces = ps.flatMap((q) => q.workspace ?? []);
    const isApart = (r: string) => workspaces.every((w) => !inside(r, w) && !inside(w, r));
    if (
      (readOnly.length > 0 && p.kind !== "exec") ||
      !readOnly.every((r) => absolute(r) && r !== "/" && isApart(r))
    ) {
      return refusal(
        "config_invalid",
        "read-only roots are an exec placement's absolute, resolved paths, apart from every workspace root",
        ["placements", i, "readOnly"],
      );
    }
  }
  return null;
}

/**
 * Authority's C0 cap on `authority.grants.bound`'s encoded body (T94f; ADR-306): three quarters of one
 * 65,536-byte store record, the rest the envelope's headroom. The reference agent's measured at 22,122.
 */
export const GRANTS_BOUND_MAX_BYTES = 49_152;
const encodedBytes = (v: unknown): number => {
  const c = canonicalize(v as JsonValue);
  return c.ok ? new TextEncoder().encode(c.value).length : Number.POSITIVE_INFINITY;
};

/**
 * Revision 2 of the v4 body of `authority.grants.bound` for the bound change, with the enforcement
 * admission judged (D-T30-5, D-T31-4) and the run's grant set inline (T94f; ADR-306): the grants with
 * their ids, the policy forbids by the table's own ids, the bound floor, the unmatched default and the
 * operator layer, so a resume reopens the set from the ledger alone.
 */
function boundBody(
  change: Extract<GrantChange, { op: "bound" }>,
  resolution: PolicyResolution,
  compiled: CompiledAuthority,
  probe: Digest,
  presets: readonly EgressPreset[],
): GrantsBoundBodyV4R2 {
  const grantPresets = resolution.presets.map((id) => ({
    schema: { ...ADMISSION_SCHEMAS.grantPreset },
    digest: (GRANT_PRESETS[id] as { digest: Digest }).digest,
  }));
  const grantOf = (q: PolicyResolution["outcomes"][number]["request"]) =>
    change.grants.find(
      (g: Grant) =>
        g.origin === "definition-request" &&
        JSON.stringify({ kind: g.kind, scope: g.scope }) === JSON.stringify(q.capability),
    );
  return {
    grantSetDigest: change.digest,
    version: 1,
    vocabularies: {
      capability: "heniochos/capability@2",
      policy: "heniochos/policy@1",
      floor: "heniochos/floor@1",
    },
    floorDigest: change.floorDigest,
    policyDigests: [
      ...change.policyDigests.map((p) => p.digest),
      ...(change.operator ? [change.operator.digest] : []),
    ],
    presets: [
      ...grantPresets,
      ...presets.map((p) => ({ schema: { ...ADMISSION_SCHEMAS.preset }, digest: p.digest })),
    ],
    admissionOutcomes: change.outcomes.map((o) => {
      const g =
        o.outcome === "granted-permit" || o.outcome === "granted-ask"
          ? grantOf(o.request)
          : undefined;
      return {
        request: { ...o.request.capability, required: o.request.required },
        outcome: o.outcome,
        ...(g ? { grant: g.id } : {}),
      };
    }),
    enforcement: {
      probe: { schema: { ...ADMISSION_SCHEMAS.probe }, digest: probe },
      profileDigest: compiled.profileDigest,
      egressDigest: compiled.egressDigest,
    },
    mode: resolution.mode,
    standingImports: [],
    set: {
      grants: change.grants,
      forbids: resolution.forbids.map((f, i) => ({
        id: f.ruleId ?? `${f.layer}/forbid/${i}`,
        layer: f.layer,
        capability: f.capability,
      })),
      floor: resolution.floor,
      unmatched: resolution.unmatched,
      ...(change.operator ? { operator: change.operator } : {}),
    },
  } as unknown as GrantsBoundBodyV4R2;
}

/** The authority part for one host configuration; refuses a configuration that fails to parse or validate. */
export function createAuthority(
  config: AuthorityConfig,
  deps: AuthorityDeps,
): Result<Authority, Refusal> {
  const bad = checkConfig(config, deps);
  if (bad) {
    return err(bad);
  }
  const roots = [...config.roots];
  const broker = [...(config.broker ?? [])];
  const approvedSockets = broker.flatMap((e) => (e.kind === "unix" ? [e.path] : []));
  // One path for a fresh admission and a reopen (T94f): a reopen brings its recorded resolution, operator
  // layer and set, so no policy is resolved again and nothing is recorded.
  const admitWith = async (
    r: RunAdmission,
    recorded?: Reopen,
  ): Promise<Result<RunAuthority, AdmissionRefusal>> => {
    if (r?.fallback === "human-interactive") {
      return err(
        refused(
          verifierNotAdmitted("the per-call human-interactive sandbox.weaken fallback", [
            "fallback",
          ]),
          "unsupported_requirement",
        ),
      );
    }
    // OQ-09: a standing grant stays in its minting run; this backend cannot authenticate another run's digests, so nothing is recorded.
    if (r?.standing !== undefined && (!Array.isArray(r.standing) || r.standing.length > 0)) {
      return err(
        Object.freeze({
          ...refused(
            refusal(
              "standing_import_unavailable",
              "a standing grant is used only in the run that minted it at C0; cross-run import is round 2's",
              ["standing"],
            ),
            "unsupported_requirement",
          ),
          standing: "standing-import-unavailable" as const,
        }),
      );
    }
    if (r?.fallback !== undefined) {
      return err(
        refused(
          refusal(
            "feature_unavailable",
            "the remote (C1) and local VM (C2) fallbacks are not built at C0; there is no unsandboxed fallback",
            ["fallback"],
          ),
          "unsupported_requirement",
        ),
      );
    }
    const layers = r?.layers ?? [];
    const own = layers.findIndex((l) => l?.layer !== "definition" && l?.layer !== "repository");
    if (own >= 0) {
      return err(
        refused(
          refusal(
            "layer_unknown",
            "a run brings only its definition and repository layers; the operator and user layers are the host's",
            ["layers", own, "layer"],
          ),
        ),
      );
    }
    const selection = r.selection === undefined ? undefined : selectMode(r.selection, deps.hitl);
    if (selection && !selection.ok) {
      const { refusal: why, hitl } = selection.error;
      return err(
        Object.freeze({
          ...refused(
            why,
            ["invalid_params", "preset_unknown"].includes(why.code)
              ? "definition_invalid"
              : "unsupported_requirement",
          ),
          ...(hitl ? { hitl } : {}),
        }),
      );
    }
    const resolution = recorded
      ? ok(recorded.resolution)
      : resolvePolicy(
          [...(config.policies ?? []), ...layers],
          r.facts,
          selection?.ok ? selection.value.presets : [],
        );
    if (!resolution.ok) {
      const e = resolution.error;
      return err(
        refused(
          e,
          e.code === "admission_denied" ? "denied" : "definition_invalid",
          e.code === "widening_layer"
            ? [{ code: "widening_layer", rule: (e.path ?? []).join("/"), reason: e.reason }]
            : [],
        ),
      );
    }
    const placements = [...(r.placements ?? [])];
    const placementBad = checkPlacements(placements);
    if (placementBad) {
      return err(refused(placementBad));
    }
    if (
      resolution.value.presets.length +
        placements.reduce((n, p) => n + (p.presets ?? []).length, 0) >
      GRANTS_BOUND_LIMITS.presets
    ) {
      return err(
        refused(
          refusal(
            "bounds_exceeded",
            `authority.grants.bound names at most ${GRANTS_BOUND_LIMITS.presets} presets`,
            ["presets"],
          ),
        ),
      );
    }
    let operator: OperatorLayer | undefined = recorded?.operator;
    if (!recorded && deps.identity) {
      const layer = deps.identity.bindOperatorLayer(resolution.value.floor, config.operator);
      if (!layer.ok) {
        return err(refused(layer.error));
      }
      operator = layer.value;
    }
    let backend: EnforcementBackend | undefined;
    try {
      const b = typeof r.backend === "function" ? await r.backend() : r.backend;
      backend =
        b &&
        typeof b === "object" &&
        typeof b.capabilities === "object" &&
        typeof b.probe === "function"
          ? b
          : undefined;
    } catch {
      backend = undefined;
    }
    const cache = new Map<string, { compiled: CompiledAuthority; probe: Digest }>();
    let compiles = 0;
    let issues: readonly EnforceabilityIssue[] = [];
    // `compileView` reads it before the grant table exists, so it starts undefined.
    let ceiling: readonly Grant[] | undefined = undefined;
    // Decision 1's grants whose change passed (T94n.4a; ADR-348; worker ruling 1): the ceiling keeps each once the set holds it.
    const kept = new Map<string, Grant>();
    const presets = placements.flatMap((p) => p.presets ?? []);
    const compileView = (v: GrantSetView): Result<CompiledAuthority, Refusal> => {
      const key = `${v.version}:${v.digest}`;
      const hit = cache.get(key);
      if (hit) {
        return ok(hit.compiled);
      }
      const c = compileAuthority(v, { placements, roots, broker });
      if (c.ok) {
        compiles += 1;
        cache.set(key, { compiled: c.value, probe: unwrap(digest([]), "authority") });
      }
      return c;
    };
    const check = async (pending: GrantSetView, change: GrantChange): Promise<Refusal | null> => {
      issues = [];
      // A revocation only removes authority, so it is never refused (S3 §3.12): the operator's stop always takes effect.
      if (change.op === "revoked") {
        return null;
      }
      const c = compileView(pending);
      if (!c.ok) {
        return c.error;
      }
      const reports: Record<string, Awaited<ReturnType<EnforcementBackend["probe"]>>> = {};
      if (backend) {
        for (const p of c.value.placements) {
          try {
            reports[p.placement] = await backend.probe(p.profile);
          } catch {
            // A probe that fails reports nothing: every dimension is then missing.
          }
        }
      }
      // Decision 1's grant lies in no admitted grant, so its own change is judged against the ceiling plus it; every other check still runs.
      const own =
        change.op === "issued" &&
        change.basis === "default-ask" &&
        change.grant.kind === "net.connect" &&
        change.grant.origin === "approval"
          ? change.grant
          : undefined;
      const held = new Set<string>(pending.grants().map((g) => g.id.id));
      for (const [id, g] of kept) {
        if (ceiling && held.has(id)) {
          ceiling = [...ceiling, g];
          kept.delete(id);
        }
      }
      const found = checkEnforceability(c.value, pending, {
        ...(backend ? { backend: { capabilities: backend.capabilities, reports } } : {}),
        roots,
        approvedSockets,
        ...(deps.egress ? { egress: deps.egress } : {}),
        ...(ceiling ? { ceiling: own ? [...ceiling, own] : ceiling } : {}),
      });
      if (found.length > 0) {
        issues = found;
        return fromIssues(found).refusal;
      }
      if (own) {
        kept.set(own.id.id, own);
      }
      const probe = unwrap(
        digest(c.value.placements.map((p) => reports[p.placement] ?? null)),
        "authority",
      );
      (cache.get(`${pending.version}:${pending.digest}`) as { probe: Digest }).probe = probe;
      // The bound record holds the set inline (T94f): past the C0 cap, nothing is recorded.
      if (
        change.op === "bound" &&
        encodedBytes(boundBody(change, resolution.value, c.value, probe, presets)) >
          GRANTS_BOUND_MAX_BYTES
      ) {
        return refusal(
          "bounds_exceeded",
          `authority.grants.bound's encoded body holds at most ${GRANTS_BOUND_MAX_BYTES} bytes, inside one store record`,
          ["set"],
        );
      }
      // Only an approval's mint has a record body at C0: stage B commits it with its issuance result (T58; ADR-209). A derivation or a narrowing's replacement still has none.
      return change.op === "issued" && change.grant.origin !== "approval"
        ? refusal(
            "feature_unavailable",
            "a mid-run issued grant other than an approval's mint has no record body at C0",
            ["change"],
          )
        : null;
    };
    const record = async (change: GrantChange): Promise<RecordRef> => {
      if (change.op === "bound") {
        const hit = [...cache.values()].find(
          (x) => x.compiled.version === 1 && x.compiled.grantSet === change.digest,
        ) as { compiled: CompiledAuthority; probe: Digest };
        return deps.header({
          schema: { ...ADMISSION_SCHEMAS["authority.grants.bound"] },
          payload: boundBody(change, resolution.value, hit.compiled, hit.probe, presets),
        });
      }
      if (change.op === "revoked" && deps.append) {
        return deps.append(grantRevokedDraft(change.body));
      }
      throw new Error("unrecorded");
    };
    let bound: RecordRef | undefined = recorded?.ref;
    const table = await openGrantTable(
      resolution.value,
      {
        runId: r.runId,
        store: deps.store,
        ids: deps.ids,
        ...(operator ? { operator } : {}),
        check,
        record: async (change) => {
          const ref = await record(change);
          if (change.op === "bound") {
            bound = ref;
          }
          return ref;
        },
      },
      recorded?.set,
    );
    if (!table.ok) {
      return err(issues.length > 0 ? fromIssues(issues) : refused(table.error));
    }
    ceiling = table.value.view().grants();
    const t: GrantTable = table.value;
    const judged = async <T>(
      run: () => Promise<Result<T, Refusal>>,
    ): Promise<Result<T, AdmissionRefusal>> => {
      const out = await run();
      return out.ok ? out : err(issues.length > 0 ? fromIssues(issues) : refused(out.error));
    };
    const run: RunAuthority = {
      runId: r.runId,
      bound: bound as RecordRef,
      view: () => t.view(),
      compile: () => unwrap(compileView(t.view()), "authority"),
      compiles: () => compiles,
      narrow: (p) => judged(() => t.narrow(p)),
      revoke: (grant, cause) => judged(() => t.revoke(grant, cause)),
    };
    TABLES.set(run, t);
    return ok(Object.freeze(run));
  };
  const authority: Authority = Object.freeze({ admit: (r: RunAdmission) => admitWith(r) });
  REOPENS.set(authority, (r, recorded) => admitWith(r, recorded));
  return ok(authority);
}
