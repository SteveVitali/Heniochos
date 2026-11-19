// T55 AC1, AC2, AC3, AC5 and AC6 (REQ-SEC-203, -204, -210, -239, -620, REQ-SCOPE-323; SD-114): `decide`
// is total, deterministic and free of I/O over generated inputs, and a monitor fault is a recorded deny;
// verdicts combine deny > ask > permit under every rule and requirement order; an unmatched requirement
// asks only with a channel in an interactive run; a matched ask with no approver is a typed deny; an
// advisory risk raises and never lowers the required approval; each effect-class rule of S3 §4.5 holds;
// the integrity facts are recorded and read by no rule; and an egress ask never offers `once`.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { canonicalize } from "@heniochos/contracts";
import type { GrantSetView } from "@heniochos/authority";
import { type DecideInput, decideEffect, integrityOf } from "@heniochos/authority";
import { describe, expect, it } from "vitest";
import { createAuthority as createFromSource, tableOf } from "../src/admit.js";
import { FORBID, GR, R, admitRun, context, effect, permutations } from "./decide-support.js";

const same = (a: unknown, b: unknown) =>
  canonicalize(a).ok && JSON.stringify(canonicalize(a)) === JSON.stringify(canonicalize(b));
const of = async (grants: readonly object[], o: Parameters<typeof admitRun>[1] = {}) =>
  (await admitRun(grants, o)).view();
const decide = (
  view: GrantSetView,
  e: DecideInput["effect"],
  c = context(),
  facts: DecideInput["facts"] = {},
) => decideEffect({ effect: e, context: c, grants: view, facts });

describe("decide is pure, total and deterministic (AC1, REQ-SEC-203)", () => {
  it("answers every generated input with a verdict, the same one twice, and never throws", async () => {
    const view = await of([GR.read, GR.readAsk, GR.write, GR.exec, GR.fetch], {
      forbid: [FORBID],
      unmatched: "ask",
    });
    const pool = [
      R.read(),
      R.read("/fixture/data/secret/k"),
      R.write(),
      R.write("/elsewhere/x"),
      R.exec(),
      R.exec([[["git"], ["push"]]]),
      R.fetch(),
      R.fetch("other.example.org:443"),
      R.connect(),
      R.weaken(),
      { kind: "net.listen", scope: {} },
      { kind: "fs.read", scope: { paths: "/" } },
      null,
    ];
    const classes = [
      "pure",
      "observe",
      "idempotent",
      "compensable",
      "irreversible",
      "unknown",
      undefined,
    ];
    let seed = 0x2545f491;
    const next = (n: number) => ((seed = (seed * 1103515245 + 12345) >>> 0), seed % n);
    for (let i = 0; i < 300; i += 1) {
      const reqs = Array.from({ length: next(4) }, () => pool[next(pool.length)]);
      const e = effect(reqs as never, classes[next(classes.length)] as string, 1 + next(5), {
        origin: ["model", "egress", "invoke"][next(3)],
      });
      const c = context({
        residency: next(2) ? "attached" : "unattended",
        approverEligibility: ["human", "routine-reviewer", "unattended-deny"][next(3)],
      });
      const facts = {
        exposure: next(2) ? [{ kind: "input" as const, integrity: "untrusted" as const }] : [],
        ...(next(3) === 0 ? { advisory: { risk: "high" as const, source: "model" as const } } : {}),
        ...(next(4) === 0 ? { budgetExhausted: "money" } : {}),
      };
      const a = decide(view, e, c, facts);
      expect(["permit", "deny", "ask"]).toContain(a.verdict);
      expect(
        same(a, decide(view, structuredClone(e), structuredClone(c), structuredClone(facts))),
        `input ${i}`,
      ).toBe(true);
    }
  });

  it("turns a fault inside the monitor into a deny with basis monitor-fault", async () => {
    const view = await of([GR.read]);
    const broken = {
      ...view,
      matching: () => {
        throw new Error("index corrupt");
      },
    } as GrantSetView;
    expect(decide(broken, effect([R.read()]))).toMatchObject({
      verdict: "deny",
      basis: "monitor-fault",
      code: "monitor_fault",
      grantIds: [],
    });
    expect(decideEffect(null as never)).toMatchObject({
      verdict: "deny",
      basis: "monitor-fault",
      effectClass: "irreversible",
    });
    expect(
      decide(view, effect([R.read()]), context(), {
        exposure: [{ kind: "input", integrity: "trusted" as never }],
      }).basis,
    ).toBe("monitor-fault");
  });

  it("imports no I/O, model or user code, and reads no clock or randomness (a static check)", () => {
    for (const f of ["decide.ts", "scopes.ts", "floor.ts", "literals.ts", "exec.ts"]) {
      const src = readFileSync(fileURLToPath(new URL(`../src/${f}`, import.meta.url)), "utf8");
      const specifiers = [...src.matchAll(/(?:from|import)\s*\(?\s*"([^"]+)"/gu)].map(
        (m) => m[1] as string,
      );
      expect(
        specifiers.filter((s) => !s.startsWith("./") && !s.startsWith("@heniochos/contracts")),
        f,
      ).toEqual([]);
      expect(src, f).not.toMatch(
        /Date\s*\.\s*now|new\s+Date\s*\(|Math\s*\.\s*random|performance\s*\.|process\s*\.|globalThis|fetch\s*\(|setTimeout|setInterval|eval\s*\(|new\s+Function|import\s*\(/u,
      );
    }
  });
});

describe("verdict combination and defaults (AC2, REQ-SEC-210, REQ-SCOPE-323)", () => {
  it("is deny > ask > permit under every grant order and every requirement order", async () => {
    const grants = [GR.read, GR.write, { ...GR.fetch, mode: "ask" }];
    const reqs = [R.read(), R.write(), R.fetch(), R.read("/fixture/data/secret/k")];
    for (const order of permutations(grants)) {
      const view = await of(order, { forbid: [FORBID] });
      for (const rs of permutations(reqs)) {
        expect(decide(view, effect(rs, "idempotent"))).toMatchObject({
          verdict: "deny",
          basis: "forbid",
          ruleIds: ["no-secret"],
        });
      }
      for (const rs of permutations(reqs.slice(0, 3))) {
        expect(decide(view, effect(rs, "idempotent"))).toMatchObject({
          verdict: "ask",
          basis: "grant",
        });
      }
      for (const rs of permutations(reqs.slice(0, 2))) {
        expect(decide(view, effect(rs, "idempotent"))).toMatchObject({
          verdict: "permit",
          basis: "grant",
        });
      }
    }
  });

  it("asks for an unmatched requirement only with an approval channel in an interactive run, else denies with a type", async () => {
    const view = await of([GR.read], { unmatched: "ask" });
    const at = (residency: string, approverEligibility: string) =>
      decide(view, effect([R.fetch()]), context({ residency, approverEligibility }));
    expect(at("attached", "human")).toMatchObject({ verdict: "ask", basis: "default-ask" });
    for (const [r, e] of [
      ["unattended", "human"],
      ["attached", "unattended-deny"],
      ["unattended", "unattended-deny"],
    ]) {
      expect(at(r as string, e as string)).toMatchObject({
        verdict: "deny",
        basis: "default-deny",
        code: "default_deny",
      });
    }
    expect(decide(await of([GR.read], { unmatched: "deny" }), effect([R.fetch()]))).toMatchObject({
      verdict: "deny",
      basis: "default-deny",
    });
  });

  it("denies a matched ask with no approver, typed no-approver", async () => {
    const view = await of([GR.readAsk]);
    expect(
      decide(view, effect([R.read()]), context({ approverEligibility: "unattended-deny" })),
    ).toMatchObject({ verdict: "deny", basis: "no-approver", code: "no_approver" });
    expect(decide(view, effect([R.read()]), context({ residency: "unattended" }))).toMatchObject({
      verdict: "deny",
      basis: "no-approver",
    });
    expect(
      decide(
        view,
        effect([R.read()], "irreversible"),
        context({ approverEligibility: "routine-reviewer" }),
      ),
    ).toMatchObject({ verdict: "deny", basis: "no-approver" });
  });

  it("lets an advisory risk input raise the required approval and never lower it", async () => {
    const view = await of([GR.read, GR.readAsk]);
    const permit = await of([GR.read]);
    const high = { advisory: { risk: "high", source: "judge" } } as const;
    const low = { advisory: { risk: "low", source: "model" } } as const;
    expect(decide(permit, effect([R.read()]), context(), high)).toMatchObject({
      verdict: "ask",
      approval: { class: "principal" },
    });
    expect(
      decide(permit, effect([R.read()]), context(), {
        advisory: { risk: "medium", source: "model" },
      }),
    ).toMatchObject({ verdict: "ask", approval: { class: "routine" } });
    expect(decide(permit, effect([R.read()]), context(), low)).toMatchObject({ verdict: "permit" });
    expect(decide(view, effect([R.read()], "irreversible"), context(), low)).toMatchObject({
      verdict: "ask",
      approval: { class: "principal" },
    });
    expect(
      decide(
        await of([GR.read], { forbid: [FORBID] }),
        effect([R.read("/fixture/data/secret/k")]),
        context(),
        low,
      ),
    ).toMatchObject({ verdict: "deny", basis: "forbid" });
  });
});

describe("the effect-class rules (AC3, REQ-SEC-204)", () => {
  it("permits a pure call with no requirements without a grant lookup, and records it", async () => {
    const view = await of([GR.read]);
    const blind = {
      ...view,
      matching: () => {
        throw new Error("looked up");
      },
      forbids: () => {
        throw new Error("looked up");
      },
    } as GrantSetView;
    expect(decide(blind, effect([], "pure"))).toMatchObject({
      verdict: "permit",
      basis: "no-requirement",
      effectClass: "pure",
      grantIds: [],
      singleUse: false,
    });
    expect(decide(view, effect([], "observe"))).toMatchObject({
      verdict: "deny",
      basis: "default-deny",
    });
  });

  const table = [
    {
      name: "observe within a read grant",
      reqs: [R.read()],
      cls: "observe",
      expect: { verdict: "permit", effectClass: "observe", singleUse: false },
    },
    {
      name: "idempotent within a write grant",
      reqs: [R.write()],
      cls: "idempotent",
      expect: { verdict: "permit", effectClass: "idempotent", singleUse: false },
    },
    {
      name: "compensable with a permitted compensation",
      reqs: [R.write()],
      cls: "compensable",
      comp: [R.write(`${"/fixture/work"}/out/b.txt`)],
      expect: { verdict: "permit", effectClass: "compensable", singleUse: false },
    },
    {
      name: "compensable with an unpermitted compensation is irreversible",
      reqs: [R.write()],
      cls: "compensable",
      comp: [R.write("/elsewhere/undo")],
      expect: { verdict: "permit", effectClass: "irreversible", singleUse: true },
    },
    {
      name: "compensable with no declared compensation is irreversible",
      reqs: [R.write()],
      cls: "compensable",
      expect: { verdict: "permit", effectClass: "irreversible", singleUse: true },
    },
    {
      name: "irreversible is single-use",
      reqs: [R.exec([[["ls"]]])],
      cls: "irreversible",
      expect: { verdict: "permit", effectClass: "irreversible", singleUse: true },
    },
    {
      name: "an unknown class is irreversible",
      reqs: [R.exec([[["ls"]]])],
      cls: "risky",
      expect: { verdict: "permit", effectClass: "irreversible", singleUse: true },
    },
    {
      name: "an irreversible ask needs the principal class",
      reqs: [R.read()],
      cls: "irreversible",
      grants: [GR.readAsk],
      expect: { verdict: "ask", approval: { class: "principal" } },
    },
    {
      name: "a compensable ask with an unpermitted compensation needs the principal class",
      reqs: [R.read()],
      cls: "compensable",
      grants: [GR.readAsk],
      comp: [R.write("/elsewhere/undo")],
      expect: { verdict: "ask", effectClass: "irreversible", approval: { class: "principal" } },
    },
    {
      name: "a weakening needs a presence verifier C0 does not admit",
      reqs: [R.weaken()],
      cls: "irreversible",
      unmatched: "ask",
      expect: { verdict: "deny", basis: "no-approver", code: "presence_verifier_not_admitted" },
    },
  ] as const;
  for (const row of table) {
    it(row.name, async () => {
      const view = await of(
        "grants" in row ? row.grants : [GR.read, GR.write, GR.exec],
        "unmatched" in row ? { unmatched: row.unmatched } : {},
      );
      expect(
        decide(
          view,
          effect(row.reqs, row.cls),
          context(),
          "comp" in row ? { compensation: row.comp } : {},
        ),
      ).toMatchObject(row.expect);
    });
  }

  it("denies by the floor first, whatever the grants, and an exhausted budget for anything but budget.extend", async () => {
    const view = await of([GR.exec, GR.read]);
    expect(
      decide(view, effect([R.exec([[["git"], ["push"], ["--force"]]])], "irreversible")),
    ).toMatchObject({ verdict: "deny", basis: "floor", ruleIds: ["floor/git-push"] });
    expect(
      decide(view, effect([R.exec()], "irreversible"), context(), {
        command: "echo ok && git push --force origin main",
      }),
    ).toMatchObject({ verdict: "deny", basis: "floor" });
    expect(decide(view, effect([R.read()]), context(), { budgetExhausted: "money" })).toMatchObject(
      { verdict: "deny", basis: "budget-exhausted" },
    );
    expect(
      decide(
        view,
        effect([R.read()], "observe", 1, {
          mediation: { origin: "reported", placement: "host", coverage: [] },
        }),
      ),
    ).toMatchObject({ verdict: "deny", basis: "fidelity" });
  });
});

describe("the integrity facts (AC5, REQ-SEC-239)", () => {
  it("records untrustedSinceTrustedInput and a label summary, and no rule reads them", async () => {
    const view = await of([GR.read, GR.readAsk, GR.write], { forbid: [FORBID], unmatched: "ask" });
    const histories = [
      [],
      [{ kind: "input", integrity: "endorsed" }],
      [
        { kind: "input", integrity: "untrusted" },
        { kind: "input", integrity: "unknown" },
      ],
      [
        { kind: "input", integrity: "untrusted" },
        { kind: "principal-input", quotesUntrusted: false },
      ],
    ] as const;
    for (const e of [
      effect([R.read()]),
      effect([R.write()], "idempotent"),
      effect([R.read("/fixture/data/secret/k")]),
      effect([R.fetch()], "irreversible"),
    ]) {
      const all = histories.map((exposure) => decide(view, e, context(), { exposure }));
      const essence = all.map((o) =>
        JSON.stringify([
          o.verdict,
          o.basis,
          o.grantIds,
          o.ruleIds,
          o.approval ?? null,
          o.effectClass,
        ]),
      );
      expect(new Set(essence).size, JSON.stringify(e.requirements)).toBe(1);
      expect(all.map((o) => o.integrity.untrustedSinceTrustedInput)).toEqual([
        false,
        false,
        true,
        false,
      ]);
    }
    expect(
      integrityOf([
        { kind: "input", integrity: "untrusted" },
        { kind: "input", integrity: "endorsed" },
      ]),
    ).toEqual({
      untrustedSinceTrustedInput: true,
      labels: { joined: "untrusted", endorsed: 1, untrusted: 1, unknown: 0 },
    });
  });
});

describe("egress once, C0 branch (AC6, REQ-SEC-620)", () => {
  it("withholds once from an egress ask, offers it elsewhere, and a once selection mints no grant", async () => {
    // The table is kept off the package index (ADR-133), so this run is admitted through the source module that holds it.
    const run = await admitRun([GR.read, GR.readAsk], {
      unmatched: "ask",
      factory: createFromSource as never,
    });
    const egress = decide(run.view(), effect([R.connect()], "observe", 1, { origin: "egress" }));
    expect(egress).toMatchObject({
      verdict: "ask",
      approval: { offeredScopes: ["run", "standing"] },
    });
    expect(decide(run.view(), effect([R.connect()], "observe")).approval?.offeredScopes).toEqual([
      "once",
      "run",
      "standing",
    ]);
    const table = tableOf(run);
    const before = run.view().grants().length;
    const once = await table?.mint({
      approval: "ap-1",
      resolution: {
        stream: { kind: "run", ref: { scope: run.view().runId } },
        seq: 9,
        hash: `sha256:${"9".repeat(64)}`,
      } as never,
      ask: run
        .view()
        .grants()
        .find((g) => g.mode === "ask")?.id.id as string,
      capability: R.read(),
      scopeKind: "once" as never,
    });
    expect(once?.ok ? "minted" : once?.error.code).toBe("mint_scope_invalid");
    expect(run.view().grants().length).toBe(before);
  });

  it("builds no retry or origin binding: no source constructs one (a static check)", () => {
    for (const f of ["decide.ts", "point.ts", "census.ts", "grants.ts", "admit.ts", "compile.ts"]) {
      const src = readFileSync(fileURLToPath(new URL(`../src/${f}`, import.meta.url)), "utf8");
      expect(src, f).not.toMatch(
        /EgressRetryBinding|egress-retry|retryIdentity|refusedConnection/u,
      );
    }
  });
});
