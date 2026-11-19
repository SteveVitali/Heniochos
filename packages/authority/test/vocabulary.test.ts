// T29 AC1 and AC4's monitorVersion clause: the kind set equals the registered capability@2 domain, an
// unknown kind is denied, `@1`'s exec.unsandboxed maps to exec plus sandbox.weaken{mode:'none'}, the
// vocabulary id is on the run record, and monitorVersion changes when the parser version does.
import { readFileSync } from "node:fs";
import { type JsonSchema, normalizeSchema, validator, valueEntries } from "@heniochos/contracts";
import { CAPABILITY_KINDS, GRANT_SET_VOCABULARIES } from "@heniochos/contracts/authority";
import {
  CAPABILITY_V1_KINDS,
  CAPABILITY_VOCABULARY,
  CONTAINMENT_VERSION,
  EXEC_PARSER_VERSION,
  MONITOR_VERSION_PARTS,
  admitCapabilityKind,
  contains,
  fromCapabilityV1,
  monitorVersionDigest,
  normalizeCapability,
  planAuthorityBinding,
} from "@heniochos/authority";
import { describe, expect, it } from "vitest";

const ROOT = new URL("../../../", import.meta.url);
const read = (p: string) => readFileSync(new URL(p, ROOT), "utf8");
const schema = (p: string) =>
  JSON.parse(read(`packages/contracts/schemas/${p}`)) as Record<string, unknown>;
const validate = (p: string) =>
  ((n) => (n.ok ? validator(n.value) : () => ({ ok: false })))(
    normalizeSchema(schema(p) as JsonSchema),
  );
const EXEC_SCOPE = {
  program: "bash",
  commands: "opaque",
  cwd: { include: ["/work/**"], except: [] },
  network: "none",
  pty: false,
};

describe("the capability@2 kinds (AC1)", () => {
  it("equal the registered domain: reserved-values.csv, the generated registry and the committed kind schema", () => {
    const csv = read("docs/design/X1_artifacts/reserved-values.csv")
      .split("\n")
      .filter((l) => l.startsWith("capability@2,"))
      .map((l) => l.split(",")[1]);
    const generated = valueEntries.filter((v) => v.domain === "capability@2").map((v) => v.value);
    const committed = (schema("capability-kind.1.json").anyOf as { const: string }[]).map(
      (m) => m.const,
    );
    for (const domain of [csv, generated, committed]) {
      expect([...domain].sort()).toEqual([...CAPABILITY_KINDS].sort());
    }
    expect(CAPABILITY_KINDS).toHaveLength(16);
  });

  it("admits each kind exactly and denies an unknown kind, a namespace, a pattern, a candidate and @1's kind", () => {
    for (const k of CAPABILITY_KINDS) {
      expect(admitCapabilityKind(k)).toEqual({ ok: true, value: k });
    }
    for (const k of [
      "net.listen",
      "secret.use:selector-fill",
      "exec.unsandboxed",
      "fs",
      "fs.*",
      "*",
      "FS.READ",
      "fs.read ",
      "_acme.thing",
      "",
      7,
      null,
      undefined,
    ]) {
      const r = admitCapabilityKind(k);
      expect(r.ok ? null : r.error.code, String(k)).toBe("capability_kind_unknown");
    }
    const unknown = { kind: "net.listen", scope: { placement: "p" } };
    expect(normalizeCapability(unknown)).toMatchObject({
      ok: false,
      error: { code: "capability_kind_unknown" },
    });
    expect(contains(unknown as never, unknown as never)).toBe(false);
  });

  it("maps @1's exec.unsandboxed to exec plus sandbox.weaken{mode:'none', placement:'exec'}, and every shared kind unchanged", () => {
    const mapped = fromCapabilityV1({ kind: "exec.unsandboxed", scope: EXEC_SCOPE });
    expect(mapped).toEqual({
      ok: true,
      value: [
        { kind: "exec", scope: EXEC_SCOPE },
        { kind: "sandbox.weaken", scope: { mode: "none", placement: "exec" } },
      ],
    });
    if (!mapped.ok) {
      return;
    }
    expect(
      validate("capability/unsandboxed-execution.1.json")({
        exec: mapped.value[0],
        weaken: mapped.value[1],
      }).ok,
    ).toBe(true);
    expect(
      fromCapabilityV1({ kind: "fs.read", scope: { paths: { include: ["/a/**"], except: [] } } }),
    ).toEqual({
      ok: true,
      value: [{ kind: "fs.read", scope: { paths: { include: ["/a/**"], except: [] } } }],
    });
    expect(CAPABILITY_V1_KINDS).toHaveLength(14);
    expect(
      CAPABILITY_V1_KINDS.filter((k) => !(CAPABILITY_KINDS as readonly string[]).includes(k)),
    ).toEqual(["exec.unsandboxed"]);
    for (const k of [
      "sandbox.weaken",
      "net.connect",
      "budget.extend",
      "net.listen",
      "exec.anything",
    ]) {
      expect(fromCapabilityV1({ kind: k, scope: {} })).toMatchObject({
        ok: false,
        error: { code: "capability_kind_unknown" },
      });
    }
    expect(
      fromCapabilityV1({
        kind: "exec.unsandboxed",
        scope: { ...EXEC_SCOPE, commands: "rm -rf /" },
      }),
    ).toMatchObject({ ok: false, error: { code: "scope_free_text" } });
    expect(
      fromCapabilityV1({
        kind: "exec.unsandboxed",
        scope: EXEC_SCOPE,
        conditions: [{ when: "weekday" }],
      }),
      "a mapping never drops a member",
    ).toMatchObject({ ok: false });
  });

  it("is on the run record: the plan's authority binding and the grant set's header pin the vocabulary id", () => {
    expect(CAPABILITY_VOCABULARY).toBe("heniochos/capability@2");
    expect(CAPABILITY_VOCABULARY).toBe(GRANT_SET_VOCABULARIES.capability);
    const plan = schema("plan.1.json") as {
      properties: { bindings: { properties: { authority: JsonSchema } } };
    };
    const binding = plan.properties.bindings.properties.authority as {
      properties: { vocabulary: { const: string } };
    };
    expect(binding.properties.vocabulary.const).toBe(CAPABILITY_VOCABULARY);
    const member = ((n) => (n.ok ? validator(n.value) : () => ({ ok: false })))(
      normalizeSchema({
        $schema: "https://json-schema.org/draft/2020-12/schema",
        ...(binding as object),
      } as JsonSchema),
    );
    expect(member(planAuthorityBinding(`sha256:${"4".repeat(64)}`)).ok).toBe(true);
    expect(
      member({ policyDigest: `sha256:${"4".repeat(64)}`, vocabulary: "heniochos/capability@1" }).ok,
    ).toBe(false);
    const found: unknown[] = [];
    const walk = (v: unknown): void => {
      if (typeof v !== "object" || v === null) {
        return;
      }
      const vocabularies = (
        v as {
          properties?: { vocabularies?: { properties?: { capability?: { const?: unknown } } } };
        }
      ).properties?.vocabularies;
      if (vocabularies) {
        found.push(vocabularies.properties?.capability?.const);
      }
      for (const x of Object.values(v)) {
        walk(x);
      }
    };
    walk(schema("approval-continuation/grants-bound-body-v4.1.json"));
    expect(found.length).toBeGreaterThan(0);
    expect(new Set(found)).toEqual(new Set([CAPABILITY_VOCABULARY]));
  });
});

describe("monitorVersion (AC4)", () => {
  it("includes the parser version, and its digest changes when the parser, containment or vocabulary version changes", () => {
    expect(MONITOR_VERSION_PARTS).toEqual({
      vocabulary: CAPABILITY_VOCABULARY,
      containment: CONTAINMENT_VERSION,
      parser: EXEC_PARSER_VERSION,
    });
    const base = monitorVersionDigest();
    expect(base.ok && base.value).toMatch(/^sha256:[0-9a-f]{64}$/u);
    expect(monitorVersionDigest({ ...MONITOR_VERSION_PARTS })).toEqual(base);
    for (const part of ["parser", "containment", "vocabulary"] as const) {
      const changed = monitorVersionDigest({
        ...MONITOR_VERSION_PARTS,
        [part]: `${MONITOR_VERSION_PARTS[part]}-next`,
      });
      expect(changed.ok && base.ok && changed.value !== base.value, part).toBe(true);
    }
    expect(
      monitorVersionDigest({
        vocabulary: CAPABILITY_VOCABULARY,
        containment: CONTAINMENT_VERSION,
      } as never),
    ).toMatchObject({ ok: false, error: { code: "monitor_part_missing" } });
  });
});
