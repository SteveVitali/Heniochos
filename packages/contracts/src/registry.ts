/**
 * Exact-entry admission over the generated contract registry (SD-029, SD-177; ADR-036, ADR-037;
 * REQ-ARCH-121; X1 §14; spec D.2). Only an exact registered entry admits a write. A namespace, a
 * wildcard or a pattern never registers a kind, value, action, method or feature, and every
 * refusal is a typed value whose reason names the rule, never the input.
 *
 * The event-kind naming rule: `<prefix>.<noun>.<verb>` (three segments by convention, X1:747; a
 * registered short kind keeps its spelling), where a first-party prefix is a package-graph part id
 * or a domain prefix of the event registry, and `_`-prefixed kinds and values are reserved for
 * third-party extensions, admitted only from the adopter's own registrations.
 */
import { ContractViolation, type Refusal, refusal } from "./errors.js";
import {
  domainPrefixes,
  kindMigrations,
  kindTable,
  partIds,
  registryEntries,
  valueEntries,
} from "./generated/registry.js";
import type { KindMigration, KindSpec, RegistryEntry, ValueEntry } from "./generated/types.js";
import { identifierPatterns } from "./identifiers.js";
import { type Result, err, ok } from "./result.js";

const WILDCARD = /[*?%]/u;
const PATTERN = /[\\^$+()[\]{}|]/u;
const KIND = new RegExp(identifierPatterns.eventKind, "u");
const SEPARATOR = /[./:]/u;

interface Index {
  readonly kinds: ReadonlyMap<string, KindSpec>;
  readonly migrations: ReadonlyMap<string, KindMigration>;
  readonly prefixes: ReadonlySet<string>;
  readonly values: ReadonlyMap<string, readonly ValueEntry[]>;
  readonly domains: ReadonlyMap<
    string,
    { readonly role: ValueEntry["role"]; readonly values: readonly string[] }
  >;
  readonly entries: ReadonlyMap<string, RegistryEntry>;
}
let built: Index | undefined;
const key = (...parts: readonly string[]) => parts.join("\u0000");
/** The registry's lookup tables, built on first use (no work at import). */
function index(): Index {
  if (built) {
    return built;
  }
  const values = new Map<string, ValueEntry[]>();
  const domains = new Map<string, { role: ValueEntry["role"]; values: string[] }>();
  for (const v of valueEntries) {
    values.set(key(v.domain, v.value), [...(values.get(key(v.domain, v.value)) ?? []), v]);
    const d = domains.get(v.domain) ?? { role: v.role, values: [] };
    d.values.push(v.value);
    domains.set(v.domain, d);
  }
  built = {
    kinds: new Map(kindTable.map((k) => [k.kind, k])),
    migrations: new Map(kindMigrations.map((m) => [m.spelling, m])),
    prefixes: new Set([...partIds, ...domainPrefixes]),
    values,
    domains,
    entries: new Map(registryEntries.map((e) => [key(e.registry, e.name), e])),
  };
  return built;
}

const refuse = (code: string, reason: string): Result<never, Refusal> => err(refusal(code, reason));

/** True when `name` is a proper prefix, at a segment boundary, of one of `names`. */
const namespaceOf = (name: string, names: Iterable<string>): boolean => {
  for (const n of names) {
    if (
      n.length > name.length &&
      n.startsWith(name) &&
      (SEPARATOR.test(n[name.length] as string) || SEPARATOR.test(name.at(-1) ?? ""))
    ) {
      return true;
    }
  }
  return false;
};

/** The refusal for a candidate that is not a plain spelling: not a string, a wildcard or a pattern. */
function shape(candidate: unknown, what: string): Refusal | null {
  if (typeof candidate !== "string" || candidate.length === 0) {
    return refusal("not_a_name", `a ${what} is a non-empty string`);
  }
  if (WILDCARD.test(candidate)) {
    return refusal("wildcard", `a wildcard never registers a ${what}`);
  }
  if (PATTERN.test(candidate)) {
    return refusal("pattern", `a pattern never registers a ${what}`);
  }
  return null;
}

/**
 * The naming rule for a kind that is not registered (null when it holds): the event-kind grammar, a
 * first-party prefix that is a part id or a registered domain prefix, and `_` only for extensions.
 */
export function checkKindName(kind: string): Refusal | null {
  if (!KIND.test(kind)) {
    return refusal(
      "kind_grammar",
      "an event kind is <prefix>.<noun>.<verb> in lower-case segments",
    );
  }
  if (kind.startsWith("_")) {
    return null;
  }
  if (!index().prefixes.has(kind.slice(0, kind.indexOf(".")))) {
    return refusal(
      "prefix_unregistered",
      "a first-party kind's prefix is a part id or a registered domain prefix",
    );
  }
  return null;
}

/**
 * Admits `kind` for a write when it is an exact entry of the kind table, or of `extensions` (an
 * adopter's own `_`-prefixed registrations). Otherwise refuses with a typed reason: a wildcard, a
 * pattern, a spelling the registry classifies (alias, removed proposal, method or payload path), a
 * namespace of registered kinds, a name breaking the naming rule, or an unregistered kind.
 */
export function admitKind(
  kind: unknown,
  extensions: readonly KindSpec[] = [],
): Result<KindSpec, Refusal> {
  for (const e of extensions) {
    if (!e.kind.startsWith("_") || !KIND.test(e.kind)) {
      throw new ContractViolation(
        "contracts/extension_kind_invalid",
        "extension-kinds-are-underscored",
        "an extension registration names a _-prefixed kind in the event-kind grammar",
      );
    }
  }
  const bad = shape(kind, "kind");
  if (bad) {
    return err(bad);
  }
  const name = kind as string;
  const { kinds, migrations } = index();
  const spec = kinds.get(name) ?? extensions.find((e) => e.kind === name);
  if (spec) {
    return ok(spec);
  }
  const migration = migrations.get(name);
  if (migration) {
    return refuse(
      migration.classification.replaceAll("-", "_"),
      "the event registry classifies this spelling as no event kind",
    );
  }
  if (
    namespaceOf(name, kinds.keys()) ||
    namespaceOf(
      name,
      extensions.map((e) => e.kind),
    )
  ) {
    return refuse("namespace_only", "a namespace never registers an event kind");
  }
  const rule = checkKindName(name);
  if (rule) {
    return err(rule);
  }
  if (name.startsWith("_")) {
    return refuse(
      "extension_unregistered",
      "an extension kind is admitted only by its owner's registration",
    );
  }
  return refuse("unregistered", "the event kind is not an exact registered entry");
}

/**
 * Admits `value` of the closed `domain` when it is an exact entry. A value two source notes declare
 * with one spelling (the two `verifier_timeout` entries of `outcome.not-scorable-reason@1`) needs
 * its `qualifier`, the declaring note's id; a given qualifier must match.
 */
export function admitValue(
  domain: unknown,
  value: unknown,
  qualifier?: string,
): Result<ValueEntry, Refusal> {
  const badDomain = shape(domain, "value domain");
  if (badDomain) {
    return err(badDomain);
  }
  const { values, domains } = index();
  const registered = domains.get(domain as string);
  if (!registered) {
    return refuse("domain_unregistered", "the value domain is not registered");
  }
  const bad = shape(value, "value");
  if (bad) {
    return err(bad);
  }
  const found = (values.get(key(domain as string, value as string)) ?? []).filter(
    (v) => qualifier === undefined || v.qualifier === qualifier,
  );
  if (found.length === 1) {
    return ok(found[0] as ValueEntry);
  }
  if (found.length > 1) {
    return refuse(
      "qualifier_required",
      "two source notes declare this spelling; name the declaring note",
    );
  }
  if ((value as string).startsWith("_")) {
    return refuse(
      "extension_unregistered",
      "an extension value is admitted only by its owner's registration",
    );
  }
  if (namespaceOf(value as string, registered.values)) {
    return refuse("namespace_only", "a namespace never registers a value");
  }
  return refuse("unregistered", "the value is not an exact registered entry of the domain");
}

/** `admitValue` restricted to reason domains (a reason, error or basis domain). */
export function admitReason(
  domain: unknown,
  code: unknown,
  qualifier?: string,
): Result<ValueEntry, Refusal> {
  const role = typeof domain === "string" ? index().domains.get(domain)?.role : undefined;
  return role === undefined || role === "reason"
    ? admitValue(domain, code, qualifier)
    : refuse("not_a_reason_domain", "the domain is not a reason domain");
}

function admitEntry(
  registry: RegistryEntry["registry"],
  name: unknown,
): Result<RegistryEntry, Refusal> {
  const bad = shape(name, registry);
  if (bad) {
    return err(bad);
  }
  const { entries } = index();
  const entry = entries.get(key(registry, name as string));
  if (entry) {
    return ok(entry);
  }
  if (
    namespaceOf(
      name as string,
      registryEntries.filter((e) => e.registry === registry).map((e) => e.name),
    )
  ) {
    return refuse("namespace_only", `a namespace never registers a ${registry}`);
  }
  return refuse("unregistered", `the ${registry} is not an exact registered entry`);
}

export const admitAction = (name: unknown): Result<RegistryEntry, Refusal> =>
  admitEntry("action", name);
export const admitMethod = (name: unknown): Result<RegistryEntry, Refusal> =>
  admitEntry("method", name);
export const admitFeature = (name: unknown): Result<RegistryEntry, Refusal> =>
  admitEntry("feature", name);

export { kindTable, kindMigrations, valueEntries, registryEntries, partIds };
