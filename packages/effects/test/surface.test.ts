// T28 AC1 and AC3, and T37 AC2 and AC4 (below): the class vocabulary equals the registered `effect.class@1` domain and its schema;
// no API report, committed schema or generated type of any package carries an exactly-once claim; and
// the part's manifest and docs page keep the package graph's edges and the neutral phrase.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { DELIVERY_MODES, EFFECT_CLASSES } from "@heniochos/contracts/run";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
/**
 * Each `DispatchPermit` occurrence in a signature, in order, and whether it is a received parameter:
 * `permit: DispatchPermit` directly inside a parameter list, followed by `,` or `)`. A return type,
 * a field, a property, a type argument or a member of an object type is not one.
 */
function permitUses(text: string): boolean[] {
  const uses: boolean[] = [];
  const open: string[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i] as string;
    if ("({[<".includes(ch)) {
      open.push(ch);
    } else if (")}]".includes(ch) || (ch === ">" && text[i - 1] !== "=")) {
      open.pop();
    } else if (
      text.startsWith("DispatchPermit", i) &&
      !/\w/u.test(text[i - 1] ?? "") &&
      !/\w/u.test(text[i + 14] ?? "")
    ) {
      uses.push(
        open.at(-1) === "(" &&
          /\bpermit: $/u.test(text.slice(0, i)) &&
          /^[,)]/u.test(text.slice(i + 14)),
      );
    }
  }
  return uses;
}
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const files = (dir: string): string[] =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? files(join(dir, d.name)) : [join(dir, d.name)],
  );

describe("the class vocabulary (AC1)", () => {
  it("equals the registered effect.class@1 domain and the committed schema, unchanged", () => {
    const domain = read("docs/design/X1_artifacts/reserved-values.csv")
      .split("\n")
      .filter((l) => l.startsWith("effect.class@1,"))
      .map((l) => l.split(",")[1]);
    expect([...EFFECT_CLASSES].sort()).toEqual([...domain].sort());
    const schema = JSON.parse(read("packages/contracts/schemas/effect-class.1.json")) as {
      $id: string;
      anyOf: { const: string }[];
    };
    expect([schema.$id, schema.anyOf.map((m) => m.const).sort()]).toEqual([
      "heniochos/effect-class@1",
      [...EFFECT_CLASSES].sort(),
    ]);
  });
});

describe("no exactly-once claim (AC3)", () => {
  it("is carried by no API report, committed schema or generated type, and by no delivery mode", () => {
    const claim = /exactly[-_ ]?once/iu;
    const surfaces = [
      ...readdirSync(join(ROOT, "packages")).flatMap((p) => {
        try {
          return files(`packages/${p}/api`);
        } catch {
          return [];
        }
      }),
      ...files("packages/contracts/schemas"),
      "packages/contracts/src/generated/types.ts",
    ];
    expect(surfaces.length).toBeGreaterThan(10);
    expect(surfaces.filter((f) => claim.test(read(f)))).toEqual([]);
    expect(DELIVERY_MODES.filter((m) => claim.test(m))).toEqual([]);
    expect(files("packages/effects/api").length).toBeGreaterThan(0);
  });
});

describe("the effects manifest and docs page", () => {
  it("depends on contracts only, with SD-080's ledger store and testkit as devDependencies", () => {
    const m = JSON.parse(read("packages/effects/package.json")) as Record<
      string,
      Record<string, string> | undefined
    >;
    expect([
      m.dependencies,
      Object.keys(m.peerDependencies ?? {}),
      Object.keys(m.devDependencies ?? {}).sort(),
    ]).toEqual([
      undefined,
      ["@heniochos/contracts"],
      ["@heniochos/contracts", "@heniochos/ledger", "@heniochos/testkit"],
    ]);
    expect(
      read("docs/2_canonical_spec_artifacts/package-graph.csv")
        .split("\n")
        .find((l) => l.startsWith("effects,")),
    ).toContain(",C0,contracts,,R3,");
    for (const f of files("packages/effects/src")) {
      expect(
        read(f)
          .match(/from "(@heniochos\/[a-z-]+)/gu)
          ?.every((i) => i.endsWith("@heniochos/contracts")) ?? true,
        f,
      ).toBe(true);
    }
  });

  it("names its surface and uses the neutral phrase", () => {
    const page = read("packages/effects/README.md");
    for (const name of [
      "DELIVERY",
      "EFFECT_CLASS_VOCABULARY",
      "checkEffectSpec",
      "keyForwarding",
      "derivePlan",
      "effectDelivery",
      "resumePlan",
      "mergePlans",
      "planPolicy",
      "effectKey",
      "bindKey",
      "checkKeyBinding",
      "classifyFailure",
      "FAILURE_CLASSES",
      "attemptCount",
      "nextAttempt",
      "admitAttempt",
      "idempotency_mode_required",
      "key_input_excluded",
      "key_args_mismatch",
      "createEffectGate",
      "GATE_REFUSALS",
      "EFFECT_EVENT_SCHEMAS",
      "foldEvent",
      "viewOf",
      "effect_in_doubt",
      "recheck_denied",
      "lease_low",
      "wordingOf",
      "EFFECT_WORDING",
      "TERMINAL_KINDS",
      "admitRecoveryWork",
      "reconcileWork",
      "RECOVERY_WORK_REFUSALS",
      "subject_terminal",
      "recovery_work_required",
      "createResumer",
      "checkCode",
      "inactivity",
      "PROGRESS_KINDS",
      "RESUMER_ERRORS",
      "RESUME_STEPS",
      "RESUME_REFUSALS",
      "ReplayJournal",
      "onRefusal: 'close'",
      "providerEffects: 'may_have_run'",
    ]) {
      expect(page, name).toContain(`\`${name}`);
    }
    expect(page).toContain("This package contains no third-party proprietary material.");
    expect(page).not.toMatch(/prior project|predecessor|earlier codebase/iu);
  });
});

describe("no path runs a tool outside the journal (T37 AC2, REQ-POS-808 superseded by REQ-RUN-300)", () => {
  it("offers no setting, flag or API that skips the intent, the decision or the marker", async () => {
    const { createEffectGate } = await import("@heniochos/effects");
    const run = JSON.parse(read("packages/contracts/api/run.api.json")) as {
      exports: Record<
        string,
        { members?: Record<string, { signature?: string }> } & Record<string, unknown>
      >;
    };
    const gate = JSON.stringify(run.exports.EffectGate);
    // Only the gate hands out a permit: dispatch and run commit the marker first (gate.test.ts), and
    // recover's caller actions only receive one as a parameter, after its marker (T39, recovery.test.ts).
    // Every occurrence is checked, so a signature that also returns or exposes a permit fails (T40).
    const signature = (n: string) => (run.exports[n] as { signature?: string[] }).signature ?? [];
    const handsOut = (n: string) => permitUses(signature(n).join("\n")).some((param) => !param);
    expect(
      Object.keys(run.exports)
        .filter(
          (n) =>
            JSON.stringify(run.exports[n]).includes("DispatchPermit") &&
            !["EffectGate", "DispatchPermit"].includes(n),
        )
        .filter(handsOut),
    ).toEqual([]);
    expect(gate).toMatch(/dispatch/u);
    const optOut = /opt[-_ ]?out|unjournal|skip[-_ ]?journal|bypass|journal:\s*false|untracked/iu;
    for (const f of [
      ...files("packages/effects/src"),
      "packages/contracts/src/run/effects.ts",
      "packages/contracts/src/sources/effects.ts",
      "packages/contracts/schemas/effect-proposal.1.json",
      "packages/contracts/schemas/effect-spec.1.json",
    ]) {
      expect(read(f), f).not.toMatch(optOut);
    }
    const seams = {
      writer: {},
      reader: {},
      lease: { onLost: () => () => undefined },
      decide: {},
      decisionDrafts: () => [],
    } as never;
    for (const config of [{ journal: false }, { optOut: ["acme-send"] }, { decide: false }]) {
      expect(() => createEffectGate(config as never, seams), JSON.stringify(config)).toThrow(
        /config/u,
      );
    }
    for (const missing of ["decide", "decisionDrafts", "writer"]) {
      expect(
        () => createEffectGate({}, { ...(seams as object), [missing]: undefined } as never),
        missing,
      ).toThrow(new RegExp(missing, "u"));
    }
  });
});

describe("the permit guard checks every occurrence (T40, the OPEN FINDING on T39's line check)", () => {
  // Fixture signature lines in the API report's form. T39's check skipped any line holding a
  // parameter `permit: DispatchPermit`, so the first line here passed it although it returns a permit.
  const lineCheck = (l: string) =>
    l.includes("DispatchPermit") && !/\(.*\bpermit: DispatchPermit[,)]/u.test(l);
  const handsOut = (lines: readonly string[]) =>
    permitUses(lines.join("\n")).some((param) => !param);
  const both = "    retry(permit: DispatchPermit): DispatchPermit;";
  it("fails a line that takes a permit and also returns one, which the line check let through", () => {
    expect(permitUses(both)).toEqual([true, false]);
    expect([handsOut(["interface Retrying {", both, "}"]), lineCheck(both)]).toEqual([true, false]);
  });
  it("fails a return type, a field, a property and a type argument, and passes only received parameters", () => {
    const fails = [
      "    next(): Promise<Result<DispatchPermit, Refusal>>;",
      "    readonly permit: DispatchPermit;",
      "    get permit(): DispatchPermit;",
      "    readonly held: readonly DispatchPermit[];",
      "    run(o: { permit: DispatchPermit }): void;",
      "    exec: (x: number) => DispatchPermit;",
    ];
    for (const l of fails) {
      expect([l, handsOut([l])]).toEqual([l, true]);
    }
    const passes = [
      "    execute(effect: RecoveringEffect, permit: DispatchPermit, options?: CallOptions): Promise<EffectOutcome>;",
      "    run(permit: DispatchPermit, options?: CallOptions): Promise<V>;",
      "    run(exec: (permit: DispatchPermit) => Promise<EffectOutcome>): void;",
      "    run(",
      "        permit: DispatchPermit,",
      "    ): Promise<V>;",
    ];
    expect(handsOut(passes)).toBe(false);
    expect(permitUses(passes.join("\n"))).toEqual([true, true, true, true]);
  });
});

describe("an edit's pre-image is used only by explicit undo, rewind or opt-in compensation (T37 AC4, REQ-RUN-328)", () => {
  it("is written onto the marker and read by no product source", () => {
    const mentions = readdirSync(join(ROOT, "packages"))
      .flatMap((p) => {
        try {
          return files(`packages/${p}/src`);
        } catch {
          return [];
        }
      })
      .filter((f) => read(f).includes("preimage"));
    // The vocabularies declare it; the gate's marker draft writes it from the preparation; nothing else names it.
    expect(mentions.filter((f) => !f.startsWith("packages/contracts/src/")).sort()).toEqual([
      "packages/effects/src/drafts.ts",
      "packages/effects/src/gate.ts",
    ]);
    const gate = read("packages/effects/src/gate.ts");
    const source = ts.createSourceFile("gate.ts", gate, ts.ScriptTarget.Latest, true);
    const drafts: ts.CallExpression[] = [];
    const visit = (node: ts.Node): void => {
      if (
        ts.isCallExpression(node) &&
        /(?:^|\.)markerDraft$/u.test(node.expression.getText(source))
      ) {
        drafts.push(node);
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
    const uses = [...gate.matchAll(/preimage/gu)].map((m) => m.index ?? -1);
    expect(uses.length).toBeGreaterThan(0);
    expect(uses.every((at) => drafts.some((d) => d.getStart(source) <= at && at < d.end))).toBe(
      true,
    );
    expect(read("packages/effects/src/fold.ts")).not.toMatch(/preimage/u);
  });
});
