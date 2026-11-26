/**
 * Capability requirements (REQ-KRN-403; SD-104, SD-135; ADR-201; K3 §3.5, S3 §3.3). Each is a
 * `heniochos/capability@2` kind plus its structured scope, derived by a pure function of the validated
 * arguments; `capability@2` governs where the row names `capability@1` (hand-off §4.9). The builders
 * state scopes in `authority`'s normal form (resolved absolute paths, lower-case hosts, sorted and
 * unique lists), so its `contains` reads them as given: testkit's `CAPABILITY_VECTORS` hold the two
 * parts to one reading with no edge between them. `requirementsFor` is total: it always returns a list
 * or a typed refusal, and the list is empty only for a `pure` tool.
 */
import {
  type JsonObject,
  type Refusal,
  RefusedError,
  type Result,
  canonicalize,
  err,
  ok,
} from "@heniochos/contracts";
import { CAPABILITY_KINDS, type CapabilityRequirement } from "@heniochos/contracts/authority";
import type { RegisteredTool } from "./definition.js";
import { PART, refuse } from "./kinds.js";

const fail = (reason: string, path: readonly (string | number)[] = ["scope"]): never => {
  throw new RefusedError(PART, refuse("scope_invalid", reason, path));
};
const sortUnique = (xs: readonly string[]): string[] => [...new Set(xs)].sort();

/** `path` resolved under the absolute `root` (a relative path is the root's), with `.` and `..` folded; never a pattern. */
export function resolvePath(root: string, path: string): string {
  if (!root.startsWith("/")) {
    fail("a workspace root is an absolute path", ["root"]);
  }
  if (path.includes("\u0000") || path.includes("*") || path.length > 4096) {
    fail("a path with `*` or NUL, or longer than 4096, is no capability@2 path", ["paths"]);
  }
  const out: string[] = [];
  for (const s of (path.startsWith("/") ? path : `${root}/${path}`).split("/")) {
    if (s === "" || s === ".") {
      continue;
    }
    if (s === "..") {
      out.pop();
    } else {
      out.push(s);
    }
  }
  return `/${out.join("/")}`;
}
const pathSet = (root: string, paths: readonly string[]) => {
  if (paths.length === 0) {
    fail("a path requirement names at least one path", ["paths"]);
  }
  return { include: sortUnique(paths.map((p) => resolvePath(root, p))), except: [] as string[] };
};
const HOST =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,62})(?:\.[a-z0-9](?:[a-z0-9-]{0,62}))*):([1-9][0-9]{0,4})$/u;

/** `fs.read` over `paths`, each resolved under `root`. */
export const fsRead = (root: string, paths: readonly string[]): CapabilityRequirement =>
  ({ kind: "fs.read", scope: { paths: pathSet(root, paths) } }) as CapabilityRequirement;
/** `fs.write` over `paths` with its mode. */
export const fsWrite = (
  root: string,
  paths: readonly string[],
  mode: "create" | "modify" | "delete",
): CapabilityRequirement =>
  ({ kind: "fs.write", scope: { paths: pathSet(root, paths), mode } }) as CapabilityRequirement;
/** `net.fetch` to exact `host:port` names (lower-cased) with the methods, upper-cased. IP literals and wildcards are grants', never a call's. */
export function netFetch(
  hosts: readonly string[],
  methods: readonly string[],
): CapabilityRequirement {
  const hs = sortUnique(hosts.map((h) => h.toLowerCase()));
  if (
    hs.length === 0 ||
    hs.some((h) => !HOST.test(h) || Number(h.slice(h.lastIndexOf(":") + 1)) > 65535)
  ) {
    fail("a fetch names exact host:port entries", ["hosts"]);
  }
  const ms = sortUnique(methods.map((m) => m.toUpperCase()));
  if (ms.length === 0 || ms.some((m) => !/^[A-Z]{1,16}$/u.test(m))) {
    fail("a fetch names its methods", ["methods"]);
  }
  return { kind: "net.fetch", scope: { hosts: hs, methods: ms } } as CapabilityRequirement;
}
/** `mcp.call` on one tool of a configured server; `admitted` only when its server's admission maps the tool (K3 §7.7; T82). */
export const mcpCall = (server: string, tool: string, admitted = false): CapabilityRequirement =>
  ({ kind: "mcp.call", scope: { server, tool, admitted } }) as CapabilityRequirement;

const keyOf = (r: CapabilityRequirement): string => {
  const c = canonicalize(r);
  return c.ok ? c.value : fail("a requirement is plain data");
};

/**
 * The call's requirements from its validated arguments: a foreign MCP tool needs `mcp.call` on itself
 * (K3 AC-K3-1); any other tool runs its declared `requires`. The list is sorted and unique, every kind is
 * an exact `capability@2` entry, and a non-`pure` tool's list is never empty. A requirement function that
 * throws yields `requirements_underived`, and a builder's refusal comes back as it is.
 */
export function requirementsFor(
  tool: RegisteredTool,
  args: JsonObject,
): Result<readonly CapabilityRequirement[], Refusal> {
  const p = tool.definition.provenance;
  try {
    const raw =
      p.kind === "mcp"
        ? [mcpCall(p.server, p.toolName, p.trust === "admitted")]
        : tool.definition.authority?.requires(args);
    if (!Array.isArray(raw)) {
      return err(refuse("requirements_underived", "the requirement function returned no list"));
    }
    const byKey = new Map<string, CapabilityRequirement>();
    for (const [i, r] of (raw as readonly CapabilityRequirement[]).entries()) {
      if (
        typeof r !== "object" ||
        r === null ||
        !(CAPABILITY_KINDS as readonly unknown[]).includes(r.kind)
      ) {
        return err(
          refuse("capability_kind_unknown", "every requirement names an exact capability@2 kind", [
            i,
            "kind",
          ]),
        );
      }
      if (typeof r.scope !== "object" || r.scope === null || Array.isArray(r.scope)) {
        return err(
          refuse("scope_invalid", "a requirement's scope is structured data, never text", [
            i,
            "scope",
          ]),
        );
      }
      byKey.set(keyOf(r), r);
    }
    const list = [...byKey.keys()].sort().map((k) => byKey.get(k) as CapabilityRequirement);
    if (list.length === 0 && tool.effect.class !== "pure") {
      return err(refuse("requirements_empty", "only a pure tool has an empty requirement list"));
    }
    return ok(Object.freeze(list));
  } catch (e) {
    return err(
      e instanceof RefusedError
        ? e.refusal
        : refuse(
            "requirements_underived",
            "the requirement function threw, so the call states no authority",
          ),
    );
  }
}
