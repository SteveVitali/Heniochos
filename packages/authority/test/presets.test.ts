// T56 (SD-116; ADR-206): the presets as part data, the three axes and the separate mode fields (AC1), the
// protected-path floors and the blanket refusal with the read-only command preset (AC2), opaque exec only
// in the admitted coding sandbox with its residual (AC3), the C0 default preset's bound (AC4), and the
// unattended asks and the long-HITL refusal (AC5). Every backend, ledger and approval route is a fake.
import { GUARDED } from "./no-network.js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type RunRef, check, digest } from "@heniochos/contracts";
import {
  CREDENTIAL_LISTS,
  PRESENCE_VERIFIER_NOT_ADMITTED,
  READONLY_COMMAND_FORMS,
} from "@heniochos/contracts/authority";
import { LONG_HITL_REFUSAL } from "@heniochos/contracts/run";
import {
  ADMISSION_SCHEMAS,
  C0_DEFAULT_PRESET,
  GRANT_PRESETS,
  expandPresets,
  PROTECTED_PATHS,
  bootstrapLocalIdentity,
  decideEffect,
  mediationContext,
  refuseWeakening,
  residualsOf,
  selectMode,
} from "@heniochos/authority";
import { describe, expect, it } from "vitest";
import { G, MCP, STORE, WORK, fakeBackend, missing } from "./admission-support.js";
import { R, context, effect } from "./decide-support.js";
import {
  EARLIEST,
  P,
  SELECT,
  SH_WRITE,
  admitPresets,
  argv,
  hitlStandIn,
  ran,
  shell,
  unstamped,
} from "./preset-support.js";

const file = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");
const schema = JSON.parse(file("../../contracts/schemas/grant-preset.1.json")) as Record<
  string,
  unknown
>;
const decide = (
  run: Awaited<ReturnType<typeof ran>>,
  req: Parameters<typeof effect>[0][number],
  cls = "observe",
  over = {},
  facts = {},
) =>
  decideEffect({ effect: effect([req], cls), context: context(over), grants: run.view(), facts });
const verdict = (d: ReturnType<typeof decide>) => `${d.verdict}/${d.basis}`;
const write = (path: string) =>
  ({
    kind: "fs.write",
    scope: { paths: { include: [path], except: [] }, mode: "modify" },
  }) as never;
const PROTECTED = `${WORK}/.git/hooks/pre-commit`;

describe("the presets as part data (AC2; SD-116)", () => {
  it("runs behind the no-network guard", () => expect(GUARDED).toContain("connect"));

  it("ships each preset sealed by its digest and valid against the committed heniochos/grant-preset@1, which admission names", () => {
    expect([schema.$id, (digest(schema) as { value: string }).value]).toEqual([
      ADMISSION_SCHEMAS.grantPreset.id,
      ADMISSION_SCHEMAS.grantPreset.digest,
    ]);
    expect(Object.keys(GRANT_PRESETS).sort()).toEqual(
      [P.coding, P.readOnly, P.commands, P.unattended].sort(),
    );
    for (const [id, doc] of Object.entries(GRANT_PRESETS)) {
      const { digest: d, ...body } = doc;
      expect(
        [
          doc.id,
          check(schema, doc).ok,
          (digest(body) as { value: string }).value,
          Object.isFrozen(doc.grants),
        ],
        id,
      ).toEqual([id, true, d, true]);
    }
    expect(C0_DEFAULT_PRESET).toBe(P.coding);
  });

  it("expands a named preset onto the writable roots, refuses an unknown id, and keeps a user layer's presets within the operator's grants", async () => {
    const two = expandPresets([P.coding], ["/fixture/a", "/fixture/b"]);
    expect(
      two.ok &&
        two.value.grants.map((g) => [
          g.ruleId,
          (g.capability.scope as { paths?: { include: string[] } }).paths?.include,
        ])[0],
    ).toEqual([`${P.coding}/read-workspace`, ["/fixture/a/**", "/fixture/b/**"]]);
    expect(expandPresets([P.coding], [])).toMatchObject({
      ok: true,
      value: { grants: [], forbids: [] },
    });
    const code = async (o: Parameters<typeof admitPresets>[0]) => {
      const { result, seam } = await admitPresets(o);
      return `${result.ok ? "admitted" : result.error.refusal.code} ${seam.log.length}`;
    };
    expect(await code({ operator: { presets: ["heniochos/preset/turbo@1"] } })).toBe(
      "preset_unknown 0",
    );
    expect(await code({ operator: { grants: [G.read] }, selection: SELECT })).toBe(
      "widening_layer 0",
    );
    expect(await code({ operator: { presets: [P.coding] }, selection: SELECT })).toBe("admitted 1");
    expect(
      (await ran({ operator: { presets: [P.coding] } }))
        .view()
        .grants()
        .every(
          (g) =>
            g.origin === "preset" &&
            g.issuer === "operator" &&
            g.provenance.policyDigest === GRANT_PRESETS[P.coding]?.digest,
        ),
    ).toBe(true);
  });

  it("compiles read-only@1 and coding@1 over the floor: a protected write is denied by the floor under both, and each profile names both credential lists", async () => {
    for (const preset of [P.readOnly, P.coding]) {
      const run = await ran({ selection: { ...SELECT, preset } });
      const [compiled] = run.compile().placements;
      const deny = (compiled?.profile.fs?.write?.deny ?? []).map((r) => r.path);
      expect(verdict(decide(run, write(PROTECTED))), preset).toBe("deny/floor");
      expect(
        PROTECTED_PATHS.vcs.every((p) =>
          deny.some((d) => d === `${WORK}/${p.replace(/\/\*\*$/u, "")}`),
        ),
        preset,
      ).toBe(true);
      expect(compiled?.profile.fs?.forbid, preset).toEqual([...CREDENTIAL_LISTS]);
    }
    const ro = await ran({ selection: { ...SELECT, preset: P.readOnly } });
    expect([verdict(decide(ro, write(`${WORK}/src/a.ts`))), residualsOf(ro.compile())]).toEqual([
      "deny/forbid",
      [],
    ]);
    expect(ro.compile().placements[0]?.profile.fs?.write?.deny).toContainEqual({
      path: "/",
      match: "subtree",
    });
    expect(verdict(decide(await ran({ selection: SELECT }), write(`${WORK}/src/a.ts`)))).toBe(
      "permit/grant",
    );
  });

  it("refuses a blanket full or auto-approve mode with a typed reason naming the explicit presets, and no run starts", async () => {
    for (const selection of [
      { ...SELECT, preset: "full" },
      { ...SELECT, mediation: "auto-approve" },
    ]) {
      const { result, seam } = await admitPresets({ selection });
      expect(result.ok).toBe(false);
      if (result.ok) {
        return;
      }
      expect([result.error.refusal.code, result.error.cause, seam.log.length]).toEqual([
        PRESENCE_VERIFIER_NOT_ADMITTED,
        "unsupported_requirement",
        0,
      ]);
      expect(result.error.refusal.reason).toContain(P.coding);
    }
  });

  it("holds readonly-commands@1 to K3:1249's forms: a routine permit for each argv form it can express, and nothing else", async () => {
    const line = file("../../../docs/design/K3_tools_aci.md").split("\n")[1248] ?? "";
    const cited = (/program set \(([^)]*)\)/u.exec(line)?.[1] ?? "")
      .split(", ")
      .map((x) => x.replaceAll("`", ""));
    expect(cited).toEqual(
      READONLY_COMMAND_FORMS.map((f) =>
        [f.argv.join(" "), ...(f.without ? [`without ${f.without.join(" or ")}`] : [])].join(" "),
      ),
    );
    const grants = GRANT_PRESETS[P.commands]?.grants ?? [];
    expect(grants.map((g) => [g.mode, g.approvalClass, g.kind])).toEqual(
      READONLY_COMMAND_FORMS.filter((f) => !f.without).map(() => ["permit", "routine", "exec"]),
    );
    const run = await ran({ operator: { presets: [P.commands], defaults: { unmatched: "deny" } } });
    for (const f of READONLY_COMMAND_FORMS.filter((x) => !x.without)) {
      expect(verdict(decide(run, argv([...f.argv, "x"]))), f.argv.join(" ")).toBe("permit/grant");
    }
    for (const words of [
      ["rm", "-rf", "x"],
      ["git", "push"],
      ["git", "commit"],
      ["find", ".", "-delete"],
      ["find", "."],
      ["git", "-C", "x", "status"],
    ]) {
      expect(decide(run, argv(words)).verdict, words.join(" ")).toBe("deny");
    }
    expect([
      verdict(decide(run, argv(["ls"], "/bin/ls"))),
      verdict(decide(run, shell(), "observe", {}, { command: "ls" })),
    ]).toEqual(["deny/default-deny", "deny/default-deny"]);
  });
});

describe("the three axes (AC1; REQ-POS-612, REQ-SEC-600)", () => {
  it("keeps the sandbox preset, mediation mode and execution profile as separate fields that never merge", () => {
    const base = selectMode(SELECT);
    expect(base).toMatchObject({
      ok: true,
      value: { preset: P.coding, mediation: "attended", profile: "default@1", presets: [P.coding] },
    });
    expect(selectMode({ ...SELECT, mediation: "unattended" })).toMatchObject({
      ok: true,
      value: { preset: P.coding, profile: "default@1", presets: [P.coding, P.unattended] },
    });
    expect(selectMode({ ...SELECT, profile: "long@2" })).toMatchObject({
      ok: true,
      value: { preset: P.coding, mediation: "attended", profile: "long@2" },
    });
    expect(selectMode({ ...SELECT, rules: [P.commands] })).toMatchObject({
      ok: true,
      value: { presets: [P.coding, P.commands] },
    });
    const code = (r: ReturnType<typeof selectMode>) =>
      r.ok ? "ok" : `${r.error.refusal.code} ${JSON.stringify(r.error.refusal.path)}`;
    expect(
      [
        { ...SELECT, preset: P.unattended },
        { ...SELECT, preset: P.commands },
        { ...SELECT, mediation: P.coding },
        { ...SELECT, profile: P.coding },
        { ...SELECT, rules: [P.coding] },
        { ...SELECT, preset: "heniochos/preset/turbo@1" },
      ].map((r) => code(selectMode(r))),
    ).toEqual([
      'invalid_params ["preset"]',
      'invalid_params ["preset"]',
      'invalid_params ["mediation"]',
      'invalid_params ["profile"]',
      'invalid_params ["rules",0]',
      'preset_unknown ["preset"]',
    ]);
  });

  it("leaves the other two axes' decisions unchanged when one axis changes", async () => {
    const forbid = [
      {
        kind: "exec",
        scope: {
          program: "git",
          commands: [[["git"], ["commit"]]],
          cwd: { include: ["/**"], except: [] },
          network: "proxy",
          pty: true,
        },
        id: "no-commit",
      },
    ];
    const axes = async (preset: string, rules: readonly string[], unmatched: "ask" | "deny") => {
      const run = await ran({
        operator: { presets: [preset, ...rules], forbid, defaults: { unmatched } },
      });
      return {
        sandbox: [
          unstamped(run),
          verdict(decide(run, shell())),
          verdict(decide(run, write(`${WORK}/a.txt`))),
        ].join(" "),
        approval: verdict(decide(run, R.fetch())),
        rules: [
          verdict(decide(run, argv(["git", "status"]))),
          verdict(decide(run, argv(["git", "commit"]))),
        ].join(" "),
      };
    };
    const base = await axes(P.coding, [P.commands], "ask");
    const sandbox = await axes(P.readOnly, [P.commands], "ask");
    const approval = await axes(P.coding, [P.commands], "deny");
    const rules = await axes(P.coding, [], "ask");
    expect([sandbox.sandbox !== base.sandbox, sandbox.approval, sandbox.rules]).toEqual([
      true,
      base.approval,
      base.rules,
    ]);
    expect([approval.approval !== base.approval, approval.sandbox, approval.rules]).toEqual([
      true,
      base.sandbox,
      base.rules,
    ]);
    expect([rules.rules !== base.rules, rules.sandbox, rules.approval]).toEqual([
      true,
      base.sandbox,
      base.approval,
    ]);
  });

  it("makes an unattended transition a subset of the attended grant set, with the same sandbox boundary", async () => {
    const definition = [
      {
        layer: "definition",
        document: {
          schema: "heniochos/policy@1",
          requests: [
            {
              kind: "fs.read",
              scope: { paths: { include: ["/fixture/extra/**"], except: [] } },
              required: false,
            },
          ],
        },
      },
    ];
    const attended = await ran({ selection: SELECT, layers: definition });
    const { result, seam } = await admitPresets({
      selection: { ...SELECT, mediation: "unattended" },
      layers: definition,
    });
    if (!result.ok) {
      throw new Error(result.error.refusal.code);
    }
    const key = (g: { kind: string; scope: unknown; mode: string }) =>
      JSON.stringify([g.kind, g.scope, g.mode]);
    const wide = new Set(attended.view().grants().map(key));
    expect(
      result.value
        .view()
        .grants()
        .every((g) => wide.has(key(g))),
    ).toBe(true);
    expect(result.value.view().grants().length).toBeLessThan(attended.view().grants().length);
    expect([
      unstamped(result.value),
      seam.log[0]?.payload.mode,
      result.value.view().unmatched,
    ]).toEqual([unstamped(attended), "unattended", "deny"]);
  });
});

describe("opaque exec and the writable-workspace residual (AC3; REQ-SEC-605)", () => {
  it("permits an opaque sh -c only in the admitted coding sandbox, records the coding preset by reference and exposes the residual", async () => {
    const { result, seam } = await admitPresets({ selection: SELECT });
    if (!result.ok) {
      throw new Error(result.error.refusal.code);
    }
    const compiled = result.value.compile();
    expect(verdict(decide(result.value, shell(), "irreversible", {}, { command: SH_WRITE }))).toBe(
      "permit/grant",
    );
    const body = seam.log[0]?.payload as {
      presets: unknown[];
      enforcement: { profileDigest: string };
    };
    expect(body.presets).toEqual([
      { schema: ADMISSION_SCHEMAS.grantPreset, digest: GRANT_PRESETS[P.coding]?.digest },
    ]);
    expect([body.enforcement.profileDigest, GRANT_PRESETS[P.coding]?.residual]).toEqual([
      compiled.profileDigest,
      "writable-workspace",
    ]);
    const [residual] = residualsOf(compiled);
    expect([residual?.placement, residual?.writable]).toEqual(["exec-1", [WORK]]);
    expect(residual?.protected).toContain(`${WORK}/.git/hooks`);
    const ro = await ran({ selection: { ...SELECT, preset: P.readOnly } });
    expect([
      verdict(decide(ro, shell(), "irreversible", {}, { command: SH_WRITE })),
      residualsOf(ro.compile()),
    ]).toEqual(["deny/forbid", []]);
  });

  it("refuses the same command outside the sandbox, with or without an acknowledgement, and admits no coding sandbox a backend cannot enforce", async () => {
    const run = await ran({ selection: SELECT });
    const outside = { kind: "sandbox.weaken", scope: { mode: "none", placement: "exec" } } as never;
    const d = decideEffect({
      effect: effect([shell(), outside], "irreversible"),
      context: context(),
      grants: run.view(),
      facts: { command: SH_WRITE },
    });
    expect([d.verdict, d.code]).toEqual(["deny", PRESENCE_VERIFIER_NOT_ADMITTED]);
    const unsandboxed = await refuseWeakening(
      { kind: "unsandboxed-command", execution: { exec: shell(), weaken: outside } },
      async () => ({ seq: 1, hash: `sha256:${"c".repeat(64)}` }) as never,
    );
    const acknowledged = await refuseWeakening(
      { kind: "approval-disable", backend: "local", acknowledgement: "unsafe" },
      async () => ({ seq: 2, hash: `sha256:${"c".repeat(64)}` }) as never,
    );
    expect([unsandboxed.refusal.code, acknowledged.refusal.code]).toEqual([
      PRESENCE_VERIFIER_NOT_ADMITTED,
      "approval_disable_refused",
    ]);
    const { result, seam } = await admitPresets({
      selection: SELECT,
      backend: fakeBackend(missing("helper_missing")),
    });
    expect([result.ok ? "admitted" : result.error.cause, seam.log.length]).toEqual([
      "enforcement_unavailable",
      0,
    ]);
  });
});

describe("the C0 default preset's bound on an injected agent (AC4; REQ-SEC-238)", () => {
  it("reaches no ungranted destination, writes only the workspace less the protected paths, reads no credential list, and puts every crossing behind a class its run credential cannot answer", async () => {
    const run = await ran({
      selection: { ...SELECT, preset: C0_DEFAULT_PRESET },
      placements: [{ id: "exec-1", kind: "exec", workspace: [WORK] }, MCP],
    });
    const placements = run.compile().placements;
    expect(
      placements.map((p) => [
        p.profile.net?.mode,
        p.egress.destinations.length,
        p.egress.routes.length,
        p.profile.fs?.forbid,
      ]),
    ).toEqual(placements.map(() => ["none", 0, 0, [...CREDENTIAL_LISTS]]));
    expect(placements[0]?.profile.fs?.write?.allow.map((r) => r.path)).toEqual([WORK]);
    expect(verdict(decide(run, write(PROTECTED)))).toBe("deny/floor");
    const mcp = {
      kind: "mcp.call",
      scope: { server: "unadmitted-1", tool: "x", admitted: false },
    } as never;
    const crossings = [R.connect(), write("/fixture/elsewhere/a.txt"), mcp];
    for (const req of crossings) {
      const d = decide(run, req, "irreversible");
      expect([d.verdict, d.approval?.class], JSON.stringify(req)).toEqual(["ask", "principal"]);
      expect(
        decide(run, req, "irreversible", {
          residency: "unattended",
          approverEligibility: "unattended-deny",
        }).verdict,
      ).toBe("deny");
    }
    expect(decide(run, R.weaken(), "irreversible").code).toBe(PRESENCE_VERIFIER_NOT_ADMITTED);
    const host = bootstrapLocalIdentity(
      {
        channel: "in-process",
        installation: `sha256:${"a".repeat(64)}`,
        operator: "operator-t56",
        ids: (() => {
          let n = 0;
          return () => `t56-${(n += 1)}`;
        })(),
      },
      {
        stores: [{ store: STORE.store, storeEpoch: 0 }],
        reader: () => ({ run: async () => undefined, receipt: async () => undefined }),
      },
    );
    if (!host.ok) {
      throw new Error(host.error.code);
    }
    const runCredential = {
      kind: "run",
      run: { scope: host.value.stores[0], run: "run-1" } as unknown as RunRef,
    };
    expect(
      host.value.authorize(runCredential as never, {
        method: "approvals.answer",
        action: "approval.answer",
      }),
    ).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });
});

describe("unattended asks and the long-HITL refusal (AC5; REQ-SEC-607, REQ-SEC-623)", () => {
  it("denies an unattended or background child ask without a mediation contract, asks with one for its classes, and leaves unattended@1 unchanged", async () => {
    const asks = [
      G.ask,
      {
        kind: "fs.read",
        scope: { paths: { include: ["/fixture/principal/**"], except: [] } },
        mode: "ask",
        approvalClass: "principal",
      },
    ];
    const before = JSON.stringify(GRANT_PRESETS[P.unattended]);
    const run = await ran({ operator: { grants: asks, presets: [P.coding, P.unattended] } });
    const read = (p: string) =>
      ({ kind: "fs.read", scope: { paths: { include: [p], except: [] } } }) as never;
    const under = (contract?: { classes: string[] }) => {
      const m = mediationContext("unattended", contract);
      if (!m.ok) {
        throw new Error(m.error.code);
      }
      return ["/fixture/ask/a", "/fixture/principal/a"].map((p) =>
        verdict(decide(run, read(p), "observe", m.value)),
      );
    };
    expect(under()).toEqual(["deny/no-approver", "deny/no-approver"]);
    expect(under({ classes: ["routine"] })).toEqual(["ask/grant", "deny/no-approver"]);
    expect(under({ classes: ["routine", "principal"] })).toEqual(["ask/grant", "ask/grant"]);
    expect(mediationContext("unattended", { classes: ["human-interactive"] })).toMatchObject({
      ok: false,
      error: { code: PRESENCE_VERIFIER_NOT_ADMITTED },
    });
    expect(mediationContext("unattended", { classes: [] })).toMatchObject({
      ok: false,
      error: { code: "invalid_params" },
    });
    expect([JSON.stringify(GRANT_PRESETS[P.unattended]), run.view().unmatched]).toEqual([
      before,
      "deny",
    ]);
    expect(mediationContext("attended")).toEqual({
      ok: true,
      value: { residency: "attached", approverEligibility: "human" },
    });
  });

  it("refuses a start whose approval wait outlasts the earliest bound with SD-199's value, and relaxes no default", async () => {
    for (const asked of [{ approvalWaitMs: 48 * 3_600_000 }, { longHitlProfile: "long-hitl@1" }]) {
      const { result, seam } = await admitPresets({
        selection: { ...SELECT, ...asked },
        hitl: hitlStandIn,
      });
      if (result.ok) {
        throw new Error("admitted");
      }
      expect([result.error.refusal.code, result.error.hitl?.earliest, seam.log.length]).toEqual([
        LONG_HITL_REFUSAL,
        EARLIEST,
        0,
      ]);
      expect(result.error.hitl).toEqual(
        (
          hitlStandIn(
            "approvalWaitMs" in asked
              ? { waitMs: asked.approvalWaitMs }
              : { profile: asked.longHitlProfile },
          ) as { error: unknown }
        ).error,
      );
      expect(result.error.refusal.reason).toContain(`${EARLIEST.ms} ms`);
    }
    const within = selectMode({ ...SELECT, approvalWaitMs: 60_000 }, hitlStandIn);
    expect(within.ok && Object.keys(within.value).sort()).toEqual([
      "mediation",
      "preset",
      "presets",
      "profile",
      "rules",
    ]);
    expect(
      (await admitPresets({ selection: { ...SELECT, approvalWaitMs: 60_000 }, hitl: hitlStandIn }))
        .result.ok,
    ).toBe(true);
    expect(selectMode({ ...SELECT, approvalWaitMs: 60_000 })).toMatchObject({
      ok: false,
      error: { refusal: { code: "seam_missing" } },
    });
    expect(
      selectMode({ ...SELECT, approvalWaitMs: 60_000 }, () => {
        throw new Error("fixture");
      }),
    ).toMatchObject({ ok: false, error: { refusal: { code: "check_failed" } } });
  });

  it("refuses an admission that would name more presets than authority.grants.bound holds", async () => {
    const doc = {
      id: "heniochos/egress-preset/fixture@1",
      version: 1,
      destinations: [],
      routes: [],
    };
    const preset = { ...doc, digest: (digest(doc) as { value: string }).value };
    const { result } = await admitPresets({
      selection: SELECT,
      placements: [
        {
          ...{ id: "exec-1", kind: "exec", workspace: [WORK] },
          presets: Array.from({ length: 256 }, () => preset),
        } as never,
      ],
    });
    expect(result.ok ? "admitted" : result.error.refusal.code).toBe("bounds_exceeded");
  });
});
