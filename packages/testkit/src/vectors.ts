/**
 * The shared host-containment vectors (SD-099, SD-104; ADR-183; D-T29-6). `authority`'s `contains`
 * (T29, ADR-129) and `egress`'s host matcher (T47) have no edge between them, so each suite runs this
 * one set and the two agree on every entry: a wildcard holds every depth below its domain but never
 * the domain itself, an IP literal is never under a wildcard, and the port must be equal. Each entry
 * is a grant's host entry, a canonical concrete request `host:port`, and whether the grant holds it.
 * Resolved-address re-checks are not host containment; they stay the broker's (T59).
 */
export interface HostVector {
  readonly grant: string;
  readonly request: string;
  readonly within: boolean;
}

const v = (grant: string, request: string, within: boolean): HostVector =>
  Object.freeze({ grant, request, within });

export const HOST_VECTORS: readonly HostVector[] = Object.freeze([
  v("*.example.com:443", "api.example.com:443", true),
  v("*.example.com:443", "a.b.example.com:443", true),
  v("*.example.com:443", "example.com:443", false),
  v("*.example.com:443", "api.example.com:80", false),
  v("*.example.com:443", "evilexample.com:443", false),
  v("*.example.com:443", "example.com.evil.test:443", false),
  v("*.example.com:443", "10.0.0.1:443", false),
  v("*.example.com:443", "[::1]:443", false),
  v("*.a.example.com:443", "b.example.com:443", false),
  v("api.example.com:443", "api.example.com:443", true),
  v("api.example.com:443", "x.api.example.com:443", false),
  v("api.example.com:443", "api.example.com:8443", false),
  v("localhost:8080", "localhost:8080", true),
  v("10.0.0.1:443", "10.0.0.1:443", true),
  v("10.0.0.1:443", "10.0.0.2:443", false),
  v("[::1]:11434", "[::1]:11434", true),
  v("[::1]:11434", "127.0.0.1:11434", false),
]);

/**
 * The shared capability-requirement vectors (SD-104, SD-135; ADR-202; T54 AC3). `tools`' requirement
 * builders and `authority`'s `contains` (T29, ADR-129) have no edge between them, so each suite runs
 * this one set: `tools` holds that its builder states `requirement` from `derive` exactly, and
 * `authority` holds that `requirement` is already in its normal form and that `grant` contains it
 * exactly when `within`. Paths are resolved under the workspace root, hosts lower-cased, methods
 * upper-cased, and every list sorted and unique; a call's MCP requirement is unadmitted at C0.
 */
export type CapabilityDerivation =
  | { readonly kind: "fs.read"; readonly root: string; readonly paths: readonly string[] }
  | {
      readonly kind: "fs.write";
      readonly root: string;
      readonly paths: readonly string[];
      readonly mode: "create" | "modify" | "delete";
    }
  | {
      readonly kind: "net.fetch";
      readonly hosts: readonly string[];
      readonly methods: readonly string[];
    }
  | { readonly kind: "mcp.call"; readonly server: string; readonly tool: string };
export interface CapabilityVector {
  readonly derive: CapabilityDerivation;
  readonly requirement: {
    readonly kind: string;
    readonly scope: Readonly<Record<string, unknown>>;
  };
  readonly grant: { readonly kind: string; readonly scope: Readonly<Record<string, unknown>> };
  readonly within: boolean;
}
const paths = (include: readonly string[], except: readonly string[] = []) => ({ include, except });
const vector = (v: CapabilityVector): CapabilityVector => Object.freeze(v);
const read = (
  root: string,
  ps: readonly string[],
  include: readonly string[],
  grant: readonly string[],
  within: boolean,
  except: readonly string[] = [],
): CapabilityVector =>
  vector({
    derive: { kind: "fs.read", root, paths: ps },
    requirement: { kind: "fs.read", scope: { paths: paths(include) } },
    grant: { kind: "fs.read", scope: { paths: paths(grant, except) } },
    within,
  });
const fetchV = (
  hosts: readonly string[],
  methods: readonly string[],
  req: [readonly string[], readonly string[]],
  grant: [readonly string[], readonly string[]],
  within: boolean,
): CapabilityVector =>
  vector({
    derive: { kind: "net.fetch", hosts, methods },
    requirement: { kind: "net.fetch", scope: { hosts: req[0], methods: req[1] } },
    grant: { kind: "net.fetch", scope: { hosts: grant[0], methods: grant[1] } },
    within,
  });
const mcpV = (
  server: string,
  tool: string,
  grant: Readonly<Record<string, unknown>>,
  within: boolean,
): CapabilityVector =>
  vector({
    derive: { kind: "mcp.call", server, tool },
    requirement: { kind: "mcp.call", scope: { server, tool, admitted: false } },
    grant: { kind: "mcp.call", scope: grant },
    within,
  });

export const CAPABILITY_VECTORS: readonly CapabilityVector[] = Object.freeze([
  read("/w", ["src/a.ts"], ["/w/src/a.ts"], ["/w/**"], true),
  read("/w", ["src/../../etc/passwd"], ["/etc/passwd"], ["/w/**"], false),
  read("/w", ["./src//b.ts", "src/b.ts"], ["/w/src/b.ts"], ["/w/src/*"], true),
  read("/w", ["src/deep/c.ts"], ["/w/src/deep/c.ts"], ["/w/src/*"], false),
  read("/w", ["/w/srcx/a.ts"], ["/w/srcx/a.ts"], ["/w/src/**"], false),
  read(
    "/w",
    ["src/secret.env", "src/a.ts"],
    ["/w/src/a.ts", "/w/src/secret.env"],
    ["/w/**"],
    false,
    ["/w/src/secret.env"],
  ),
  vector({
    derive: { kind: "fs.write", root: "/w", paths: ["out/x.txt"], mode: "create" },
    requirement: { kind: "fs.write", scope: { paths: paths(["/w/out/x.txt"]), mode: "create" } },
    grant: { kind: "fs.write", scope: { paths: paths(["/w/out/**"]), mode: "create" } },
    within: true,
  }),
  vector({
    derive: { kind: "fs.write", root: "/w", paths: ["out/x.txt"], mode: "modify" },
    requirement: { kind: "fs.write", scope: { paths: paths(["/w/out/x.txt"]), mode: "modify" } },
    grant: { kind: "fs.write", scope: { paths: paths(["/w/out/**"]), mode: "create" } },
    within: false,
  }),
  fetchV(
    ["API.Example.com:443"],
    ["get"],
    [["api.example.com:443"], ["GET"]],
    [["*.example.com:443"], ["GET", "HEAD"]],
    true,
  ),
  fetchV(
    ["api.example.com:8443"],
    ["GET"],
    [["api.example.com:8443"], ["GET"]],
    [["*.example.com:443"], ["GET"]],
    false,
  ),
  fetchV(
    ["example.com:443"],
    ["GET"],
    [["example.com:443"], ["GET"]],
    [["*.example.com:443"], ["GET"]],
    false,
  ),
  fetchV(
    ["api.example.com:443"],
    ["POST"],
    [["api.example.com:443"], ["POST"]],
    [["api.example.com:443"], ["GET"]],
    false,
  ),
  mcpV("fs", "read", { server: "fs", tool: "*", admitted: false }, true),
  mcpV("fs", "read", { server: "fs.v1", tool: "*", admitted: false }, false),
  mcpV("fs", "read", { server: "fs", tool: "read", admitted: true }, false),
]);

/**
 * The shared effect-class vectors (SD-032, SD-135; ADR-201). `tools`' lower-only clamp and `effects`'
 * `classRank` (T28) read one caution order, T9's `EFFECT_CLASSES`, with no edge between the two parts:
 * each clamp entry's `effective` is `returned` when it is a registered class at or below `declared`
 * by `classRank`, else `declared`; each reading entry is how a consumer reads a recorded class (an
 * unregistered value is `irreversible`); each spec entry is the registry rule's verdict on an effect
 * spec (REQ-RUN-311), `ok` or the refusal code.
 */
export interface EffectClassVector {
  readonly declared: string;
  readonly returned: string;
  readonly effective: string;
}
const clamp = (declared: string, returned: string, effective: string): EffectClassVector =>
  Object.freeze({ declared, returned, effective });
export const EFFECT_CLASS_VECTORS: readonly EffectClassVector[] = Object.freeze([
  clamp("irreversible", "observe", "observe"),
  clamp("irreversible", "irreversible", "irreversible"),
  clamp("observe", "irreversible", "observe"),
  clamp("observe", "pure", "pure"),
  clamp("idempotent", "compensable", "idempotent"),
  clamp("compensable", "idempotent", "idempotent"),
  clamp("pure", "observe", "pure"),
  clamp("observe", "frobnicate", "observe"),
  clamp("irreversible", "frobnicate", "irreversible"),
  clamp("compensable", "Observe", "compensable"),
  clamp("idempotent", "", "idempotent"),
]);
export const CLASS_READING_VECTORS: readonly { readonly value: string; readonly reads: string }[] =
  Object.freeze(
    [
      ["pure", "pure"],
      ["observe", "observe"],
      ["compensable", "compensable"],
      ["frobnicate", "irreversible"],
      ["IRREVERSIBLE", "irreversible"],
      ["", "irreversible"],
    ].map(([value, reads]) => Object.freeze({ value: value as string, reads: reads as string })),
  );
export const EFFECT_SPEC_VECTORS: readonly { readonly spec: unknown; readonly verdict: string }[] =
  Object.freeze([
    { spec: { class: "observe", idempotency: "natural", boundary: "workspace" }, verdict: "ok" },
    { spec: { class: "irreversible", idempotency: "key", boundary: "external" }, verdict: "ok" },
    {
      spec: { class: "teleport", idempotency: "natural", boundary: "workspace" },
      verdict: "effect_class_unknown",
    },
    {
      spec: { class: "observe", idempotency: "maybe", boundary: "workspace" },
      verdict: "idempotency_mode_unknown",
    },
    {
      spec: { class: "observe", idempotency: "natural", boundary: "cloud" },
      verdict: "effect_boundary_unknown",
    },
    {
      spec: { class: "idempotent", idempotency: "none", boundary: "workspace" },
      verdict: "idempotency_mode_required",
    },
    { spec: null, verdict: "effect_spec_invalid" },
  ]);
