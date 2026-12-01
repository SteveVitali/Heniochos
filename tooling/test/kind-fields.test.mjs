// D-T5-4 (ADR-105): the kind table's build-side input. A stated kind's fields come from
// tooling/registry/kind-fields.json, its `maxBodyBytes` is derived from the committed, bounded body
// schema of every version (never stated), an unbounded or missing body refuses regeneration, and the
// derivation is recorded in the kind's sources. The bound is an upper bound on canonical JSON bytes.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { maxEncodedBytes, patternBytes } from "../registry/bound.mjs";
import { KIND_FIELDS, applyKindFields, buildRegistry } from "../registry/generate.mjs";
import {
  AUTHORITY_EVENT_KINDS,
  PATH_PATTERN,
  checkStructuralPositions,
  parsePosition,
} from "../registry/positions.mjs";
import { tempDir } from "./helpers.mjs";

const bytes = (v) => Buffer.byteLength(JSON.stringify(v), "utf8");
const bound = (schema) => maxEncodedBytes(schema).bound;
const ID = "^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$";

describe("the serialized-size bound of a schema", () => {
  it("bounds strings by const, enum, maxLength and anchored patterns, and nothing else", () => {
    expect(bound({ const: "heniochos" })).toBe(11);
    expect(bound({ enum: ["a", "bbb"] })).toBe(5);
    expect(bound({ type: "string", maxLength: 4 })).toBe(26);
    expect(bound({ type: "string", pattern: ID })).toBe(130);
    expect(bound({ type: "string", pattern: "^sha256:[0-9a-f]{64}$" })).toBe(73);
    expect(bound({ type: "string", pattern: ID, maxLength: 8 })).toBe(50);
    expect(bound({ type: "string", pattern: "^(?:ab|cde)?x$" })).toBe(6);
    for (const pattern of ["^a+$", "^a*$", "^a{2,}$", "a{3}", "^a|b$", "^(a)\\1$", "^\\p{L}{3}$"]) {
      expect(patternBytes(pattern), pattern).toBeNull();
    }
    expect(bound({ type: "string" })).toBeNull();
    expect(patternBytes('^["]{2}$')).toBe(4);
    expect(patternBytes("^[^a]{2}$")).toBe(12);
  });

  it("bounds numbers, closed objects, arrays and unions; open objects, unbounded arrays and recursion are unbounded", () => {
    expect(bound({ type: "integer", minimum: 1, maximum: 65535 })).toBe(5);
    expect(bound({ type: "integer", minimum: -40, maximum: 9 })).toBe(3);
    expect(bound({ type: "number" })).toBe(25);
    expect(bound({ type: "boolean" })).toBe(5);
    expect(
      bound({
        type: "object",
        properties: { a: { type: "boolean" }, bc: { const: 1 } },
        additionalProperties: false,
      }),
    ).toBe(2 + 1 + (3 + 1 + 5) + (4 + 1 + 1));
    expect(bound({ type: "object", properties: { a: { type: "boolean" } } })).toBeNull();
    expect(bound({ type: "array", items: { type: "boolean" }, maxItems: 3 })).toBe(2 + 15 + 2);
    expect(bound({ type: "array", items: { type: "boolean" } })).toBeNull();
    expect(
      bound({ anyOf: [{ const: "unknown" }, { type: "integer", minimum: 0, maximum: 9 }] }),
    ).toBe(9);
    expect(bound({ allOf: [{ type: "string" }, { type: "string", maxLength: 1 }] })).toBe(8);
    expect(
      bound({
        type: "object",
        patternProperties: { "^[a-z]{1,4}$": { type: "boolean" } },
        additionalProperties: false,
        maxProperties: 2,
      }),
    ).toBe(2 + 2 * (6 + 1 + 5) + 1);
    expect(
      bound({
        type: "object",
        patternProperties: { "^[a-z]{1,4}$": { type: "boolean" } },
        additionalProperties: false,
      }),
    ).toBeNull();
    const tree = {
      $defs: {
        n: {
          type: "object",
          properties: { kids: { type: "array", maxItems: 2, items: { $ref: "#/$defs/n" } } },
          additionalProperties: false,
        },
      },
      $ref: "#/$defs/n",
    };
    expect(maxEncodedBytes(tree)).toEqual({ bound: null, at: "#/$defs/n/properties/kids/items" });
    expect(
      maxEncodedBytes({
        type: "object",
        properties: { x: { type: "string" } },
        additionalProperties: false,
      }).at,
    ).toBe("#/properties/x");
    // The factored form (ADR-057; T55): a bare-name `$ref` names the `$defs` member whose `$id` it is; a missing or recursive one is unbounded.
    const factored = {
      $defs: {
        Leaf: { $id: "Leaf", type: "boolean" },
        Root: {
          $id: "Root",
          type: "object",
          properties: { a: { $ref: "Leaf" } },
          additionalProperties: false,
        },
      },
      $ref: "Root",
    };
    expect(bound(factored)).toBe(2 + 3 + 1 + 5);
    expect(bound({ $defs: {}, $ref: "Missing" })).toBeNull();
    expect(
      bound({
        $defs: { N: { $id: "N", type: "array", maxItems: 1, items: { $ref: "N" } } },
        $ref: "N",
      }),
    ).toBeNull();
  });

  it("is an upper bound: maximal and random instances of the stated bodies never exceed it", () => {
    const maximal = (s) => (s.type === "string" && s.pattern === ID ? "A".repeat(128) : null);
    expect(bytes(maximal({ type: "string", pattern: ID }))).toBe(
      bound({ type: "string", pattern: ID }),
    );
    const body = JSON.parse(
      readFileSync(
        join(REPO_ROOT, "packages/contracts/schemas/model/call-requested.1.json"),
        "utf8",
      ),
    );
    const wide = "\u0001".repeat(256);
    const instance = {
      call: Number.MAX_SAFE_INTEGER,
      purpose: "compaction",
      model: { endpoint: wide, model: wide, snapshot: wide },
      params: {
        maxTokens: Number.MAX_SAFE_INTEGER,
        temperature: 1.2345678901234567,
        topP: 0.12345678901234568,
        stopSequences: Number.MAX_SAFE_INTEGER,
        reasoningLevel: wide,
        stream: false,
      },
      endpoint: { host: "h".repeat(253), port: 65535 },
      request: {
        origin: {
          deployment: "d".repeat(128),
          tenant: "t".repeat(128),
          store: "s".repeat(128),
          storeEpoch: Number.MAX_SAFE_INTEGER,
        },
        erasureScope: "e".repeat(128),
        epoch: Number.MAX_SAFE_INTEGER,
        digest: `hmac-sha256:${"f".repeat(64)}`,
        digestDomain: "keyed-content@1",
        byteLength: Number.MAX_SAFE_INTEGER,
      },
    };
    expect(bytes(instance)).toBeLessThanOrEqual(bound(body));
  });
});

describe("the build-side input of stated kind fields", () => {
  const registry = buildRegistry();
  const input = JSON.parse(readFileSync(join(REPO_ROOT, KIND_FIELDS), "utf8"));

  it("states each named kind from its entry, derives maxBodyBytes from the committed bodies and records both in sources", () => {
    for (const e of input.kinds) {
      const k = registry.kinds.find((x) => x.kind === e.kind);
      expect([k.versions, k.retention, k.contentSlots, k.tier, k.intent]).toEqual([
        e.versions,
        e.retention,
        e.contentSlots,
        e.tier,
        e.intent,
      ]);
      const files = e.versions.map(
        (v) => `packages/contracts/schemas/${e.body.slice("heniochos/".length)}.${v}.json`,
      );
      expect(k.maxBodyBytes).toBe(
        Math.max(...files.map((f) => bound(JSON.parse(readFileSync(join(REPO_ROOT, f), "utf8"))))),
      );
      // A kind with structural positions also names the capability kinds it was checked against (T56a).
      const named = [
        ...files.map((f) => `${f}:1`),
        ...(e.structuralPositions ? ["packages/contracts/schemas/capability-kind.1.json:1"] : []),
      ];
      expect(k.sources.slice(-1 - named.length)).toEqual([
        expect.stringMatching(new RegExp(`^${KIND_FIELDS}:[1-9]\\d*$`)),
        ...named,
      ]);
      expect(Object.hasOwn(e, "maxBodyBytes")).toBe(false);
      // Streams are stated only for a D.3 spelling, whose table row has none (T25).
      if (e.streams) {
        expect([k.streams, k.status]).toEqual([e.streams, "proposed-at-synthesis"]);
      }
    }
    expect(input.kinds.map((e) => e.kind)).toEqual(input.kinds.map((e) => e.kind).sort());
  });

  it("refuses an entry that is malformed, names no registered kind, repeats one, or whose body is missing or unbounded", () => {
    const root = tempDir();
    mkdirSync(join(root, "tooling/registry"), { recursive: true });
    mkdirSync(join(root, "packages/p/schemas/x"), { recursive: true });
    writeFileSync(
      join(root, "packages/p/schemas/x/ok.1.json"),
      JSON.stringify({
        $id: "heniochos/x/ok@1",
        type: "object",
        properties: { a: { type: "boolean" } },
        additionalProperties: false,
      }),
    );
    writeFileSync(
      join(root, "packages/p/schemas/x/open.1.json"),
      JSON.stringify({ $id: "heniochos/x/open@1", type: "object" }),
    );
    writeFileSync(
      join(root, "packages/p/schemas/x/ok.2.json"),
      JSON.stringify({ $id: "heniochos/x/ok@2", type: "object", additionalProperties: false }),
    );
    const entry = {
      kind: "a.b.c",
      versions: [1],
      body: "heniochos/x/ok",
      retention: "audit",
      contentSlots: [],
      tier: "C0",
      intent: false,
      basis: "fixture",
    };
    const attempt = (over, extra = [], streams = "unknown") => {
      writeFileSync(
        join(root, KIND_FIELDS),
        `{"kinds": [\n${[{ ...entry, ...over }, ...extra].map((e) => JSON.stringify(e).replaceAll('":', '": ').replaceAll('","', '", "')).join(",\n")}\n]}\n`,
      );
      const kinds = [
        {
          kind: "a.b.c",
          owner: "accounting/guard",
          streams,
          versions: "unknown",
          retention: "unknown",
          contentSlots: "unknown",
          maxBodyBytes: "unknown",
          tier: "unknown",
          intent: "unknown",
          sources: ["x.csv:2"],
        },
      ];
      try {
        applyKindFields(root, kinds, ["budget", "ledger"]);
        return kinds[0];
      } catch (e) {
        return String(e.message).split(" at ")[0];
      }
    };
    expect(attempt({})).toMatchObject({
      versions: [1],
      retention: "audit",
      maxBodyBytes: 2 + 3 + 1 + 5,
      owner: "accounting/guard",
      sources: ["x.csv:2", `${KIND_FIELDS}:2`, "packages/p/schemas/x/ok.1.json:1"],
    });
    expect(attempt({ owner: "budget" }).owner).toBe("budget");
    expect(attempt({ owner: "accounting" })).toBe("kind-fields owner-not-a-part");
    expect(attempt({ maxBodyBytes: 64 })).toBe("kind-fields field-unknown");
    expect(attempt({ kind: "a.b.d" })).toBe("kind-fields kind-unregistered");
    expect(attempt({}, [entry])).toBe("kind-fields kind-duplicate");
    expect(attempt({ versions: [2, 1] })).toBe("kind-fields versions-invalid");
    expect(attempt({ versions: [1, 2] }).maxBodyBytes).toBe(2 + 3 + 1 + 5);
    expect(attempt({ versions: [1, 2, 3] })).toBe(
      "kind-fields body-schema-missing heniochos/x/ok@3",
    );
    expect(attempt({ body: "heniochos/x/open" })).toBe(
      "kind-fields body-unbounded heniochos/x/open@1 #/additionalProperties",
    );
    expect(attempt({ retention: "forever" })).toBe("kind-fields retention-invalid");
    expect(attempt({ contentSlots: ["a", "a"] })).toBe("kind-fields content-slots-invalid");
    expect(attempt({ tier: "C9" })).toBe("kind-fields tier-invalid");
    expect(attempt({ intent: "no" })).toBe("kind-fields intent-invalid");
    expect(attempt({ basis: " " })).toBe("kind-fields basis-missing");
    expect(attempt({ streams: ["recovery", "control"] }).streams).toEqual(["control", "recovery"]);
    expect(attempt({}).streams).toBe("unknown");
    for (const streams of [[], ["system"], ["run", "run"], "control"]) {
      expect(attempt({ streams }), JSON.stringify(streams)).toBe("kind-fields streams-invalid");
    }
    expect(attempt({ streams: ["control"] }, [], ["run"])).toBe("kind-fields streams-invalid");
  });
});

// T56a (ADR-207): a kind's structural positions, the closed list of policy-derived scope members the
// ledger's content-field name check skips. Only REQ-SEC-223's six kinds state one, and each pointer
// resolves in every committed body version to a path set in a capability@2 branch's `scope`.
describe("the structural positions of a kind", () => {
  const committed = (path) => JSON.parse(readFileSync(join(REPO_ROOT, path), "utf8"));

  it("keeps the generator's six names equal to contracts' list and its path pattern equal to the committed capability schema's", async () => {
    const contracts = await import(
      pathToFileURL(join(REPO_ROOT, "packages/contracts/dist/authority/index.js")).href
    );
    expect(AUTHORITY_EVENT_KINDS).toEqual([...contracts.AUTHORITY_EVENT_KINDS]);
    const fsRead = committed("packages/contracts/schemas/capability-requirement.1.json").anyOf.find(
      (b) => b.properties.kind.const === "fs.read",
    );
    expect(fsRead.properties.scope.properties.paths.properties.include.items.pattern).toBe(
      PATH_PATTERN,
    );
    expect(fsRead.properties.scope.properties.paths.properties.except.items.pattern).toBe(
      PATH_PATTERN,
    );
  });

  it("states authority.grants.bound's positions from its entry, and parses a pointer's tokens with `~` unescaped", () => {
    const e = JSON.parse(readFileSync(join(REPO_ROOT, KIND_FIELDS), "utf8")).kinds.find(
      (x) => x.kind === "authority.grants.bound",
    );
    expect(buildRegistry().kinds.find((k) => k.kind === e.kind).structuralPositions).toEqual(
      e.structuralPositions,
    );
    // In the committed v4 body, the declared pointers hold, and an approval-minted standing import's scope (S3's `Grant` form, argument-derived) gets none.
    const v4 = [
      {
        id: "heniochos/approval-continuation/grants-bound-body-v4@1",
        schema: committed(
          "packages/contracts/schemas/approval-continuation/grants-bound-body-v4.1.json",
        ),
      },
      // Revision 2 (T94f; ADR-306): the recorded set's positions resolve in it only.
      {
        id: "heniochos/approval-continuation/grants-bound-body-v4@2",
        schema: committed(
          "packages/contracts/schemas/approval-continuation/grants-bound-body-v4.2.json",
        ),
      },
    ];
    const kinds = committed("packages/contracts/schemas/capability-kind.1.json").anyOf.map(
      (b) => b.const,
    );
    expect(checkStructuralPositions(e, v4, kinds)).toBeNull();
    expect(
      checkStructuralPositions(
        { ...e, structuralPositions: ["/standingImports/*/importedGrant/scope/paths"] },
        v4,
        kinds,
      ),
    ).toBe(
      `structural-position-not-scope /standingImports/*/importedGrant/scope/paths ${v4[0].id}`,
    );
    expect(parsePosition("/a~1b/*/c~0d")).toEqual(["a/b", "*", "c~d"]);
    for (const bad of ["", "/", "a/b", "/a//b", "/a/", "/a/~2", 7]) {
      expect(parsePosition(bad), String(bad)).toBeNull();
    }
  });

  it("refuses a list on any kind outside the six, a malformed, empty or duplicate pointer, a content-slot segment, and a pointer that does not resolve to a capability scope's path set", () => {
    const root = tempDir();
    mkdirSync(join(root, "tooling/registry"), { recursive: true });
    mkdirSync(join(root, "packages/p/schemas/x"), { recursive: true });
    writeFileSync(
      join(root, "packages/p/schemas/capability-kind.1.json"),
      JSON.stringify({
        $id: "heniochos/capability-kind@1",
        anyOf: ["fs.read", "exec", "net.fetch"].map((k) => ({ type: "string", const: k })),
      }),
    );
    const str = (pattern) => ({ type: "string", maxLength: 64, ...(pattern ? { pattern } : {}) });
    const list = (items) => ({ type: "array", items, maxItems: 2 });
    const pathSet = {
      type: "object",
      required: ["include", "except"],
      properties: { include: list(str(PATH_PATTERN)), except: list(str(PATH_PATTERN)) },
      additionalProperties: false,
    };
    const closed = (properties) => ({
      type: "object",
      required: Object.keys(properties),
      properties,
      additionalProperties: false,
    });
    const branch = (kind, scope) =>
      closed({ kind: { type: "string", const: kind }, scope: closed(scope) });
    // The factored form (ADR-057): the root and the request are bare-name `$ref`s to `$defs` members, the request a union with a `oneOf` inside.
    const body = (extra = {}) => ({
      $id: "heniochos/x/body@1",
      $defs: {
        PathSet: { $id: "PathSet", ...pathSet },
        Request: {
          $id: "Request",
          anyOf: [
            branch("fs.read", { paths: { $ref: "PathSet" } }),
            {
              oneOf: [
                branch("exec", { cwd: { $ref: "#/$defs/PathSet" }, program: str() }),
                branch("net.fetch", { hosts: list(str()) }),
              ],
            },
          ],
        },
        Body: {
          $id: "Body",
          ...closed({
            outcomes: list(closed({ request: { $ref: "Request" } })),
            loose: closed({ paths: pathSet }),
            mixed: list(
              branch("fs.read", { paths: { anyOf: [pathSet, closed({ digest: str() })] } }),
            ),
            sourced: list(
              closed({
                kind: { anyOf: [{ const: "fs.read" }, { const: "exec" }] },
                scope: { anyOf: [closed({ paths: pathSet }), closed({ cwd: pathSet })] },
              }),
            ),
            ...extra,
          }),
        },
      },
      $ref: "Body",
    });
    writeFileSync(join(root, "packages/p/schemas/x/body.1.json"), JSON.stringify(body()));
    writeFileSync(
      join(root, "packages/p/schemas/x/body.2.json"),
      JSON.stringify({
        ...body(),
        $id: "heniochos/x/body@2",
        $defs: {
          ...body().$defs,
          Request: { $id: "Request", anyOf: [branch("fs.read", { paths: { $ref: "PathSet" } })] },
        },
      }),
    );
    const P = "/outcomes/*/request/scope/paths";
    const C = "/outcomes/*/request/scope/cwd";
    const entry = {
      kind: "authority.grants.bound",
      versions: [1],
      body: "heniochos/x/body",
      retention: "audit",
      contentSlots: [],
      tier: "C0",
      intent: false,
      structuralPositions: [P, C],
      basis: "fixture",
    };
    const attempt = (over, kind = "authority.grants.bound") => {
      writeFileSync(
        join(root, KIND_FIELDS),
        `{"kinds": [\n${JSON.stringify({ ...entry, kind, ...over }).replaceAll('":', '": ')}\n]}\n`,
      );
      const kinds = [
        {
          kind,
          owner: "authority",
          streams: ["run"],
          versions: "unknown",
          retention: "unknown",
          contentSlots: "unknown",
          maxBodyBytes: "unknown",
          tier: "unknown",
          intent: "unknown",
          sources: ["x.csv:2"],
        },
      ];
      try {
        applyKindFields(root, kinds, ["authority"]);
        return kinds[0];
      } catch (e) {
        return String(e.message).split(" at ")[0];
      }
    };
    expect(attempt({}).structuralPositions).toEqual([P, C]);
    expect(Object.hasOwn(attempt({ structuralPositions: undefined }), "structuralPositions")).toBe(
      false,
    );
    for (const kind of AUTHORITY_EVENT_KINDS) {
      expect(attempt({}, kind).structuralPositions, kind).toEqual([P, C]);
    }
    for (const kind of ["ledger.run.created", "authority.issuance.issued", "_acme.plan.noted"]) {
      expect(attempt({}, kind), kind).toBe("kind-fields structural-positions-kind");
    }
    for (const list of [[], "/outcomes", [null]]) {
      expect(attempt({ structuralPositions: list }), JSON.stringify(list)).toBe(
        list[0] === null
          ? "kind-fields structural-position-malformed null"
          : "kind-fields structural-positions-invalid",
      );
    }
    for (const bad of ["", "outcomes/*/request/scope/paths", "/outcomes//paths", "/outcomes/~2"]) {
      expect(attempt({ structuralPositions: [P, bad] }), bad).toBe(
        `kind-fields structural-position-malformed ${JSON.stringify(bad)}`,
      );
    }
    expect(attempt({ structuralPositions: [P, P] })).toBe(
      `kind-fields structural-position-duplicate ${P}`,
    );
    expect(attempt({ contentSlots: ["request"] })).toBe(
      `kind-fields structural-position-slot ${P}`,
    );
    expect(attempt({ structuralPositions: ["/outcomes/*/request/scope/hosts/x"] })).toBe(
      "kind-fields structural-position-unresolved /outcomes/*/request/scope/hosts/x heniochos/x/body@1",
    );
    expect(attempt({ structuralPositions: ["/loose/paths"] })).toBe(
      "kind-fields structural-position-not-scope /loose/paths heniochos/x/body@1",
    );
    expect(attempt({ structuralPositions: ["/outcomes/*/request/scope/hosts"] })).toBe(
      "kind-fields structural-position-not-path-set /outcomes/*/request/scope/hosts heniochos/x/body@1",
    );
    expect(attempt({ structuralPositions: ["/outcomes/*/request/scope/program"] })).toBe(
      "kind-fields structural-position-not-path-set /outcomes/*/request/scope/program heniochos/x/body@1",
    );
    expect(attempt({ structuralPositions: ["/mixed/*/scope/paths"] })).toBe(
      "kind-fields structural-position-not-path-set /mixed/*/scope/paths heniochos/x/body@1",
    );
    // S3's `Grant` form, a union `kind` beside an `anyScope`, is not the `byKind` form this resolver covers.
    expect(attempt({ structuralPositions: ["/sourced/*/scope/paths"] })).toBe(
      "kind-fields structural-position-not-scope /sourced/*/scope/paths heniochos/x/body@1",
    );
    expect(attempt({ structuralPositions: [P, "/outcomes/*/request/scope/paths/include"] })).toBe(
      "kind-fields structural-position-not-scope /outcomes/*/request/scope/paths/include heniochos/x/body@1",
    );
    // A kind const outside capability@2 is no capability scope: the `made.up` branch's paths make the shared pointer fail.
    writeFileSync(
      join(root, "packages/p/schemas/x/body.1.json"),
      JSON.stringify({
        ...body(),
        $defs: {
          ...body().$defs,
          Request: { $id: "Request", anyOf: [branch("made.up", { paths: pathSet })] },
        },
      }),
    );
    expect(attempt({ structuralPositions: [P] })).toBe(
      `kind-fields structural-position-not-scope ${P} heniochos/x/body@1`,
    );
    writeFileSync(join(root, "packages/p/schemas/x/body.1.json"), JSON.stringify(body()));
    // At least one committed version (T94f worker ruling 2; ADR-306): version 2 has no exec branch, so the
    // cwd pointer lands only in version 1, and wherever it lands it is a capability scope's path set.
    expect(attempt({ versions: [1, 2], structuralPositions: [P] }).structuralPositions).toEqual([
      P,
    ]);
    expect(attempt({ versions: [1, 2] }).structuralPositions).toEqual([P, C]);
    // An additive revision's member exists only in the later body: its pointer holds there, in the `byKind` form.
    const later = (extra) =>
      writeFileSync(
        join(root, "packages/p/schemas/x/body.3.json"),
        JSON.stringify({ ...body(extra), $id: "heniochos/x/body@3" }),
      );
    later({ set: closed({ grants: list({ $ref: "Request" }) }) });
    const L = "/set/grants/*/scope/paths";
    expect(attempt({ versions: [1, 3], structuralPositions: [P, L] }).structuralPositions).toEqual([
      P,
      L,
    ]);
    expect(attempt({ versions: [1, 2], structuralPositions: [P, "/set/x/scope/paths"] })).toBe(
      "kind-fields structural-position-unresolved /set/x/scope/paths heniochos/x/body@1,heniochos/x/body@2",
    );
    // Landing somewhere is not enough: in S3's `Grant` form the later member is no `byKind` scope.
    later({ set: closed({ grants: list(body().$defs.Body.properties.sourced.items) }) });
    expect(attempt({ versions: [1, 3], structuralPositions: [P, L] })).toBe(
      `kind-fields structural-position-not-scope ${L} heniochos/x/body@3`,
    );
  });
});
