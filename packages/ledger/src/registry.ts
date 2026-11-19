/**
 * The kind registry runtime (SD-055; ADR-103; REQ-RUN-106, REQ-RUN-211, REQ-RUN-213, REQ-RUN-223;
 * R2 §3.3 `KindSpec`). It loads T5's generated kind table as it is, entry by entry, and admits a kind
 * only when its owner, versions, durability, retention, closed content slots, body cap, tier and
 * intent are all stated (D-T5-4), with any structural positions well formed and only on REQ-SEC-223's
 * six authority kinds (T56a; ADR-207). Each other entry stays registered but is refused at load with a
 * typed reason, so an append of it is refused too. An adopter's own `_<owner>.<noun>.<verb>` kinds
 * are registered locally with the same fields (REQ-RUN-215). Only an exact registered entry admits a
 * write (spec D.2): `admit` applies T5's exact-entry admission first.
 */
import {
  type KindSpec,
  type Refusal,
  type Result,
  admitKind,
  err,
  identifierPatterns,
  kindTable,
  ok,
  partIds,
  refusal,
} from "@heniochos/contracts";
import { AUTHORITY_EVENT_KINDS } from "@heniochos/contracts/authority";
import { parsePosition } from "./append.js";
import { mustAudit, taxonomyOf } from "./taxonomy.js";

export type Tier = "C0" | "C1" | "C2" | "C3";
export type Retention = "replay" | "audit" | "eval" | "debug" | "none";

/** A kind the registry admits: its table entry, as loaded, and its fields, every one stated. */
export interface LoadedKind {
  /** The table (or extension) entry itself, never copied or rewritten. */
  readonly spec: KindSpec;
  readonly kind: string;
  /** The part, or the extension's `_<owner>`, whose producer may append the kind. */
  readonly ownerPart: string;
  readonly versions: readonly number[];
  readonly durability: "durable" | "ephemeral";
  readonly retention: Retention;
  readonly contentSlots: readonly string[];
  /** The structural positions its entry declares (T56a; ADR-207), each skipping the content-field name check at that exact member; empty when it states none. */
  readonly structuralPositions: readonly string[];
  readonly maxBodyBytes: number;
  readonly tier: Tier;
  readonly intent: boolean;
}
/** A registered kind the loader refused, and why. */
export interface KindLoadRefusal {
  readonly kind: string;
  readonly refusal: Refusal;
}
export interface KindRegistry {
  /** The tier the registry was loaded at; a kind of a higher tier is refused. */
  readonly tier: Tier;
  get(kind: string): LoadedKind | undefined;
  /** The loaded kind an append of `kind` writes under, or the typed reason none is. */
  admit(kind: unknown): Result<LoadedKind, Refusal>;
  loaded(): readonly LoadedKind[];
  refused(): readonly KindLoadRefusal[];
}
export interface KindRegistryOptions {
  /** The generated kind table (default: `contracts`' `kindTable`). */
  readonly table?: readonly KindSpec[];
  /** The adopter's own `_`-prefixed kinds, each with every field stated. */
  readonly extensions?: readonly KindSpec[];
  readonly tier?: Tier;
}

const TIERS: readonly Tier[] = ["C0", "C1", "C2", "C3"];
const RETENTIONS: readonly string[] = ["replay", "audit", "eval", "debug", "none"];
const FIELD = new RegExp(identifierPatterns.fieldName, "u");
const KIND = new RegExp(identifierPatterns.eventKind, "u");
const STATED = [
  "owner",
  "durability",
  "versions",
  "retention",
  "contentSlots",
  "maxBodyBytes",
  "tier",
  "intent",
] as const;

/** The `_<owner>` of an extension kind `_<owner>.<noun>.<verb>`, where the owner is an npm scope or a reverse-DNS name; null when malformed. */
export function extensionOwner(kind: string): string | null {
  const segments = kind.split(".");
  return kind.startsWith("_") && KIND.test(kind) && segments.length >= 3
    ? segments.slice(0, -2).join(".")
    : null;
}

/** The part a first-party owner names: a part id, or the part before `/` (`authority/presence`); null when it names none. */
function ownerPartOf(owner: string): string | null {
  if (partIds.includes(owner)) {
    return owner;
  }
  const head = owner.split("/")[0] ?? "";
  return owner.includes("/") && partIds.includes(head) ? head : null;
}

/** The loader's verdict on one entry: the loaded kind, or why it is refused. */
function load(spec: KindSpec, tier: Tier, extension: boolean): Result<LoadedKind, Refusal> {
  const no = (code: string, reason: string, path: readonly (string | number)[] = []) =>
    err(refusal(code, reason, ["kinds", spec.kind, ...path]));
  if (extension && extensionOwner(spec.kind) === null) {
    return no(
      "extension_kind_malformed",
      "an extension kind is _<owner>.<noun>.<verb>, its owner an npm scope without @ or a reverse-DNS name",
    );
  }
  for (const field of STATED) {
    const value: unknown = spec[field];
    if (value === "unknown" || value === "" || value === undefined) {
      return no(
        "field_unstated",
        `the kind's ${field} is not stated, and a kind loads only with every field stated`,
        [field],
      );
    }
  }
  const ownerPart = extension ? spec.owner : ownerPartOf(spec.owner);
  if (ownerPart === null) {
    return no("owner_unresolved", "the kind's owner names no part, so no producer can append it", [
      "owner",
    ]);
  }
  if (extension && ownerPart !== extensionOwner(spec.kind)) {
    return no("owner_mismatch", "an extension kind is owned by the _<owner> it is spelled under", [
      "owner",
    ]);
  }
  const versions = spec.versions as readonly number[];
  if (
    !versions.every(
      (v, i) => Number.isSafeInteger(v) && v >= 1 && (i === 0 || v > (versions[i - 1] as number)),
    )
  ) {
    return no("kind_spec_invalid", "versions are increasing positive integers", ["versions"]);
  }
  const slots = spec.contentSlots as readonly string[];
  if (!slots.every((s) => FIELD.test(s)) || new Set(slots).size !== slots.length) {
    return no("kind_spec_invalid", "content slots are a closed list of distinct field names", [
      "contentSlots",
    ]);
  }
  // The table and extensions options bypass the generator, so the loader checks the positions itself (ADR-207).
  const positions: unknown = spec.structuralPositions ?? [];
  if (!Array.isArray(positions)) {
    return no("kind_spec_invalid", "structural positions are a closed list of body positions", [
      "structuralPositions",
    ]);
  }
  if (positions.length > 0 && !(AUTHORITY_EVENT_KINDS as readonly string[]).includes(spec.kind)) {
    return no(
      "kind_spec_invalid",
      "only REQ-SEC-223's six authority kinds declare structural positions",
      ["structuralPositions"],
    );
  }
  for (const [i, p] of positions.entries()) {
    const tokens = parsePosition(p);
    if (tokens === null) {
      return no(
        "kind_spec_invalid",
        "a structural position is a JSON Pointer to one member, never empty or the whole body",
        ["structuralPositions", i],
      );
    }
    if (positions.indexOf(p) !== i) {
      return no("kind_spec_invalid", "structural positions are distinct", [
        "structuralPositions",
        i,
      ]);
    }
    if (tokens.some((t) => slots.includes(t))) {
      return no(
        "kind_spec_invalid",
        "no segment of a structural position is a declared content slot",
        ["structuralPositions", i],
      );
    }
  }
  const maxBodyBytes = spec.maxBodyBytes as number;
  if (!Number.isSafeInteger(maxBodyBytes) || maxBodyBytes < 2) {
    return no("kind_spec_invalid", "the body cap is a byte count of at least an empty object's", [
      "maxBodyBytes",
    ]);
  }
  if (
    !RETENTIONS.includes(spec.retention) ||
    (spec.durability === "durable" && spec.retention === "none")
  ) {
    return no(
      "retention_invalid",
      "a durable kind keeps one of replay, audit, eval or debug retention",
      ["retention"],
    );
  }
  if (typeof spec.intent !== "boolean" || !TIERS.includes(spec.tier as Tier)) {
    return no("kind_spec_invalid", "the tier is C0 to C3 and the intent key a boolean", ["tier"]);
  }
  if (mustAudit(spec.kind) && (spec.durability !== "durable" || spec.retention !== "audit")) {
    return no(
      "audit_retention_required",
      "authority decisions, approvals and effect outcomes are durable with audit retention",
      ["retention"],
    );
  }
  const kindTier = spec.tier as Tier;
  if (TIERS.indexOf(kindTier) > TIERS.indexOf(tier)) {
    return no(
      "tier_above_registry",
      `the kind starts at ${kindTier}, above the registry's ${tier}`,
      ["tier"],
    );
  }
  if (kindTier === "C0" && taxonomyOf(spec.kind)?.c0 === false) {
    return no("outside_c0_taxonomy", "the kind's family starts at C1, outside the C0 taxonomy", [
      "tier",
    ]);
  }
  return ok({
    spec,
    kind: spec.kind,
    ownerPart,
    versions,
    durability: spec.durability as LoadedKind["durability"],
    retention: spec.retention as Retention,
    contentSlots: slots,
    structuralPositions: positions as readonly string[],
    maxBodyBytes,
    tier: kindTier,
    intent: spec.intent,
  });
}

/**
 * Loads the kind table (and the adopter's extensions) at `tier` (default C0). It never throws on an
 * entry: each is loaded or refused with a typed reason. A malformed extension, or one spelled outside
 * the `_` rule, is refused, never registered.
 */
export function loadKindRegistry(options: KindRegistryOptions = {}): KindRegistry {
  const tier = options.tier ?? "C0";
  const kinds = new Map<string, LoadedKind>();
  const refused: KindLoadRefusal[] = [];
  const extensions: KindSpec[] = [];
  const seen = new Set<string>();
  for (const [extension, specs] of [
    [false, options.table ?? kindTable],
    [true, options.extensions ?? []],
  ] as const) {
    for (const spec of specs) {
      if (seen.has(spec.kind)) {
        refused.push({
          kind: spec.kind,
          refusal: refusal("kind_duplicate", "a kind is registered once", ["kinds", spec.kind]),
        });
        continue;
      }
      seen.add(spec.kind);
      const r = load(spec, tier, extension);
      if (r.ok) {
        kinds.set(spec.kind, r.value);
      } else {
        refused.push({ kind: spec.kind, refusal: r.error });
      }
      // A well-spelled extension is registered even when refused at load, so its append reads `kind_unloaded`.
      if (extension && extensionOwner(spec.kind) !== null) {
        extensions.push(spec);
      }
    }
  }
  const why = new Map(refused.map((r) => [r.kind, r.refusal]));
  return {
    tier,
    get: (kind) => kinds.get(kind),
    admit(kind) {
      if (typeof kind === "string" && kind.startsWith("_") && extensionOwner(kind) === null) {
        return err(
          refusal("extension_kind_malformed", "an extension kind is _<owner>.<noun>.<verb>", [
            "kind",
          ]),
        );
      }
      const admitted = admitKind(kind, extensions);
      if (!admitted.ok) {
        return admitted;
      }
      const loaded = kinds.get(admitted.value.kind);
      if (loaded) {
        return ok(loaded);
      }
      const reason = why.get(admitted.value.kind);
      return err(
        refusal(
          "kind_unloaded",
          `the kind is registered but its entry was refused at load (${reason?.code ?? "not_loaded"})`,
          ["kind"],
        ),
      );
    },
    loaded: () => [...kinds.values()],
    refused: () => [...refused],
  };
}
