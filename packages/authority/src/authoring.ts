/**
 * PolicyAuthoring (SD-119; REQ-SEC-602, -603; S7 §3.2, §3.4; ADR-218). It turns a principal's
 * `policy@1` document into a reviewable display and binds what was reviewed. It is no second evaluator:
 * the normal forms, the floor, deny-overrides and containment stay T29's and T30's, and the authority
 * service alone commits a policy and issues grants.
 *
 * - **The display.** `displayScope` shows each normalized scope member on one canonical line with its
 *   exact semantics: path patterns and their exclusions, host entries and their wildcards, argv prefixes
 *   or `opaque`, tool identities, and the finite sets and ordered bounds. Equivalent spellings normalize
 *   to the same lines. `displayPolicy` adds the floor, the forbids and, for each grant, how each forbid
 *   of its kind overrides it, judged by the one `contains`.
 * - **The binding.** A preview is bound to five digests: the document's, the compiler's
 *   (`monitorVersionRecord`), the presets' it names, the bound workspace's and the admitted fidelity
 *   record's. `commit` recomputes all five and refuses `binding_changed`, naming each one that moved,
 *   before the injected `policy.write` runs; a refusal commits nothing.
 */
import {
  type CallOptions,
  type Digest,
  type RecordRef,
  type Refusal,
  type Result,
  canonicalize,
  digest,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { CapabilityRequirement } from "@heniochos/contracts/authority";
import { FLOOR_RULES } from "./floor.js";
import { monitorVersionRecord } from "./point.js";
import { type PolicyDocument, parsePolicy } from "./policy.js";
import { GRANT_PRESETS } from "./presets.js";
import { contains } from "./scopes.js";

/** The five digests a policy preview binds (REQ-SEC-603), in the order a refusal names them. */
export const PREVIEW_DIGESTS = ["policy", "compiler", "preset", "workspace", "fidelity"] as const;
export type PreviewBinding = Readonly<Record<(typeof PREVIEW_DIGESTS)[number], Digest>>;
/** A reviewed policy: its display, the five digests it was shown under, and the digest of both. */
export interface PolicyPreview {
  readonly lines: readonly string[];
  readonly binding: PreviewBinding;
  readonly digest: Digest;
}
/** What the principal's `policy.write` commits: the document and the preview it was reviewed as. */
export interface PolicyWrite {
  readonly document: PolicyDocument;
  readonly preview: Digest;
  readonly binding: PreviewBinding;
}
export interface PolicyAuthoringDeps {
  /** The bound workspace's `heniochos/workspace-manifest@1` digest now (T48's, read as data: `authority` has no `sandbox` edge). */
  readonly workspace: () => Digest;
  /** The admitted participant or backend fidelity record's digest now. No C0 part produces one; the composition injects it. */
  readonly fidelity: () => Digest;
  /** The authority compiler's version digest now; `monitorVersionRecord().digest` by default. */
  readonly compiler?: () => Digest;
  /** A shipped preset's digest by its exact id; `GRANT_PRESETS` by default. */
  readonly presets?: (id: string) => { readonly digest: Digest } | undefined;
  /** The principal's `policy.write` through the authority service, which records it. */
  readonly commit: (
    write: PolicyWrite,
    options?: CallOptions,
  ) => Promise<Result<RecordRef, Refusal>>;
}
export interface PolicyAuthoring {
  preview(document: unknown): Result<PolicyPreview, Refusal>;
  commit(
    preview: PolicyPreview,
    document: unknown,
    options?: CallOptions,
  ): Promise<Result<RecordRef, Refusal>>;
}

type Bound = { readonly coefficient: string; readonly scale: number };
const DIGEST = /^sha256:[0-9a-f]{64}$/u;
const decimal = (b: Bound) =>
  b.scale === 0
    ? b.coefficient
    : `${b.coefficient.slice(0, -b.scale).padStart(1, "0")}.${b.coefficient.padStart(b.scale, "0").slice(-b.scale)}`;
const pathMeaning = (p: string) =>
  p.endsWith("/**")
    ? "the subtree, its root included"
    : p.endsWith("/*")
      ? "the immediate children only"
      : "exactly this path";
function hostMeaning(entry: string): string {
  const at = entry.lastIndexOf(":");
  const [host, port] = [entry.slice(0, at), entry.slice(at + 1)];
  if (host.startsWith("*.")) {
    return `every subdomain of ${host.slice(2)} at any depth, port ${port}; never ${host.slice(2)} itself`;
  }
  return `${host.startsWith("[") || /^[0-9.]+$/u.test(host) ? "exactly this address" : "exactly this host"}, port ${port}`;
}
/** Members compared by order (S3 §3.4's ordered enumerations): a grant holds the requirement's position or a later one. */
const ORDERED = new Set(["network", "pty"]);

/** One canonical line per member of a normalized capability, with its exact semantics (REQ-SEC-602). */
export function displayScope(c: CapabilityRequirement): readonly string[] {
  const out: string[] = [];
  const line = (member: string, value: string, meaning: string) =>
    out.push(`${c.kind} ${member}: ${value} [${meaning}]`);
  for (const [m, v] of Object.entries(c.scope as Readonly<Record<string, unknown>>)) {
    if (m === "paths" || m === "cwd") {
      const s = v as { readonly include: readonly string[]; readonly except: readonly string[] };
      for (const p of s.include) {
        line(m, p, pathMeaning(p));
      }
      for (const p of s.except) {
        line(`${m} except`, p, `${pathMeaning(p)}; the exclusion wins`);
      }
    } else if (m === "socket") {
      line(m, v as string, pathMeaning(v as string));
    } else if (m === "hosts" || m === "origins" || m === "destination") {
      for (const h of v as readonly string[]) {
        line(m, h, hostMeaning(h));
      }
    } else if (m === "commands") {
      if (v === "opaque") {
        line(m, "opaque", "any command, unparsed; held only by an opaque grant");
      } else {
        for (const p of v as readonly (readonly string[])[][]) {
          line(
            m,
            p.map((alts) => alts.join("|")).join(" "),
            "an argv prefix, one listed word per position; later arguments allowed",
          );
        }
      }
    } else if (m === "bindings") {
      for (const t of v as readonly { tool: string; versions: string; implDigest?: string }[]) {
        line(
          m,
          `${t.tool} ${t.versions}${t.implDigest ? ` ${t.implDigest}` : ""}`,
          "exactly this tool identity within the version range",
        );
      }
    } else if (m === "tool") {
      line(m, v as string, v === "*" ? "every tool of this server" : "exactly this tool");
    } else if (m === "methods" || m === "actions") {
      line(m, (v as readonly string[]).join(", "), "exactly these");
    } else if (ORDERED.has(m)) {
      line(m, String(v), "at most this");
    } else if (m === "maxCost" || m === "by") {
      line(m, decimal(v as Bound), "at most this");
    } else {
      line(
        m,
        typeof v === "string" ? v : String((canonicalize(v) as { value?: string }).value),
        "exactly this",
      );
    }
  }
  return out;
}

/** How a forbid of the same kind overrides a grant, by the one containment function: deny wins in any rule order. */
function override(grant: CapabilityRequirement, forbid: CapabilityRequirement, id: string): string {
  if (contains(forbid, grant)) {
    return `forbid ${id} denies all of it`;
  }
  if (contains(grant, forbid)) {
    return `forbid ${id} is an exclusion inside it; the exclusion wins`;
  }
  return `forbid ${id} wins wherever both match`;
}

/** The document's display: its presets, the floor, its forbids, its grants with their deny-overrides, and its requests. */
export function displayPolicy(
  doc: PolicyDocument,
  presets: readonly { readonly id: string; readonly digest: Digest }[] = [],
): readonly string[] {
  const label = (id: string | undefined, i: number) => id ?? `#${i + 1}`;
  const lifted = doc.floor?.lift ?? [];
  const out = [
    ...presets.map((p) => `preset ${p.id} ${p.digest}`),
    ...FLOOR_RULES.map(
      (r) =>
        `${r}: ${lifted.includes(r) ? "lifted by the operator layer for this run" : "always denies; no grant or approval overrides it"}`,
    ),
  ];
  for (const [i, f] of doc.forbid.entries()) {
    for (const l of displayScope(f.capability)) {
      out.push(`forbid ${label(f.id, i)}: ${l}`);
    }
  }
  for (const [i, g] of doc.grants.entries()) {
    const head = `grant ${label(g.id, i)} (${g.mode}${g.approvalClass ? `, ${g.approvalClass}` : ""})`;
    for (const l of displayScope(g.capability)) {
      out.push(`${head}: ${l}`);
    }
    for (const [j, f] of doc.forbid.entries()) {
      if (f.capability.kind === g.capability.kind) {
        out.push(`${head}: ${override(g.capability, f.capability, label(f.id, j))}`);
      }
    }
  }
  for (const [i, r] of doc.requests.entries()) {
    for (const l of displayScope(r.capability)) {
      out.push(
        `request #${i + 1} (${r.mode ?? "ask"}, ${r.required ? "required" : "optional"}): ${l}`,
      );
    }
  }
  out.push(`unmatched: ${doc.defaults?.unmatched ?? "deny"}`);
  return out;
}

/** The authoring surface over injected current digests and the principal's `policy.write`. */
export function createPolicyAuthoring(deps: PolicyAuthoringDeps): Result<PolicyAuthoring, Refusal> {
  if (
    typeof deps?.workspace !== "function" ||
    typeof deps.fidelity !== "function" ||
    typeof deps.commit !== "function"
  ) {
    return err(
      refusal(
        "config_invalid",
        "authoring takes the workspace and fidelity digests now and the principal's policy.write",
        ["deps"],
      ),
    );
  }
  const compiler = deps.compiler ?? (() => monitorVersionRecord().digest);
  const preset =
    deps.presets ??
    ((id: string) => (Object.hasOwn(GRANT_PRESETS, id) ? GRANT_PRESETS[id] : undefined));
  /** The preview of `document` under the digests current now. */
  function build(
    document: unknown,
  ): Result<{ readonly doc: PolicyDocument; readonly preview: PolicyPreview }, Refusal> {
    const doc = parsePolicy(document);
    if (!doc.ok) {
      return doc;
    }
    const named: { id: string; digest: Digest }[] = [];
    for (const [i, id] of doc.value.presets.entries()) {
      const p = preset(id);
      if (!p || !DIGEST.test(p.digest)) {
        return err(
          refusal(
            "preset_unknown",
            "a preset is named by the exact id of a shipped preset; none is substituted",
            ["presets", i],
          ),
        );
      }
      named.push({ id, digest: p.digest });
    }
    let now: Record<string, unknown>;
    try {
      now = { compiler: compiler(), workspace: deps.workspace(), fidelity: deps.fidelity() };
    } catch {
      return err(
        refusal(
          "context_unavailable",
          "the current compiler, workspace and fidelity digests could not be read",
          ["deps"],
        ),
      );
    }
    const missing = Object.keys(now).find(
      (k) => typeof now[k] !== "string" || !DIGEST.test(now[k] as string),
    );
    if (missing) {
      return err(
        refusal("context_unavailable", "each bound digest is a sha256 digest", [
          "binding",
          missing,
        ]),
      );
    }
    const presetDigest = digest(named);
    if (!presetDigest.ok) {
      return presetDigest;
    }
    const binding = Object.freeze({
      policy: doc.value.digest,
      compiler: now.compiler,
      preset: presetDigest.value,
      workspace: now.workspace,
      fidelity: now.fidelity,
    } as PreviewBinding);
    const lines = Object.freeze(displayPolicy(doc.value, named));
    const d = digest({ lines, binding });
    return d.ok
      ? ok({ doc: doc.value, preview: Object.freeze({ lines, binding, digest: d.value }) })
      : d;
  }
  return ok(
    Object.freeze({
      preview: (document: unknown) => {
        const b = build(document);
        return b.ok ? ok(b.value.preview) : b;
      },
      commit: async (preview: PolicyPreview, document: unknown, options?: CallOptions) => {
        const b = build(document);
        if (!b.ok) {
          return b;
        }
        const now = b.value.preview;
        const moved = PREVIEW_DIGESTS.filter((k) => preview?.binding?.[k] !== now.binding[k]);
        if (moved.length > 0) {
          return err(
            refusal(
              "binding_changed",
              `the preview's ${moved.join(", ")} digest changed before commit; preview and review it again`,
              ["binding", ...moved],
            ),
          );
        }
        const shown = digest({ lines: preview.lines, binding: preview.binding });
        if (preview.digest !== now.digest || !shown.ok || shown.value !== now.digest) {
          return err(
            refusal(
              "binding_changed",
              "the preview is not the one this document and binding produce; preview and review it again",
              ["preview"],
            ),
          );
        }
        return deps.commit(
          Object.freeze({ document: b.value.doc, preview: now.digest, binding: now.binding }),
          options,
        );
      },
    }),
  );
}
