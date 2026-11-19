/**
 * The plain-library adoption check (REQ-KRN-200; SD-047; K7 §3 and §6.4 S2). A part passes when it is
 * constructed from its seam objects and its typed configuration alone, so that a hand-rolled loop can
 * adopt it without `compose` or the kernel. While the part's factory runs, the check watches for the
 * five lookups REQ-KRN-200 forbids:
 * - `environment-variable`: a read of `process.env`;
 * - `global`: a read of a global name that is not a language, web or Node built-in, present or absent;
 * - `registry`: the process-wide symbol registry (`Symbol.for`), or a symbol-keyed global slot;
 * - `container`: a collaborator resolved by calling an injected object (`container.resolve(token)`);
 * - `context-object`: a collaborator read from a member of an injected object (`context.services.sink`).
 *
 * A collaborator is an object with methods that is not a promise, an array or a byte view. Reading
 * data from a seam (a capability record, a fence) and calling a seam for data stay allowed. `config`
 * must be I-JSON data, and every `deps` member must be an object or a function. Ambient async context
 * is refused statically by the graph rules (REQ-DX-121; ADR-047), so this check does not trap it. A
 * finding names the lookup and where it was made, never a value.
 */
import { type EvidenceOutcome, checkIJson } from "@heniochos/contracts";

export const LOOKUP_KINDS = [
  "environment-variable",
  "global",
  "registry",
  "container",
  "context-object",
] as const;
export type LookupKind = (typeof LOOKUP_KINDS)[number];
export interface LookupFinding {
  readonly lookup: LookupKind;
  readonly at: string;
}
export type AdoptionFailure =
  "config-not-data" | "deps-not-seams" | "forbidden-lookup" | "construction-threw";
export interface AdoptionCheck {
  readonly outcome: Extract<EvidenceOutcome, "passed" | "failed">;
  readonly reason?: AdoptionFailure;
  readonly findings: readonly LookupFinding[];
}

/** Node's enumerable built-in globals; every other enumerable global is the adopter's own. */
const NODE_GLOBALS = new Set([
  "global",
  "clearImmediate",
  "setImmediate",
  "clearInterval",
  "clearTimeout",
  "setInterval",
  "setTimeout",
  "queueMicrotask",
  "structuredClone",
  "atob",
  "btoa",
  "performance",
  "fetch",
  "crypto",
  "navigator",
  "localStorage",
  "sessionStorage",
]);
const NATIVE = /\{\s*\[native code\]\s*\}\s*$/;

function collaborator(value: unknown): boolean {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value) ||
    ArrayBuffer.isView(value) ||
    typeof (value as { then?: unknown }).then === "function"
  ) {
    return false;
  }
  if (Object.values(value).some((v) => typeof v === "function")) {
    return true;
  }
  const proto = Object.getPrototypeOf(value) as { constructor?: unknown } | null;
  return (
    proto !== null &&
    proto !== Object.prototype &&
    typeof proto.constructor === "function" &&
    !NATIVE.test(Function.prototype.toString.call(proto.constructor))
  );
}

type Note = (lookup: LookupKind, at: string) => void;
const keyName = (k: PropertyKey): string =>
  typeof k === "symbol" ? (Symbol.keyFor(k) ?? k.description ?? "symbol") : String(k);

/** Replaces the ambient lookups with recording traps, pushing each one's undo as it is installed. */
function trapAmbient(note: Note, undo: (() => void)[]): void {
  const g = globalThis as Record<PropertyKey, unknown>;
  const kind = (k: PropertyKey): LookupKind => (typeof k === "symbol" ? "registry" : "global");
  for (const k of Reflect.ownKeys(g)) {
    const d = Reflect.getOwnPropertyDescriptor(g, k);
    if (
      !d ||
      !d.configurable ||
      !d.enumerable ||
      !("value" in d) ||
      (typeof k === "string" && NODE_GLOBALS.has(k))
    ) {
      continue;
    }
    let value: unknown = d.value;
    Object.defineProperty(g, k, {
      configurable: true,
      enumerable: true,
      get: () => (note(kind(k), `globalThis.${keyName(k)}`), value),
      set: (v) => void (value = v),
    });
    undo.push(() => Object.defineProperty(g, k, { ...d, value }));
  }
  const proto = Object.getPrototypeOf(g) as object;
  const absent = (t: object, k: PropertyKey): boolean =>
    !Reflect.has(t, k) && (note(kind(k), `globalThis.${keyName(k)}`), true);
  Object.setPrototypeOf(
    g,
    new Proxy(proto, {
      get: (t, k, r) => (absent(t, k), Reflect.get(t, k, r) as unknown),
      has: (t, k) => !absent(t, k) && Reflect.has(t, k),
    }),
  );
  undo.push(() => {
    Object.setPrototypeOf(g, proto);
  });
  const symbolFor = Reflect.getOwnPropertyDescriptor(Symbol, "for") as PropertyDescriptor;
  Object.defineProperty(Symbol, "for", {
    ...symbolFor,
    value: (key: string) => (
      note("registry", `Symbol.for(${key})`),
      (symbolFor.value as (k: string) => symbol)(key)
    ),
  });
  undo.push(() => Object.defineProperty(Symbol, "for", symbolFor));
  const env =
    typeof process === "object" ? Reflect.getOwnPropertyDescriptor(process, "env") : undefined;
  if (env?.configurable) {
    const read = (k?: PropertyKey) =>
      note("environment-variable", typeof k === "string" ? `process.env.${k}` : "process.env");
    const watched = new Proxy(process.env, {
      get: (t, k) => (read(k), Reflect.get(t, k) as unknown),
      has: (t, k) => (read(k), Reflect.has(t, k)),
      ownKeys: (t) => (read(), Reflect.ownKeys(t)),
    });
    Object.defineProperty(process, "env", {
      configurable: true,
      enumerable: env.enumerable ?? true,
      get: () => watched,
    });
    undo.push(() => Object.defineProperty(process, "env", env));
  }
}

/** A recording membrane over an injected value: what is read from it and what its calls return. */
function membrane(note: Note): (value: unknown, at: string) => unknown {
  const raw = new WeakMap<object, object>();
  const made = new WeakMap<object, object>();
  const wrap = (value: unknown, at: string): unknown => {
    if ((typeof value !== "object" && typeof value !== "function") || value === null) {
      return value;
    }
    const known = made.get(value);
    if (known) {
      return known;
    }
    const proxy = new Proxy(value, {
      get(t, k) {
        const v: unknown = Reflect.get(t, k);
        if (collaborator(v)) {
          note("context-object", `${at}.${keyName(k)}`);
        }
        const d = Reflect.getOwnPropertyDescriptor(t, k);
        return d && !d.configurable && !d.writable ? v : wrap(v, `${at}.${keyName(k)}`);
      },
      apply(t, self: unknown, args) {
        const r: unknown = Reflect.apply(
          t as (...a: unknown[]) => unknown,
          ((typeof self === "object" || typeof self === "function") &&
            self !== null &&
            raw.get(self)) ||
            self,
          args,
        );
        if (collaborator(r)) {
          note("container", `${at}()`);
        }
        return r;
      },
    });
    raw.set(proxy, value);
    made.set(value, proxy);
    return proxy;
  };
  return wrap;
}

/**
 * Constructs the part once, with `config` and a recording view of `deps`, and reports whether it used
 * its seams and configuration alone. The traps are removed before it returns, even on a throw.
 */
export async function checkPlainLibrary<C, D extends object>(
  construct: (config: C, deps: D) => unknown,
  config: C,
  deps: D,
): Promise<AdoptionCheck> {
  if (!checkIJson(config).ok) {
    return { outcome: "failed", reason: "config-not-data", findings: [] };
  }
  if (
    Object.values(deps).some(
      (v) => (typeof v !== "object" && typeof v !== "function") || v === null,
    )
  ) {
    return { outcome: "failed", reason: "deps-not-seams", findings: [] };
  }
  const found = new Map<string, LookupFinding>();
  let watching = true;
  const note: Note = (lookup, at) =>
    void (watching && found.set(`${lookup} ${at}`, { lookup, at }));
  const wrap = membrane(note);
  const view = Object.fromEntries(
    Object.entries(deps).map(([k, v]) => [k, wrap(v, `deps.${k}`)]),
  ) as D;
  let threw = false;
  const undo: (() => void)[] = [];
  try {
    trapAmbient(note, undo);
    try {
      await construct(config, view);
    } catch {
      threw = true;
    }
  } finally {
    watching = false;
    for (const u of undo.reverse()) {
      u();
    }
  }
  const findings = [...found.values()];
  if (findings.length) {
    return { outcome: "failed", reason: "forbidden-lookup", findings };
  }
  return threw
    ? { outcome: "failed", reason: "construction-threw", findings }
    : { outcome: "passed", findings };
}
