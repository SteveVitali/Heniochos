/**
 * The `heniochos/fixture@1` contract and fixture admission (SD-049; REQ-PLAT-403; L7 §4.1, L7:797).
 *
 * A fixture bundle supplies a cell's controlled exogenous inputs, and its digest is the cell's
 * `fixtureDigest`. Every such input is fixed in the bundle: the clock, the id sequence, the random
 * algorithm and seed, the world seed, the transport order and the fault barriers. `admitFixture`
 * admits a bundle only when all of the following hold:
 * - its source and provenance are complete;
 * - every exogenous input is fixed;
 * - each model exchange carries its exact request identity, and each continuation its continuation
 *   identity, with an inline request's digest recomputed;
 * - its sanitation identity is named, and a sanitized release bundle is a new bundle with a
 *   transformation report;
 * - captured content is sealed from its first write (T11's `ContentRef`), never inline plaintext;
 * - no credential appears anywhere in it;
 * - it carries only its declared members, so no content rides outside them.
 * Synthetic fixtures carry no capture date. A captured one names the released paid leg it came from
 * (spec §3.8). Each issue names its rule and path, never a value.
 */
import {
  type ContentRef,
  type Digest,
  type Instant,
  type Issue,
  type JsonValue,
  type Result,
  canonicalize,
  digest,
  err,
  findCredentials,
  ok,
  unwrap,
} from "@heniochos/contracts";
import { isDigest, isInstant } from "./evidence.js";

export const FIXTURE_SCHEMA = "heniochos/fixture@1";
/** Content a fixture carries: inline, for synthetic content only, or sealed under its erasure scope's key. */
export type FixtureContent =
  | { readonly kind: "inline"; readonly value: JsonValue }
  | { readonly kind: "sealed"; readonly ref: ContentRef };
export interface FixtureSource {
  readonly kind: "synthetic" | "captured";
  readonly sourceRefs: readonly string[];
  readonly reviewer: string;
  /** The sanitizer's identity: the digest of the sanitation applied, or of the empty sanitation. */
  readonly sanitizationDigest: Digest;
  /** A sanitized release bundle: the bundle it was made from, and its transformation report. */
  readonly derivedFrom?: Digest;
  readonly transformationReport?: Digest;
  /** Captured only: when, through which adapter build, and in which released paid leg. */
  readonly capturedAt?: Instant;
  readonly adapterDigest?: Digest;
  readonly leg?: string;
}
/** What a replayed request must match exactly (L7 §4.1). */
export interface RequestIdentity {
  readonly route: string;
  readonly adapterRevision: string;
  readonly requestDigest: Digest;
  /** Present exactly when the exchange continues an earlier one: the continuation bytes' digest. */
  readonly continuationDigest?: Digest;
  readonly toolsDigest: Digest;
  readonly schemaDigest: Digest;
  readonly profileDigest: Digest;
  readonly purpose: string;
}
export interface FixtureFrame {
  readonly ordinal: number;
  /** The fault barrier this frame waits for. */
  readonly after?: string;
  readonly transportEvent: string;
  readonly bytes: FixtureContent;
}
export interface FixtureExchange {
  readonly identity: RequestIdentity;
  /** The index of the exchange this one continues. */
  readonly continues?: number;
  readonly request: FixtureContent;
  readonly frames: readonly FixtureFrame[];
  readonly usage: "reported" | "estimated" | "unknown";
  readonly terminal: string;
}
export interface FixtureFault {
  readonly position: string;
  readonly phase: "before" | "after";
  readonly action: "kill" | "drop" | "delay" | "corrupt";
}
export interface FixtureBundle {
  readonly schema: typeof FIXTURE_SCHEMA;
  readonly id: string;
  readonly version: number;
  readonly source: FixtureSource;
  readonly subject: {
    readonly contractDigest: Digest;
    readonly definitionDigest: Digest;
    readonly runtimeDigest: Digest;
  };
  readonly model: readonly FixtureExchange[];
  readonly clock: {
    readonly wallOrigin: Instant;
    readonly monotonicOrigin: number;
    readonly advances: readonly { readonly at: string; readonly byMs: number }[];
  };
  readonly ids: readonly string[];
  readonly rng: { readonly algorithm: string; readonly seed: string };
  readonly world: {
    readonly imageDigest?: Digest;
    readonly treeDigest: Digest;
    readonly permissions: readonly string[];
    readonly network: "deny" | readonly string[];
  };
  readonly fault: readonly FixtureFault[];
  /** The independent oracle, the expected golden, and the reviewed-differences record that governs it, if any. */
  readonly oracle: {
    readonly digest: Digest;
    readonly expected: Digest;
    readonly review: Digest | null;
  };
  readonly requirements: readonly string[];
  readonly caps: {
    readonly cpus: number;
    readonly rssBytes: number;
    readonly diskBytes: number;
    readonly caseMs: number;
  };
}
export interface AdmittedFixture {
  readonly bundle: FixtureBundle;
  /** The bundle's digest: the `fixtureDigest` its cells bind. */
  readonly digest: Digest;
}

type Obj = Readonly<Record<string, unknown>>;
type Path = (string | number)[];
type Add = (code: string, path: Path, message: string) => void;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown): v is string => typeof v === "string" && v.length > 0;
const texts = (v: unknown): v is string[] => Array.isArray(v) && v.every(text);
const whole = (v: unknown, min = 0): v is number => Number.isSafeInteger(v) && (v as number) >= min;
const CONTENT_DIGEST = /^hmac-sha256:[0-9a-f]{64}$/u;
const REQ_ID = /^REQ-[A-Z]+-[0-9]+$/u;
const BUNDLE_KEYS = [
  "schema",
  "id",
  "version",
  "source",
  "subject",
  "model",
  "clock",
  "ids",
  "rng",
  "world",
  "fault",
  "oracle",
  "requirements",
  "caps",
];
const SOURCE_KEYS = [
  "kind",
  "sourceRefs",
  "reviewer",
  "sanitizationDigest",
  "derivedFrom",
  "transformationReport",
  "capturedAt",
  "adapterDigest",
  "leg",
];
const EXCHANGE_KEYS = ["identity", "continues", "request", "frames", "usage", "terminal"];
const FRAME_KEYS = ["ordinal", "after", "transportEvent", "bytes"];
/** Only declared members: an undeclared one could carry content no other rule sees. */
const strict = (o: Obj, keys: readonly string[], path: Path, add: Add): void => {
  for (const k of Object.keys(o))
    if (!keys.includes(k))
      add("unknown_field", [...path, k], "a fixture carries only its declared members");
};

/** A sealed `ContentRef`: a keyed digest in T11's content domain, its origin scope, erasure scope, epoch and length. */
function sealed(c: unknown): boolean {
  if (!isObj(c) || c["kind"] !== "sealed" || !isObj(c["ref"])) return false;
  const r = c["ref"];
  return (
    typeof r["digest"] === "string" &&
    CONTENT_DIGEST.test(r["digest"]) &&
    r["digestDomain"] === "keyed-content@1" &&
    isObj(r["origin"]) &&
    text(r["erasureScope"]) &&
    whole(r["epoch"]) &&
    whole(r["byteLength"])
  );
}
const inline = (c: unknown): c is { kind: "inline"; value: JsonValue } =>
  isObj(c) && c["kind"] === "inline" && Object.hasOwn(c, "value");

/** Source and provenance; sanitation identity. */
function checkSource(s: unknown, self: Digest | null, add: Add): void {
  if (
    !isObj(s) ||
    !["synthetic", "captured"].includes(s["kind"] as string) ||
    !(texts(s["sourceRefs"]) && s["sourceRefs"].length > 0) ||
    !text(s["reviewer"])
  )
    return add(
      "provenance_missing",
      ["source"],
      "a fixture names its kind, its sources and its reviewer",
    );
  strict(s, SOURCE_KEYS, ["source"], add);
  if (
    s["kind"] === "captured" &&
    !(isInstant(s["capturedAt"]) && isDigest(s["adapterDigest"]) && text(s["leg"]))
  )
    add(
      "provenance_missing",
      ["source"],
      "a captured fixture names when, through which adapter and in which released leg it was captured",
    );
  if (
    s["kind"] === "synthetic" &&
    ["capturedAt", "adapterDigest", "leg"].some((k) => s[k] !== undefined)
  )
    add("provenance_invalid", ["source"], "a synthetic fixture claims no capture");
  if (!isDigest(s["sanitizationDigest"]))
    add(
      "sanitation_identity_missing",
      ["source", "sanitizationDigest"],
      "a fixture names the sanitation applied to it",
    );
  if (
    s["derivedFrom"] !== undefined &&
    !(isDigest(s["derivedFrom"]) && isDigest(s["transformationReport"]))
  )
    add(
      "sanitation_identity_missing",
      ["source", "derivedFrom"],
      "a sanitized release bundle names its original and its transformation report",
    );
  if (s["derivedFrom"] !== undefined && s["derivedFrom"] === self)
    add(
      "sanitized_bundle_not_new",
      ["source", "derivedFrom"],
      "a sanitized release bundle is a new bundle with its own digest",
    );
}

/** Every exogenous input fixed: clock, ids, random source, world and faults. */
function checkInputs(b: Obj, add: Add): void {
  const missing = (key: string, message: string) => add("exogenous_input_missing", [key], message);
  const c = b["clock"];
  if (!(
    isObj(c) &&
    isInstant(c["wallOrigin"]) &&
    Number.isFinite(c["monotonicOrigin"]) &&
    Array.isArray(c["advances"]) &&
    c["advances"].every((a) => isObj(a) && text(a["at"]) && whole(a["byMs"]))
  ))
    missing("clock", "a fixture fixes its wall origin, monotonic origin and every advance");
  if (!(texts(b["ids"]) && new Set(b["ids"]).size === b["ids"].length))
    missing("ids", "a fixture fixes its id sequence, each id once");
  const r = b["rng"];
  if (!(isObj(r) && text(r["algorithm"]) && text(r["seed"])))
    missing("rng", "a fixture fixes its random algorithm and seed");
  const w = b["world"];
  if (!(
    isObj(w) &&
    isDigest(w["treeDigest"]) &&
    texts(w["permissions"]) &&
    (w["network"] === "deny" || texts(w["network"])) &&
    (w["imageDigest"] === undefined || isDigest(w["imageDigest"]))
  ))
    missing("world", "a fixture fixes its world: tree, permissions and network");
  if (!(
    Array.isArray(b["fault"]) &&
    b["fault"].every(
      (f) =>
        isObj(f) &&
        text(f["position"]) &&
        ["before", "after"].includes(f["phase"] as string) &&
        ["kill", "drop", "delay", "corrupt"].includes(f["action"] as string),
    )
  ))
    missing("fault", "a fixture fixes its fault barriers");
}

/** Each exchange's exact request and continuation identity, its content kind and its fixed transport order. */
function checkModel(b: Obj, captured: boolean, add: Add): void {
  if (!Array.isArray(b["model"]))
    return add("request_identity_missing", ["model"], "a fixture lists its model exchanges");
  (b["model"] as unknown[]).forEach((x, i) => {
    const p: Path = ["model", i];
    if (!isObj(x)) return add("request_identity_missing", p, "an exchange is a record");
    strict(x, EXCHANGE_KEYS, p, add);
    const id = isObj(x["identity"]) ? x["identity"] : {};
    if (!(
      text(id["route"]) &&
      text(id["adapterRevision"]) &&
      text(id["purpose"]) &&
      ["requestDigest", "toolsDigest", "schemaDigest", "profileDigest"].every((k) =>
        isDigest(id[k]),
      )
    ))
      add(
        "request_identity_missing",
        [...p, "identity"],
        "an exchange carries its route, adapter revision, request, tool, schema and profile digests and usage purpose",
      );
    else if (
      inline(x["request"]) &&
      ((r) => !r.ok || r.value !== id["requestDigest"])(digest(x["request"].value))
    )
      add(
        "request_digest_mismatch",
        [...p, "identity", "requestDigest"],
        "the request digest is the digest of the canonical request",
      );
    const continues = x["continues"];
    if (
      continues !== undefined &&
      !(whole(continues) && continues < i && isDigest(id["continuationDigest"]))
    )
      add(
        "continuation_identity_missing",
        [...p, "identity", "continuationDigest"],
        "a continuation names the earlier exchange it continues and its continuation digest",
      );
    if (continues === undefined && id["continuationDigest"] !== undefined)
      add(
        "continuation_identity_missing",
        [...p, "continues"],
        "a continuation digest names the exchange it continues",
      );
    if (!(
      ["reported", "estimated", "unknown"].includes(x["usage"] as string) && text(x["terminal"])
    ))
      add(
        "binding_invalid",
        [...p, "usage"],
        "an exchange records its usage provenance and its raw terminal reason",
      );
    const frames = Array.isArray(x["frames"]) ? (x["frames"] as unknown[]) : null;
    for (const [n, f] of (frames ?? []).entries())
      if (isObj(f)) strict(f, FRAME_KEYS, [...p, "frames", n], add);
    if (
      !frames ||
      !frames.every(
        (f, n) =>
          isObj(f) &&
          f["ordinal"] === n &&
          text(f["transportEvent"]) &&
          (f["after"] === undefined || text(f["after"])),
      )
    )
      add(
        "exogenous_input_missing",
        [...p, "frames"],
        "an exchange fixes its transport order: frames numbered from 0 without a gap",
      );
    const contents = [
      x["request"],
      ...(frames ?? []).map((f) => (isObj(f) ? f["bytes"] : undefined)),
    ];
    if (contents.some((c) => !(inline(c) || sealed(c))))
      add("binding_invalid", [...p, "request"], "content is inline or a sealed ContentRef");
    else if (captured && contents.some(inline))
      add(
        "capture_not_encrypted",
        p,
        "captured content is sealed from its first write, never kept as plaintext",
      );
  });
}

/** The bundle's digest, as its cells bind it: the digest of its canonical form. */
export function fixtureDigest(bundle: FixtureBundle): Digest {
  return unwrap(digest(bundle), "testkit");
}

/**
 * Admits a `fixture@1` bundle (REQ-PLAT-403), or lists every rule it breaks: provenance, fixed
 * exogenous inputs, request and continuation identity, sanitation identity, encrypted first capture,
 * and no credential anywhere in the bundle.
 */
export function admitFixture(bundle: unknown): Result<AdmittedFixture, readonly Issue[]> {
  const issues: Issue[] = [];
  const add = (code: string, path: Path, message: string): void =>
    void issues.push({ code, path, message });
  if (!isObj(bundle))
    return err([{ code: "binding_invalid", path: [], message: "a fixture bundle is a record" }]);
  if (bundle["schema"] !== FIXTURE_SCHEMA || !text(bundle["id"]) || !whole(bundle["version"], 1))
    add(
      "fixture_record_unknown",
      ["schema"],
      `a fixture is ${FIXTURE_SCHEMA}, with an id and a version from 1`,
    );
  strict(bundle, BUNDLE_KEYS, [], add);
  const canonical = canonicalize(bundle);
  const self = canonical.ok ? unwrap(digest(bundle), "testkit") : null;
  if (!canonical.ok) add("binding_invalid", [], "a fixture bundle is canonical JSON");
  else if (findCredentials(canonical.value).length > 0)
    add(
      "fixture_secret",
      [],
      "a fixture holds no credential; raw capture with secrets is quarantined, never admitted",
    );
  checkSource(bundle["source"], self, add);
  const s = isObj(bundle["subject"]) ? bundle["subject"] : {};
  if (!["contractDigest", "definitionDigest", "runtimeDigest"].every((k) => isDigest(s[k])))
    add(
      "provenance_missing",
      ["subject"],
      "a fixture binds the contract, definition and build it fixes inputs for",
    );
  checkInputs(bundle, add);
  checkModel(bundle, isObj(bundle["source"]) && bundle["source"]["kind"] === "captured", add);
  const o = bundle["oracle"];
  if (!(
    isObj(o) &&
    isDigest(o["digest"]) &&
    isDigest(o["expected"]) &&
    (o["review"] === null || isDigest(o["review"]))
  ))
    add(
      "binding_invalid",
      ["oracle"],
      "a fixture binds its oracle, its expected golden and its review record or null",
    );
  if (!(
    texts(bundle["requirements"]) &&
    bundle["requirements"].length > 0 &&
    bundle["requirements"].every((r) => REQ_ID.test(r))
  ))
    add("binding_invalid", ["requirements"], "a fixture names the requirements it serves");
  const caps = bundle["caps"];
  if (!(isObj(caps) && ["cpus", "rssBytes", "diskBytes", "caseMs"].every((k) => whole(caps[k], 1))))
    add("binding_invalid", ["caps"], "a fixture declares its CPU, memory, disk and time caps");
  return issues.length || self === null
    ? err(issues)
    : ok({ bundle: bundle as unknown as FixtureBundle, digest: self });
}
