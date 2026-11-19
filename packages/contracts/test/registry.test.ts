// AC4 (contracts side), AC5 and AC7 (REQ-ARCH-121; SD-029, SD-177; ADR-036, ADR-037): the
// generated kind table and registries, exact-entry admission and its typed refusals, run over the
// conformance cases in test/fixtures/registry-cases.json. Generation against the adopted CSVs and
// the drift gate are tooling/test/registry.test.mjs.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ContractViolation,
  type JsonSchema,
  type KindSpec,
  type Refusal,
  type Result,
  admitAction,
  admitFeature,
  admitKind,
  admitMethod,
  admitReason,
  admitValue,
  checkKindName,
  identifierPatterns,
  kindMigrations,
  kindTable,
  registryEntries,
  validator,
  valueEntries,
} from "../src/index.js";
import { partIds, domainPrefixes } from "../src/generated/registry.js";
import {
  KindMigrationSchema,
  KindSpecSchema,
  RegistryEntrySchema,
  ValueEntrySchema,
} from "../src/sources/registry.js";

interface Case {
  readonly admit?: boolean;
  readonly refuse?: string;
  readonly qualifier?: string;
  readonly [k: string]: unknown;
}
const cases = JSON.parse(
  readFileSync(new URL("./fixtures/registry-cases.json", import.meta.url), "utf8"),
) as {
  generation: {
    d3: string[];
    notScorableDomain: string;
    notScorableQualifiers: Record<string, number>;
    twiceDeclared: string;
  };
  kinds: Case[];
  values: Case[];
  reasons: Case[];
  entries: Case[];
};
const outcome = (r: Result<unknown, Refusal>) => (r.ok ? "admit" : r.error.code);
const expected = (c: Case) => c.refuse ?? (c.admit ? "admit" : "?");
const extension: KindSpec = {
  ...(kindTable[0] as KindSpec),
  kind: "_acme.plan.noted",
  prefix: "_acme",
  owner: "_acme",
  sources: ["acme/kinds.json:1"],
};

describe("the generated registry (SD-029, SD-177)", () => {
  it("every generated entry validates against its schema (conformance)", () => {
    const check = (s: object, items: readonly unknown[]) => {
      const v = validator(s as unknown as JsonSchema);
      for (const i of items) {
        expect(v(i).ok, JSON.stringify(i)).toBe(true);
      }
    };
    check(KindSpecSchema, kindTable);
    check(KindMigrationSchema, kindMigrations);
    check(ValueEntrySchema, valueEntries);
    check(RegistryEntrySchema, registryEntries);
  });

  it("the kind table is sorted, unique, inside the naming grammar, first-party, and every prefix is registered", () => {
    const kinds = kindTable.map((k) => k.kind);
    expect([...kinds].sort()).toEqual(kinds);
    expect(new Set(kinds).size).toBe(kinds.length);
    const grammar = new RegExp(identifierPatterns.eventKind, "u");
    for (const k of kindTable) {
      expect(grammar.test(k.kind) && !k.kind.startsWith("_"), k.kind).toBe(true);
      expect(k.prefix).toBe(k.kind.split(".")[0]);
      expect(domainPrefixes).toContain(k.prefix);
      expect(admitKind(k.kind)).toEqual({ ok: true, value: k });
    }
    expect(partIds).toContain("contracts");
    for (const m of kindMigrations) {
      expect(kinds, m.spelling).not.toContain(m.spelling);
    }
  });

  it("admits each of the five D.3 spellings, each exactly once", () => {
    for (const d of cases.generation.d3) {
      expect(
        kindTable.filter((k) => k.kind === d).map((k) => k.status),
        d,
      ).toEqual(["proposed-at-synthesis"]);
    }
    expect(
      kindTable
        .filter((k) => k.status === "proposed-at-synthesis")
        .map((k) => k.kind)
        .sort(),
    ).toEqual([...cases.generation.d3].sort());
  });

  it("generates the not-scorable domain with all 18 values, each kept with its source qualification", () => {
    const domain = valueEntries.filter((v) => v.domain === cases.generation.notScorableDomain);
    expect(domain).toHaveLength(18);
    const byQualifier: Record<string, number> = {};
    for (const v of domain) {
      byQualifier[v.qualifier] = (byQualifier[v.qualifier] ?? 0) + 1;
    }
    expect(byQualifier).toEqual(cases.generation.notScorableQualifiers);
    expect(
      domain.every(
        (v) => v.role === "reason" && v.source.startsWith(`docs/design/${v.qualifier}_`),
      ),
    ).toBe(true);
    expect(
      domain
        .filter((v) => v.value === cases.generation.twiceDeclared)
        .map((v) => v.qualifier)
        .sort(),
    ).toEqual(["E3", "K6"]);
    // Every other (domain, value) pair is one entry.
    const pairs = valueEntries.map((v) => `${v.domain} ${v.value}`);
    expect(pairs.length - new Set(pairs).size).toBe(1);
  });
});

describe("exact-entry admission (REQ-ARCH-121)", () => {
  it("kinds: exact entries admitted; namespaces, wildcards, patterns, naming-rule breaks and migrated spellings refused with typed reasons", () => {
    for (const c of cases.kinds) {
      expect(outcome(admitKind(c.kind)), String(c.kind)).toBe(expected(c));
    }
    for (const c of cases.kinds.filter((c) => c.refuse && String(c.kind).length > 2)) {
      const r = admitKind(c.kind);
      if (!r.ok) {
        expect(r.error).toMatchObject({
          kind: "refused",
          code: c.refuse,
          reason: expect.not.stringContaining(String(c.kind)) as unknown,
        });
      }
    }
  });

  it("kinds: an extension kind is admitted only from its owner's registration, which names no first-party kind", () => {
    expect(admitKind("_acme.plan.noted", [extension])).toEqual({ ok: true, value: extension });
    expect(outcome(admitKind("_acme.plan", [extension]))).toBe("namespace_only");
    expect(outcome(admitKind("_acme.plan.dropped", [extension]))).toBe("extension_unregistered");
    expect(() =>
      admitKind("ledger.run.created", [{ ...extension, kind: "ledger.run.created" }]),
    ).toThrow(ContractViolation);
    expect(() => admitKind("_Acme.Plan", [{ ...extension, kind: "_Acme.Plan" }])).toThrow(
      ContractViolation,
    );
  });

  it("the naming rule: a part id or a registered domain prefix, three lower-case segments by convention, _ for extensions", () => {
    expect([
      checkKindName("contracts.schema.changed"),
      checkKindName("coord.claim.made"),
      checkKindName("_acme.plan.noted"),
    ]).toEqual([null, null, null]);
    expect(checkKindName("acme.plan.noted")?.code).toBe("prefix_unregistered");
    expect(checkKindName("ledger")?.code).toBe("kind_grammar");
    expect(checkKindName("ledger.Run.created")?.code).toBe("kind_grammar");
  });

  it("values and reasons: exact domain entries, source qualifiers for a spelling two notes declare", () => {
    for (const c of cases.values) {
      expect(
        outcome(admitValue(c.domain, c.value, c.qualifier)),
        `${String(c.domain)} ${String(c.value)} ${c.qualifier ?? ""}`,
      ).toBe(expected(c));
    }
    for (const c of cases.reasons) {
      const label = `${String(c.domain)} ${String(c.value)}`;
      expect(outcome(admitReason(c.domain, c.value, c.qualifier)), label).toBe(expected(c));
    }
    const k6 = admitValue("outcome.not-scorable-reason@1", "verifier_timeout", "K6");
    const e3 = admitValue("outcome.not-scorable-reason@1", "verifier_timeout", "E3");
    expect(k6.ok && e3.ok && k6.value !== e3.value && k6.value.source !== e3.value.source).toBe(
      true,
    );
  });

  it("actions, methods and features: exact entries only", () => {
    const admit = { action: admitAction, method: admitMethod, feature: admitFeature } as const;
    for (const c of cases.entries) {
      expect(
        outcome(admit[c.registry as keyof typeof admit](c.name)),
        `${String(c.registry)} ${String(c.name)}`,
      ).toBe(expected(c));
    }
  });
});
