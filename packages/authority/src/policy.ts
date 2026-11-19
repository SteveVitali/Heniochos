/**
 * The policy document `heniochos/policy@1` and its layers (REQ-SEC-601, REQ-SEC-208; SD-106; S3 §3.6;
 * S7 §3.1–§3.4; ADR-131). A policy is closed inert data: `parsePolicy` takes an already-parsed value
 * (the compositions read the files, OQ-21 A; `authority` reads none) and refuses executable
 * configuration, secret values, interpolation and unknown fields, each with a typed code and the path
 * to it, before any field means anything.
 *
 * `resolvePolicy` layers the documents in the fixed precedence operator, user, definition, repository
 * (the run layer is minted by `authority` and is never an input). A user layer stays within the
 * operator's grants, a definition layer only requests, and a repository layer only tightens; a layer
 * that widens anything is rejected whole, which refuses the admission. A definition request no
 * operator or user grant covers becomes an `ask` grant in an interactive run; in an unattended run it
 * refuses admission when marked required and is dropped, with its outcome recorded, otherwise. Every
 * containment test is T29's one `contains`.
 */
import {
  type Digest,
  type Refusal,
  type Result,
  digest,
  err,
  findCredentials,
  ok,
  refusal,
} from "@heniochos/contracts";
import {
  APPROVAL_CLASSES,
  APPROVAL_SCOPES,
  type CapabilityRequirement,
  GRANT_SET_VOCABULARIES,
} from "@heniochos/contracts/authority";
import { type BoundFloor, bindFloor } from "./floor.js";
import { expandPresets } from "./presets.js";
import { verifierNotAdmitted } from "./presence.js";
import { contains, normalizeCapability } from "./scopes.js";

export const POLICY_SCHEMA = GRANT_SET_VOCABULARIES.policy;
/** The layers in precedence order (S3 §3.6). `run` is `authority`'s own, minted at run time, never an input. */
export const POLICY_LAYERS = ["operator", "user", "definition", "repository", "run"] as const;
export type PolicyLayer = (typeof POLICY_LAYERS)[number];
export type InputLayer = Exclude<PolicyLayer, "run">;
/** The engineering bounds a document is refused at, before evaluation (S7 §3.4); a policy is never truncated into a wider one. */
export const POLICY_LIMITS = Object.freeze({
  maxEntries: 4096,
  maxDepth: 32,
  maxNodes: 262_144,
  maxString: 65_536,
});
/** Members that load or run something, refused as executable configuration wherever they appear (YAML merge keys and includes among them). */
export const EXECUTABLE_MEMBERS: readonly string[] = Object.freeze(
  "<< $ref $include $import import require extends hook hooks script eval code function command shell".split(
    " ",
  ),
);
/** Interpolation and template forms, refused in any string: `${…}`, `$NAME`, `$(…)`, `{{…}}`, `%{…}`, `<%…`. */
const INTERPOLATION = /\$\{|\$\(|\$[A-Za-z_]|\{\{|%\{|<%/u;

export type GrantMode = "permit" | "ask";
export type ApprovalClass = (typeof APPROVAL_CLASSES)[number];
export interface PolicyGrant {
  readonly capability: CapabilityRequirement;
  readonly mode: GrantMode;
  readonly approvalClass?: ApprovalClass;
  readonly id?: string;
}
export interface PolicyRequest {
  readonly capability: CapabilityRequirement;
  readonly mode?: GrantMode;
  readonly required: boolean;
}
export interface PolicyForbid {
  readonly capability: CapabilityRequirement;
  readonly id?: string;
}
export interface PolicyApprovals {
  readonly classes?: Readonly<Partial<Record<ApprovalClass, readonly string[]>>>;
  readonly standing?: {
    readonly allowed: boolean;
    readonly maxScope: (typeof APPROVAL_SCOPES)[number];
  };
}
/** A parsed `policy@1` document: closed, frozen, with the digest of its canonical form. */
export interface PolicyDocument {
  readonly schema: typeof POLICY_SCHEMA;
  readonly presets: readonly string[];
  readonly defaults?: { readonly unmatched: "ask" | "deny" };
  readonly forbid: readonly PolicyForbid[];
  readonly grants: readonly PolicyGrant[];
  readonly requests: readonly PolicyRequest[];
  readonly approvals?: PolicyApprovals;
  readonly floor?: { readonly lift: readonly string[] };
  readonly digest: Digest;
}

type Path = (string | number)[];
const fail = (code: string, reason: string, path: Path): Result<never, Refusal> =>
  err(refusal(code, reason, path));
const isPlain = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" &&
  v !== null &&
  !Array.isArray(v) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(v) as object | null);
const own = (o: object, k: string | number): unknown =>
  (Object.getOwnPropertyDescriptor(o, k) as PropertyDescriptor | undefined)?.value;

/** The inertness walk: plain JSON data only, within the bounds, with no executable member, interpolation or credential anywhere. */
function inert(root: unknown): Refusal | null {
  const stack: { v: unknown; path: Path }[] = [{ v: root, path: [] }];
  for (let n = 1; stack.length > 0; n++) {
    const { v, path } = stack.pop() as { v: unknown; path: Path };
    if (n > POLICY_LIMITS.maxNodes || path.length > POLICY_LIMITS.maxDepth) {
      return refusal(
        "policy_too_large",
        "the document exceeds the policy bounds and is refused, never truncated",
        path,
      );
    }
    if (typeof v === "function" || typeof v === "symbol" || typeof v === "bigint") {
      return refusal(
        "policy_executable",
        "a policy is inert data: no code, no function and no non-JSON value",
        path,
      );
    }
    if (typeof v === "number" && !Number.isFinite(v)) {
      return refusal("policy_invalid", "a number in a policy is finite", path);
    }
    if (typeof v === "string") {
      if (v.length > POLICY_LIMITS.maxString) {
        return refusal("policy_too_large", "a string exceeds the policy bounds", path);
      }
      if (INTERPOLATION.test(v)) {
        return refusal(
          "policy_interpolation",
          "a policy has no interpolation, template or environment expansion",
          path,
        );
      }
      if (findCredentials(v).length > 0) {
        return refusal(
          "policy_secret",
          "a policy names secret handles and never holds a credential value",
          path,
        );
      }
    }
    if (typeof v !== "object" || v === null) {
      continue;
    }
    if (!Array.isArray(v) && !isPlain(v)) {
      return refusal(
        "policy_executable",
        "a policy is plain data: no class instance, date, pattern or other live object",
        path,
      );
    }
    if (
      Array.isArray(v) &&
      (Object.getPrototypeOf(v) !== Array.prototype || v.length > POLICY_LIMITS.maxEntries)
    ) {
      return refusal(
        v.length > POLICY_LIMITS.maxEntries ? "policy_too_large" : "policy_executable",
        "a list is plain data within the policy bounds",
        path,
      );
    }
    for (const k of Reflect.ownKeys(v)) {
      if (typeof k === "symbol") {
        return refusal("policy_executable", "a policy has no symbol members", path);
      }
      if (Array.isArray(v) && k === "length") {
        continue;
      }
      const d = Object.getOwnPropertyDescriptor(v, k) as PropertyDescriptor;
      if (!("value" in d)) {
        return refusal(
          "policy_executable",
          "a policy has no accessor: every member is a plain value",
          [...path, k],
        );
      }
      if (!Array.isArray(v) && EXECUTABLE_MEMBERS.includes(k)) {
        return refusal(
          "policy_executable",
          "a policy has no include, import, merge key, hook or code member",
          [...path, k],
        );
      }
      if (!Array.isArray(v) && (INTERPOLATION.test(k) || findCredentials(k).length > 0)) {
        return refusal(
          INTERPOLATION.test(k) ? "policy_interpolation" : "policy_secret",
          "a member name is inert text",
          [...path, k],
        );
      }
      stack.push({ v: d.value, path: [...path, Array.isArray(v) ? Number(k) : k] });
    }
  }
  return null;
}

/** An approval class's approvers: a non-empty list of approver kinds. */
const isApproverList = (v: unknown): boolean =>
  Array.isArray(v) &&
  v.length > 0 &&
  v.every((x) => ["human", "human-interactive", "policy", "reviewer"].includes(x as string));

/** Checks `v` as a record with exactly these members (optional ones marked `?`); an undeclared member is `policy_unknown_field`. */
function members(
  v: unknown,
  declared: readonly string[],
  path: Path,
): Result<Record<string, unknown>, Refusal> {
  if (!isPlain(v)) {
    return fail("policy_invalid", "a record is expected here", path);
  }
  const names = declared.map((m) => m.replace(/\?$/u, ""));
  for (const k of Object.keys(v)) {
    if (!names.includes(k)) {
      return fail("policy_unknown_field", `the member ${k} is not part of heniochos/policy@1`, [
        ...path,
        k,
      ]);
    }
  }
  for (const m of declared) {
    if (!m.endsWith("?") && own(v, m) === undefined) {
      return fail("policy_invalid", `the member ${m} is missing`, [...path, m]);
    }
  }
  return ok(v);
}
const list = (v: unknown, path: Path): Result<readonly unknown[], Refusal> =>
  v === undefined
    ? ok([])
    : Array.isArray(v)
      ? ok(v)
      : fail("policy_invalid", "a list is expected here", path);
const oneOf = <T>(v: unknown, values: readonly T[], path: Path): Result<T, Refusal> =>
  values.includes(v as T)
    ? ok(v as T)
    : fail("policy_invalid", `one of ${values.join(", ")}`, path);
const RULE_ID = /^[a-z0-9][a-z0-9./_-]{0,127}$/u;
const ruleId = (v: unknown, path: Path): Result<string | undefined, Refusal> =>
  v === undefined
    ? ok(undefined)
    : typeof v === "string" && RULE_ID.test(v)
      ? ok(v)
      : fail("policy_invalid", "a rule id is a short lower-case identifier", path);
function capability(
  entry: Record<string, unknown>,
  path: Path,
): Result<CapabilityRequirement, Refusal> {
  const c = normalizeCapability({ kind: own(entry, "kind"), scope: own(entry, "scope") });
  return c.ok ? c : fail(c.error.code, c.error.reason, [...path, ...(c.error.path ?? [])]);
}

const freeze = <T>(v: T): T => {
  if (typeof v === "object" && v !== null && !Object.isFrozen(v)) {
    for (const k of Reflect.ownKeys(v)) {
      freeze((v as Record<string | symbol, unknown>)[k]);
    }
    Object.freeze(v);
  }
  return v;
};

/**
 * Parses `value` as a `heniochos/policy@1` document. It refuses, with the path to the cause:
 * `policy_executable` (code, a live object, an accessor, an include, import, merge key or hook member),
 * `policy_secret` (a credential value), `policy_interpolation`, `policy_unknown_field`,
 * `policy_too_large`, and `policy_invalid` or a T29 scope code for any other value outside the form.
 */
export function parsePolicy(value: unknown): Result<PolicyDocument, Refusal> {
  try {
    const bad = inert(value);
    if (bad) {
      return err(bad);
    }
    const top = members(
      value,
      [
        "schema",
        "presets?",
        "defaults?",
        "forbid?",
        "grants?",
        "requests?",
        "approvals?",
        "floor?",
      ],
      [],
    );
    if (!top.ok) {
      return top;
    }
    const doc = top.value;
    if (own(doc, "schema") !== POLICY_SCHEMA) {
      return fail("policy_invalid", "the document's schema is heniochos/policy@1 exactly", [
        "schema",
      ]);
    }
    const presets = list(own(doc, "presets"), ["presets"]);
    if (!presets.ok) {
      return presets;
    }
    for (const [i, p] of presets.value.entries()) {
      if (
        typeof p !== "string" ||
        !/^heniochos\/preset\/[a-z][a-z0-9-]{0,63}@[1-9][0-9]{0,8}$/u.test(p)
      ) {
        return fail("policy_invalid", "a preset is named by its exact versioned id", [
          "presets",
          i,
        ]);
      }
    }
    let defaults: PolicyDocument["defaults"];
    if (own(doc, "defaults") !== undefined) {
      const d = members(own(doc, "defaults"), ["unmatched"], ["defaults"]);
      if (!d.ok) {
        return d;
      }
      const u = oneOf(own(d.value, "unmatched"), ["ask", "deny"] as const, [
        "defaults",
        "unmatched",
      ]);
      if (!u.ok) {
        return u;
      }
      defaults = { unmatched: u.value };
    }
    const entries = <T>(
      field: string,
      declared: readonly string[],
      read: (e: Record<string, unknown>, at: Path) => Result<T, Refusal>,
    ): Result<T[], Refusal> => {
      const xs = list(own(doc, field), [field]);
      if (!xs.ok) {
        return xs;
      }
      const out: T[] = [];
      for (const [i, x] of xs.value.entries()) {
        const e = members(x, declared, [field, i]);
        if (!e.ok) {
          return e;
        }
        const r = read(e.value, [field, i]);
        if (!r.ok) {
          return r;
        }
        out.push(r.value);
      }
      return ok(out);
    };
    const forbid = entries<PolicyForbid>("forbid", ["kind", "scope", "id?"], (e, at) => {
      const c = capability(e, at);
      const id = ruleId(own(e, "id"), [...at, "id"]);
      return !c.ok
        ? c
        : !id.ok
          ? id
          : ok({ capability: c.value, ...(id.value ? { id: id.value } : {}) });
    });
    if (!forbid.ok) {
      return forbid;
    }
    const grants = entries<PolicyGrant>(
      "grants",
      ["kind", "scope", "mode", "approvalClass?", "id?"],
      (e, at) => {
        const c = capability(e, at);
        if (!c.ok) {
          return c;
        }
        const mode = oneOf(own(e, "mode"), ["permit", "ask"] as const, [...at, "mode"]);
        if (!mode.ok) {
          return mode;
        }
        const cls =
          own(e, "approvalClass") === undefined
            ? ok(undefined)
            : oneOf(own(e, "approvalClass"), APPROVAL_CLASSES, [...at, "approvalClass"]);
        const id = ruleId(own(e, "id"), [...at, "id"]);
        return !cls.ok
          ? cls
          : !id.ok
            ? id
            : ok({
                capability: c.value,
                mode: mode.value,
                ...(cls.value ? { approvalClass: cls.value } : {}),
                ...(id.value ? { id: id.value } : {}),
              });
      },
    );
    if (!grants.ok) {
      return grants;
    }
    const requests = entries<PolicyRequest>(
      "requests",
      ["kind", "scope", "mode?", "required"],
      (e, at) => {
        const c = capability(e, at);
        if (!c.ok) {
          return c;
        }
        const mode =
          own(e, "mode") === undefined
            ? ok(undefined)
            : oneOf(own(e, "mode"), ["permit", "ask"] as const, [...at, "mode"]);
        if (!mode.ok) {
          return mode;
        }
        if (typeof own(e, "required") !== "boolean") {
          return fail("policy_invalid", "a request says whether it is required", [
            ...at,
            "required",
          ]);
        }
        return ok({
          capability: c.value,
          ...(mode.value ? { mode: mode.value } : {}),
          required: own(e, "required") as boolean,
        });
      },
    );
    if (!requests.ok) {
      return requests;
    }
    let approvals: PolicyApprovals | undefined;
    if (own(doc, "approvals") !== undefined) {
      const a = members(own(doc, "approvals"), ["classes?", "standing?"], ["approvals"]);
      if (!a.ok) {
        return a;
      }
      const out: {
        classes?: Partial<Record<ApprovalClass, readonly string[]>>;
        standing?: NonNullable<PolicyApprovals["standing"]>;
      } = {};
      if (own(a.value, "classes") !== undefined) {
        const c = members(
          own(a.value, "classes"),
          APPROVAL_CLASSES.map((k) => `${k}?`),
          ["approvals", "classes"],
        );
        if (!c.ok) {
          return c;
        }
        const classes = Object.entries(c.value);
        const malformed = classes.find(([, v]) => !isApproverList(v));
        if (malformed) {
          return fail("policy_invalid", "an approval class lists approver kinds", [
            "approvals",
            "classes",
            malformed[0],
          ]);
        }
        out.classes = Object.fromEntries(
          classes.map(([k, v]) => [k, [...new Set(v as string[])].sort()]),
        );
      }
      if (own(a.value, "standing") !== undefined) {
        const s = members(
          own(a.value, "standing"),
          ["allowed", "maxScope"],
          ["approvals", "standing"],
        );
        if (!s.ok) {
          return s;
        }
        const scope = oneOf(own(s.value, "maxScope"), APPROVAL_SCOPES, [
          "approvals",
          "standing",
          "maxScope",
        ]);
        if (!scope.ok) {
          return scope;
        }
        if (typeof own(s.value, "allowed") !== "boolean") {
          return fail("policy_invalid", "standing.allowed is a boolean", [
            "approvals",
            "standing",
            "allowed",
          ]);
        }
        out.standing = { allowed: own(s.value, "allowed") as boolean, maxScope: scope.value };
      }
      approvals = out;
    }
    let floor: PolicyDocument["floor"];
    if (own(doc, "floor") !== undefined) {
      const f = members(own(doc, "floor"), ["lift"], ["floor"]);
      if (!f.ok) {
        return f;
      }
      const lift = list(own(f.value, "lift"), ["floor", "lift"]);
      if (!lift.ok) {
        return lift;
      }
      if (!lift.value.every((x) => typeof x === "string")) {
        return fail("policy_invalid", "a lift names floor rules", ["floor", "lift"]);
      }
      floor = { lift: lift.value as string[] };
    }
    const body = {
      schema: POLICY_SCHEMA,
      presets: presets.value as string[],
      ...(defaults ? { defaults } : {}),
      forbid: forbid.value,
      grants: grants.value,
      requests: requests.value,
      ...(approvals ? { approvals } : {}),
      ...(floor ? { floor } : {}),
    };
    const d = digest(body);
    if (!d.ok) {
      return fail("policy_invalid", "the document has no canonical form", []);
    }
    return ok(freeze({ ...body, digest: d.value }));
  } catch {
    return fail("policy_executable", "the value could not be read as inert data", []);
  }
}

// ---- Layering (S3 §3.6) ----

export interface PolicyLayerInput {
  readonly layer: string;
  readonly document: unknown;
}
/** The run facts admission resolves under: interactive or unattended, an approval channel bound or not, and the floor's context. */
export interface AdmissionFacts {
  readonly mode: "interactive" | "unattended";
  readonly channel: boolean;
  readonly principal: string;
  readonly writableRoots: readonly string[];
}
export type GrantOrigin = "operator-policy" | "user-policy" | "preset" | "definition-request";
export interface ResolvedGrant {
  readonly capability: CapabilityRequirement;
  readonly mode: GrantMode;
  readonly approvalClass?: ApprovalClass;
  readonly issuer: "operator" | "user" | "authority";
  readonly origin: GrantOrigin;
  readonly layer: InputLayer;
  readonly policyDigest: Digest;
  readonly ruleId?: string;
}
export interface ResolvedForbid {
  readonly capability: CapabilityRequirement;
  readonly layer: InputLayer;
  readonly policyDigest: Digest;
  readonly ruleId?: string;
}
export type RequestOutcome = "granted-permit" | "granted-ask" | "dropped" | "refused";
/** What admission takes from the layers: grants, forbids, the bound floor, the unmatched default, each request's outcome, and every layer's digest. */
export interface PolicyResolution {
  readonly grants: readonly ResolvedGrant[];
  readonly forbids: readonly ResolvedForbid[];
  readonly floor: BoundFloor;
  readonly unmatched: "ask" | "deny";
  readonly outcomes: readonly {
    readonly request: PolicyRequest;
    readonly outcome: RequestOutcome;
  }[];
  readonly presets: readonly string[];
  readonly approvals: readonly {
    readonly layer: InputLayer;
    readonly approvals: PolicyApprovals;
  }[];
  readonly policyDigests: readonly { readonly layer: InputLayer; readonly digest: Digest }[];
  readonly mode: AdmissionFacts["mode"];
}

const RANK: Readonly<Record<GrantMode, number>> = { permit: 0, ask: 1 };
/** The unmatched default from least to most restrictive: a layer below the operator may only move it right. */
const UNMATCHED_RANK: Readonly<Record<"ask" | "deny", number>> = { ask: 0, deny: 1 };
const strictest = (modes: readonly GrantMode[]): GrantMode =>
  modes.some((m) => m === "ask") ? "ask" : "permit";
const widens = (path: Path, reason: string) =>
  fail("widening_layer", `the layer is rejected whole: ${reason}`, path);

/**
 * Resolves the layers for one admission. Refusals: `layer_unknown` (a source that is not a policy
 * layer, such as model or tool output), `layer_not_input` (the run layer), `layer_duplicate`, a
 * document's parse refusal, `layer_field_invalid` (a request in a layer that cannot request),
 * `widening_layer` (a user, definition or repository layer that widens: a grant beyond the layers
 * above, a floor change, a preset, an approval list, or a raised mode), a floor refusal, and
 * `admission_denied` (an unattended run with a required request no operator or user grant covers).
 * At C0, a grant or request of `sandbox.weaken` and a `human-interactive` grant are refused
 * `presence_verifier_not_admitted` in any layer (SD-111; T31).
 *
 * T56 (SD-116; ADR-206): each preset an operator or user layer names, and each preset of the run's
 * mode selection (`selected`, taken as the user layer's), expands into that layer's grants and forbids
 * with origin `preset`, a user layer's within the operator's grants; an unknown id refuses
 * `preset_unknown`. An overlay that makes the run unattended (`unattended@1`) resolves it unattended,
 * never the reverse, so the transition only removes authority.
 */
export function resolvePolicy(
  layers: readonly PolicyLayerInput[],
  facts: AdmissionFacts,
  selected: readonly string[] = [],
): Result<PolicyResolution, Refusal> {
  if (!Array.isArray(layers)) {
    return fail("policy_invalid", "the layers are a list", ["layers"]);
  }
  const docs = new Map<InputLayer, { doc: PolicyDocument; at: number }>();
  for (const [i, l] of layers.entries()) {
    const name = isPlain(l) ? own(l, "layer") : undefined;
    if (name === "run") {
      return fail(
        "layer_not_input",
        "the run layer is minted by authority from approvals, derivation and self-narrowing; no input supplies it",
        ["layers", i, "layer"],
      );
    }
    if (!(POLICY_LAYERS as readonly unknown[]).includes(name)) {
      return fail(
        "layer_unknown",
        "only operator, user, definition and repository documents are policy layers",
        ["layers", i, "layer"],
      );
    }
    if (docs.has(name as InputLayer)) {
      return fail("layer_duplicate", "each layer is given once", ["layers", i, "layer"]);
    }
    const doc = parsePolicy(own(l as object, "document"));
    if (!doc.ok) {
      return fail(doc.error.code, doc.error.reason, [
        "layers",
        i,
        "document",
        ...(doc.error.path ?? []),
      ]);
    }
    docs.set(name as InputLayer, { doc: doc.value, at: i });
  }
  const grants: ResolvedGrant[] = [];
  const forbids: ResolvedForbid[] = [];
  const approvals: PolicyResolution["approvals"][number][] = [];
  const presets: string[] = [];
  let unmatched: "ask" | "deny" = "ask";
  let unattended = false;
  const addPresets = (
    layer: "operator" | "user",
    ids: readonly string[],
    path: Path,
  ): Result<null, Refusal> => {
    const x = expandPresets(ids, Array.isArray(facts?.writableRoots) ? facts.writableRoots : []);
    if (!x.ok) {
      return fail(x.error.code, x.error.reason, [...path, ...(x.error.path ?? [])]);
    }
    const ceiling = grants.filter((g) => g.layer === "operator");
    for (const g of x.value.grants) {
      if (
        layer === "user" &&
        docs.has("operator") &&
        !ceiling.some((o) => contains(o.capability, g.capability) && RANK[g.mode] >= RANK[o.mode])
      ) {
        return widens(
          path,
          `the preset grant ${g.ruleId} lies outside the operator's grants or raises their mode`,
        );
      }
      grants.push({
        capability: g.capability,
        mode: g.mode,
        ...(g.approvalClass ? { approvalClass: g.approvalClass } : {}),
        issuer: layer,
        origin: "preset",
        layer,
        policyDigest: g.preset.digest,
        ruleId: g.ruleId,
      });
    }
    for (const f of x.value.forbids) {
      forbids.push({
        capability: f.capability,
        layer,
        policyDigest: f.preset.digest,
        ruleId: f.ruleId,
      });
    }
    unattended ||= x.value.unattended;
    for (const id of ids) {
      if (!presets.includes(id)) {
        presets.push(id);
      }
    }
    return ok(null);
  };
  for (const layer of ["operator", "user", "definition", "repository"] as const) {
    const entry = docs.get(layer);
    if (!entry) {
      const added =
        layer === "user" && selected.length > 0
          ? addPresets("user", selected, ["selection"])
          : ok(null);
      if (!added.ok) {
        return added;
      }
      continue;
    }
    const { doc } = entry;
    const at = (...p: Path): Path => ["layers", entry.at, "document", ...p];
    const base = (e: { readonly capability: CapabilityRequirement; readonly id?: string }) => ({
      capability: e.capability,
      layer,
      policyDigest: doc.digest,
      ...(e.id ? { ruleId: e.id } : {}),
    });
    // SD-111 (ADR-137): with no presence verifier, no layer grants or requests a weaker sandbox mode or offers the human-interactive class, so none becomes an unanswerable ask or an auto-approval.
    for (const [field, entries] of [
      ["grants", doc.grants],
      ["requests", doc.requests],
    ] as const) {
      for (const [i, e] of (entries as readonly (PolicyGrant | PolicyRequest)[]).entries()) {
        if (e.capability.kind === "sandbox.weaken") {
          return err(verifierNotAdmitted("a weaker sandbox mode", at(field, i)));
        }
        if ("approvalClass" in e && e.approvalClass === "human-interactive") {
          return err(
            verifierNotAdmitted(
              "the human-interactive approval class",
              at(field, i, "approvalClass"),
            ),
          );
        }
      }
    }
    if (layer !== "operator") {
      if (doc.floor) {
        return widens(at("floor"), "only an operator-scope policy changes the floor");
      }
      if (layer !== "user" && doc.presets.length > 0) {
        return widens(at("presets"), "a preset expands to grants");
      }
      if (layer !== "user" && doc.approvals) {
        return widens(at("approvals"), "a run's own layers never set who may approve");
      }
    }
    if (doc.defaults) {
      if (
        layer !== "operator" &&
        UNMATCHED_RANK[doc.defaults.unmatched] < UNMATCHED_RANK[unmatched]
      ) {
        return widens(at("defaults", "unmatched"), "it raises the unmatched default");
      }
      unmatched = doc.defaults.unmatched;
    }
    if (layer !== "definition" && doc.requests.length > 0) {
      return layer === "repository"
        ? widens(at("requests"), "a repository layer cannot request")
        : fail("layer_field_invalid", "only a definition layer requests", at("requests"));
    }
    for (const f of doc.forbid) {
      forbids.push(base(f));
    }
    if (layer === "operator" || layer === "user") {
      const ceiling = grants.filter((g) => g.layer === "operator");
      for (const [i, g] of doc.grants.entries()) {
        if (
          layer === "user" &&
          docs.has("operator") &&
          !ceiling.some((o) => contains(o.capability, g.capability) && RANK[g.mode] >= RANK[o.mode])
        ) {
          return widens(
            at("grants", i),
            "a user grant lies outside the operator's grants or raises their mode",
          );
        }
        grants.push({
          ...base(g),
          mode: g.mode,
          ...(g.approvalClass ? { approvalClass: g.approvalClass } : {}),
          issuer: layer,
          origin: layer === "operator" ? "operator-policy" : "user-policy",
        });
      }
      const added = addPresets(
        layer,
        layer === "user" ? [...doc.presets, ...selected] : doc.presets,
        at("presets"),
      );
      if (!added.ok) {
        return added;
      }
      if (doc.approvals) {
        approvals.push({ layer, approvals: doc.approvals });
      }
    } else if (layer === "definition") {
      if (doc.grants.length > 0) {
        return widens(at("grants", 0), "a definition layer only requests");
      }
    } else {
      for (const [i, g] of doc.grants.entries()) {
        const over = grants.find(
          (o) => o.mode === "permit" && contains(o.capability, g.capability),
        );
        if (g.mode !== "ask" || !over) {
          return widens(at("grants", i), "a repository layer only lowers a granted permit to ask");
        }
        grants.push({
          ...base(g),
          mode: "ask",
          ...(g.approvalClass ? { approvalClass: g.approvalClass } : {}),
          issuer: over.issuer,
          origin: over.origin,
        });
      }
    }
  }
  const operator = docs.get("operator")?.doc;
  const runMode =
    unattended && (facts?.mode === "interactive" || facts?.mode === "unattended")
      ? "unattended"
      : facts?.mode;
  const floor = bindFloor(
    { writableRoots: facts?.writableRoots, principal: facts?.principal, mode: runMode },
    operator?.floor
      ? { layer: "operator", policyDigest: operator.digest, lift: operator.floor.lift }
      : undefined,
  );
  if (!floor.ok) {
    return fail(
      floor.error.code,
      floor.error.reason,
      floor.error.code === "floor_context_invalid"
        ? [...(floor.error.path ?? [])]
        : ["layers", docs.get("operator")?.at ?? 0, "document", ...(floor.error.path ?? [])],
    );
  }
  const outcomes: { request: PolicyRequest; outcome: RequestOutcome }[] = [];
  const definition = docs.get("definition");
  for (const [i, q] of (definition?.doc.requests ?? []).entries()) {
    const covering = grants.filter(
      (g) => g.origin !== "definition-request" && contains(g.capability, q.capability),
    );
    const mode: GrantMode =
      covering.length > 0 ? strictest([q.mode ?? "permit", ...covering.map((g) => g.mode)]) : "ask";
    if (covering.length === 0 && runMode === "unattended") {
      if (q.required) {
        return fail(
          "admission_denied",
          "refused/denied, cause policy: a required request no operator or user grant covers cannot be asked in an unattended run",
          ["layers", definition?.at ?? 0, "document", "requests", i],
        );
      }
      outcomes.push({ request: q, outcome: "dropped" });
      continue;
    }
    grants.push({
      capability: q.capability,
      mode,
      layer: "definition",
      policyDigest: definition?.doc.digest as Digest,
      issuer: "authority",
      origin: "definition-request",
    });
    outcomes.push({ request: q, outcome: mode === "permit" ? "granted-permit" : "granted-ask" });
  }
  const order = ["operator", "user", "definition", "repository"] as const;
  return ok(
    freeze({
      grants,
      forbids,
      floor: floor.value,
      unmatched:
        unmatched === "ask" && runMode === "interactive" && facts.channel === true ? "ask" : "deny",
      outcomes,
      presets,
      approvals,
      policyDigests: order
        .filter((l) => docs.has(l))
        .map((l) => ({ layer: l, digest: (docs.get(l) as { doc: PolicyDocument }).doc.digest })),
      mode: runMode,
    }),
  );
}
