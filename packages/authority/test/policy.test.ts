// T30 AC1 and AC2 (REQ-SEC-601, REQ-SEC-208; SD-106): `policy@1` is closed inert data, refused with a
// typed code and path for executable configuration, a secret value (T3's fake credentials), an
// interpolation and an unknown field; and the layers resolve in precedence, a repository layer only
// tightening, a definition layer only requesting, and a widening layer rejected whole.
import { fakeCredential } from "@heniochos/contracts";
import {
  type PolicyLayerInput,
  POLICY_SCHEMA,
  parsePolicy,
  resolvePolicy,
} from "@heniochos/authority";
import { describe, expect, it } from "vitest";

const W = { include: ["/work/**"], except: [] };
const write = (paths: string[], mode = "modify") => ({
  kind: "fs.write",
  scope: { paths: { include: paths, except: [] }, mode },
});
const net = {
  kind: "net.connect",
  scope: {
    host: "registry.npmjs.org",
    port: 443,
    protocol: "https",
    origin: {
      run: { scope: { deployment: "d", tenant: "t", store: "s", storeEpoch: 0 }, run: "r1" },
      ordinal: 1,
    },
  },
};
const VALID = {
  schema: POLICY_SCHEMA,
  presets: ["heniochos/preset/coding@1"],
  defaults: { unmatched: "ask" },
  forbid: [{ kind: "fs.read", scope: { paths: { include: ["/home/u/.ssh/**"], except: [] } } }],
  grants: [
    { ...write(["/work/**"]), mode: "permit", id: "work-write" },
    { ...net, mode: "ask", approvalClass: "routine" },
  ],
  approvals: {
    classes: { routine: ["human", "policy"] },
    standing: { allowed: true, maxScope: "run" },
  },
};
const FACTS = {
  mode: "interactive",
  channel: true,
  principal: "p-1",
  writableRoots: ["/work"],
} as const;
const code = (r: { ok: boolean; error?: { code: string; path?: readonly (string | number)[] } }) =>
  r.ok ? "ok" : `${r.error?.code} ${JSON.stringify(r.error?.path)}`;
const doc = (extra: Record<string, unknown>) => ({ schema: POLICY_SCHEMA, ...extra });
const layers = (...ls: [string, unknown][]): PolicyLayerInput[] =>
  ls.map(([layer, document]) => ({ layer, document }));

describe("parsePolicy (AC1, REQ-SEC-601)", () => {
  it("accepts a valid document as frozen data with a digest", () => {
    const r = parsePolicy(VALID);
    expect(r.ok).toBe(true);
    if (!r.ok) {
      return;
    }
    expect([
      r.value.grants.length,
      r.value.forbid.length,
      r.value.presets,
      r.value.defaults,
    ]).toEqual([2, 1, ["heniochos/preset/coding@1"], { unmatched: "ask" }]);
    expect(r.value.digest).toMatch(/^sha256:[0-9a-f]{64}$/u);
    expect(Object.isFrozen(r.value.grants[0]?.capability.scope)).toBe(true);
    expect(parsePolicy(structuredClone(VALID))).toEqual(r);
  });

  it("refuses executable configuration: code, a live object, an accessor, an include or merge key, a hook", () => {
    const getter = { ...VALID };
    Object.defineProperty(getter, "defaults", {
      get: () => ({ unmatched: "ask" }),
      enumerable: true,
    });
    const cases: [unknown, string][] = [
      [
        { ...VALID, defaults: { unmatched: () => "ask" } },
        'policy_executable ["defaults","unmatched"]',
      ],
      [
        { ...VALID, grants: [{ ...write(["/work/**"]), mode: "permit", id: new Date(0) }] },
        'policy_executable ["grants",0,"id"]',
      ],
      [getter, 'policy_executable ["defaults"]'],
      [{ ...VALID, "<<": { grants: [] } }, 'policy_executable ["<<"]'],
      [{ ...VALID, $include: "/etc/heniochos/extra.yaml" }, 'policy_executable ["$include"]'],
      [
        { ...VALID, approvals: { hooks: { onAsk: "notify.sh" } } },
        'policy_executable ["approvals","hooks"]',
      ],
    ];
    for (const [v, want] of cases) {
      expect(code(parsePolicy(v))).toBe(want);
    }
  });

  it("refuses a secret value anywhere, by T3's credential patterns, and never echoes it", () => {
    const secret = fakeCredential("anthropic-api-key", 3);
    const r = parsePolicy({
      ...VALID,
      grants: [
        {
          kind: "secret.use",
          scope: { name: secret, destination: ["api.example.test:443"], exposure: "header" },
          mode: "permit",
        },
      ],
    });
    expect(code(r)).toBe('policy_secret ["grants",0,"scope","name"]');
    expect(JSON.stringify(r)).not.toContain(secret);
    expect(code(parsePolicy({ ...VALID, presets: [fakeCredential("github-token", 1)] }))).toBe(
      'policy_secret ["presets",0]',
    );
  });

  it("refuses interpolation and template forms in any string", () => {
    for (const s of [
      "/work/${workspace}/**",
      "$HOME/.ssh/**",
      "{{ root }}/**",
      "/work/$(pwd)/x",
      "%{env}",
      "<%= x %>",
    ]) {
      expect(
        code(
          parsePolicy({
            ...VALID,
            forbid: [{ kind: "fs.read", scope: { paths: { include: [s], except: [] } } }],
          }),
        ),
      ).toBe('policy_interpolation ["forbid",0,"scope","paths","include",0]');
    }
  });

  it("refuses an unknown field at every level, and a wrong schema", () => {
    expect(code(parsePolicy({ ...VALID, mediation: { channel: "x" } }))).toBe(
      'policy_unknown_field ["mediation"]',
    );
    expect(
      code(
        parsePolicy({ ...VALID, grants: [{ ...write(["/work/**"]), mode: "permit", note: "x" }] }),
      ),
    ).toBe('policy_unknown_field ["grants",0,"note"]');
    expect(
      code(parsePolicy({ ...VALID, defaults: { unmatched: "ask", fallback: "permit" } })),
    ).toBe('policy_unknown_field ["defaults","fallback"]');
    expect(code(parsePolicy({ ...VALID, schema: "heniochos/policy@2" }))).toBe(
      'policy_invalid ["schema"]',
    );
    expect(
      code(
        parsePolicy({
          ...VALID,
          grants: [{ kind: "fs.write", scope: "anything under /work", mode: "permit" }],
        }),
      ),
    ).toBe('scope_free_text ["grants",0,"scope"]');
    expect(
      code(
        parsePolicy({
          ...VALID,
          grants: Array.from({ length: 4097 }, () => ({ ...write(["/work/a"]), mode: "permit" })),
        }),
      ),
    ).toBe('policy_too_large ["grants"]');
  });
});

describe("resolvePolicy (AC2, REQ-SEC-208)", () => {
  const operator = doc({
    grants: [
      { ...write(["/work/**"]), mode: "permit" },
      { ...net, mode: "permit" },
    ],
  });

  it("applies a repository layer that narrows: a forbid, and a permit lowered to ask", () => {
    const r = resolvePolicy(
      layers(
        ["operator", operator],
        [
          "repository",
          doc({
            forbid: [write(["/work/vendor/**"])],
            grants: [{ ...write(["/work/src/**"]), mode: "ask" }],
            defaults: { unmatched: "deny" },
          }),
        ],
      ),
      FACTS,
    );
    expect(code(r)).toBe("ok");
    if (!r.ok) {
      return;
    }
    expect(r.value.forbids.map((f) => f.layer)).toEqual(["repository"]);
    expect(
      r.value.grants.filter((g) => g.layer === "repository").map((g) => [g.mode, g.origin]),
    ).toEqual([["ask", "operator-policy"]]);
    expect(r.value.unmatched).toBe("deny");
    expect(r.value.policyDigests.map((d) => d.layer)).toEqual(["operator", "repository"]);
  });

  it("rejects a widening repository layer whole: a new grant, a permit, a request, a raised default, a floor lift", () => {
    const widen: [Record<string, unknown>, string][] = [
      [{ grants: [{ ...write(["/etc/**"]), mode: "ask" }] }, '["layers",1,"document","grants",0]'],
      [
        { grants: [{ ...write(["/work/src/**"]), mode: "permit" }] },
        '["layers",1,"document","grants",0]',
      ],
      [
        { requests: [{ ...write(["/etc/**"]), required: false }] },
        '["layers",1,"document","requests"]',
      ],
      [{ floor: { lift: ["floor/git-push"] } }, '["layers",1,"document","floor"]'],
      [{ presets: ["heniochos/preset/coding@1"] }, '["layers",1,"document","presets"]'],
    ];
    for (const [d, path] of widen) {
      expect(
        code(
          resolvePolicy(
            layers(
              ["operator", operator],
              ["repository", doc({ forbid: [write(["/work/x"])], ...d })],
            ),
            FACTS,
          ),
        ),
      ).toBe(`widening_layer ${path}`);
    }
    const strict = doc({ ...operator, defaults: { unmatched: "deny" } });
    expect(
      code(
        resolvePolicy(
          layers(["operator", strict], ["repository", doc({ defaults: { unmatched: "ask" } })]),
          FACTS,
        ),
      ),
    ).toBe('widening_layer ["layers",1,"document","defaults","unmatched"]');
  });

  it("lets a definition layer only request, and keeps a user layer within the operator's grants", () => {
    expect(
      code(
        resolvePolicy(
          layers(
            ["operator", operator],
            ["definition", doc({ grants: [{ ...write(["/work/a"]), mode: "permit" }] })],
          ),
          FACTS,
        ),
      ),
    ).toBe('widening_layer ["layers",1,"document","grants",0]');
    expect(
      code(
        resolvePolicy(
          layers(
            ["operator", operator],
            ["user", doc({ grants: [{ ...write(["/home/u/**"]), mode: "permit" }] })],
          ),
          FACTS,
        ),
      ),
    ).toBe('widening_layer ["layers",1,"document","grants",0]');
    expect(
      code(
        resolvePolicy(
          layers(
            ["operator", operator],
            ["user", doc({ grants: [{ ...write(["/work/docs/**"]), mode: "permit" }] })],
          ),
          FACTS,
        ),
      ),
    ).toBe("ok");
    expect(
      code(
        resolvePolicy(
          layers(
            ["operator", doc({ grants: [{ ...write(["/work/**"]), mode: "ask" }] })],
            ["user", doc({ grants: [{ ...write(["/work/a"]), mode: "permit" }] })],
          ),
          FACTS,
        ),
      ),
    ).toBe('widening_layer ["layers",1,"document","grants",0]');
  });

  it("turns a request outside the operator and user grants into an ask in an interactive run", () => {
    const def = doc({
      requests: [
        { ...write(["/work/src/a.ts"]), required: true },
        { ...write(["/srv/out/**"]), required: true },
        { ...write(["/work/b"]), mode: "ask", required: false },
      ],
    });
    const r = resolvePolicy(layers(["operator", operator], ["definition", def]), FACTS);
    expect(code(r)).toBe("ok");
    if (!r.ok) {
      return;
    }
    expect(r.value.outcomes.map((o) => o.outcome)).toEqual([
      "granted-permit",
      "granted-ask",
      "granted-ask",
    ]);
    expect(
      r.value.grants
        .filter((g) => g.origin === "definition-request")
        .map((g) => [g.mode, g.issuer]),
    ).toEqual([
      ["permit", "authority"],
      ["ask", "authority"],
      ["ask", "authority"],
    ]);
  });

  it("refuses an unattended admission for a required uncovered request, and drops an optional one with its outcome", () => {
    const unattended = { ...FACTS, mode: "unattended" } as const;
    expect(
      code(
        resolvePolicy(
          layers(
            ["operator", operator],
            ["definition", doc({ requests: [{ ...write(["/srv/out/**"]), required: true }] })],
          ),
          unattended,
        ),
      ),
    ).toBe('admission_denied ["layers",1,"document","requests",0]');
    const r = resolvePolicy(
      layers(
        ["operator", operator],
        ["definition", doc({ requests: [{ ...write(["/srv/out/**"]), required: false }] })],
      ),
      unattended,
    );
    expect(
      r.ok && [
        r.value.outcomes.map((o) => o.outcome),
        r.value.grants.some((g) => g.origin === "definition-request"),
        r.value.unmatched,
      ],
    ).toEqual([["dropped"], false, "deny"]);
  });

  it("refuses any source that is not a policy layer: the run layer, model or tool output, steering, a duplicate", () => {
    expect(code(resolvePolicy(layers(["run", operator]), FACTS))).toBe(
      'layer_not_input ["layers",0,"layer"]',
    );
    for (const l of ["model", "tool", "steering", "strategy", "participant"]) {
      expect(code(resolvePolicy(layers([l, operator]), FACTS))).toBe(
        'layer_unknown ["layers",0,"layer"]',
      );
    }
    expect(code(resolvePolicy(layers(["operator", operator], ["operator", operator]), FACTS))).toBe(
      'layer_duplicate ["layers",1,"layer"]',
    );
    expect(
      code(
        resolvePolicy(
          layers(["operator", doc({ requests: [{ ...write(["/a"]), required: true }] })]),
          FACTS,
        ),
      ),
    ).toBe('layer_field_invalid ["layers",0,"document","requests"]');
  });

  it("degrades an ask default to deny without a channel or in an unattended run", () => {
    for (const [facts, want] of [
      [FACTS, "ask"],
      [{ ...FACTS, channel: false }, "deny"],
      [{ ...FACTS, mode: "unattended" }, "deny"],
    ] as const) {
      const r = resolvePolicy(layers(["operator", operator]), facts);
      expect(r.ok && r.value.unmatched).toBe(want);
    }
    expect(W.include).toEqual(["/work/**"]);
  });
});
