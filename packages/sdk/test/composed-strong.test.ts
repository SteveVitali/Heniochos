import "./no-network.js";
// T94n.8 AC1 and AC2 (ADR-359; ADR-286), on the composed run over SQLite with the fixture backend. The
// workspace holds a protected test and its expectation, and the test command declares them as
// `oracleFiles` with their digests:
// - AC1: the admission carries the oracle's own `exec` placement after every MCP placement, both
//   profiles deny writes to each entry, each ancestor under the root and the root, each exact, with the
//   root a writable subtree; the attempt's one command runs in the oracle's box; `protection` answers
//   the two placements' own sandbox admissions and the provider's record; and the effective config's
//   `custody` is the run's erasure scope, every capture keyed in it, a given scope kept and not scored. A
//   run without `oracleFiles` admits one `exec` placement, its command minted as ADR-318 has it.
// - AC2: the validator on the subject's handle, and the oracle with no forbid layer, are each refused
//   `oracle_unprotected`, with no command of the validator's and no budget admission.
// `verify`'s `createTestCommand` is wrapped transparently, keeping each effective config, binding,
// view and budget admission; `run-parts`' two AC2 mutants are this file's own (`mutant`).
import { POLICY_SCHEMA, custodyDenials } from "@heniochos/authority";
import { digest, ok, unwrap } from "@heniochos/contracts";
import type { ErasureScopeRef, ProtectedRoot } from "@heniochos/contracts/authority";
import { conversationScope } from "@heniochos/ledger";
import type { SandboxAdmission } from "@heniochos/sandbox";
import { type ComposedRunDeps, referenceCodingDefinition } from "@heniochos/sdk";
import type * as Verify from "@heniochos/verify";
import { describe, expect, it, vi } from "vitest";
import type * as Parts from "../src/defaults/run-parts.js";
import {
  CHECK,
  KEY,
  MODEL,
  PLACEMENT,
  type Scripted,
  authorityOf,
  composed,
  install,
  ofKind,
  runOf,
  runScripted,
} from "./composed-support.js";
import { SCOPE } from "./live-support.js";
import { CLEAN, scanKeys } from "./scan-support.js";
import {
  ENTRIES,
  FILES,
  MINTS,
  ORACLE,
  mintsOf,
  intended,
  receipt,
  strongConfig,
} from "./strong-support.js";
import { FIELDS } from "./support.js";

const m = vi.hoisted(() => ({
  mutant: undefined as "handle" | "layer" | undefined,
  configs: [] as Verify.TestCommandConfig[],
  bindings: [] as Verify.TestCommand["binding"][],
  views: [] as unknown[],
  admits: 0,
  subject: undefined as unknown,
}));
vi.mock("@heniochos/verify", async (original) => {
  const v = await original<typeof Verify>();
  const createTestCommand: typeof v.createTestCommand = (c, d) => {
    const t = v.createTestCommand(c, {
      ...d,
      budget: { ...d.budget, admit: (...a) => ((m.admits += 1), d.budget.admit(...a)) },
      ...(d.protection
        ? { protection: async (o) => ((x) => (m.views.push(x), x))(await d.protection?.(o)) }
        : {}),
    } as Verify.TestCommandDeps);
    m.configs.push(c);
    m.bindings.push(t.binding);
    return t;
  };
  return { ...v, createTestCommand };
});
vi.mock("../dist/defaults/run-parts.js", async (original) => {
  const p = await original<typeof Parts>();
  const oracle = (id: string) => id.endsWith(".oracle");
  // AC2's mutants: the validator's handle is the subject's; the oracle's layer forbids nothing.
  const placementHandle: typeof p.placementHandle = (...a) => {
    const h = p.placementHandle(...a);
    m.subject = oracle(a[0].id) ? m.subject : h;
    return m.mutant === "handle" && oracle(a[0].id) ? (m.subject as typeof h) : h;
  };
  const oracleOf: typeof p.oracleOf = (...a) => {
    const o = p.oracleOf(...a);
    const none = { schema: POLICY_SCHEMA, grants: [], forbid: [] };
    return o && m.mutant === "layer" ? { ...o, layer: { layer: "repository", document: none } } : o;
  };
  return { ...p, placementHandle, oracleOf };
});

const KINDS = referenceCodingDefinition({ model: MODEL }).plan.components.map(
  (c) => c.declaration.kind,
);

/**
 * Run `n` of AC1's form: one `shell` call of `CHECK`, then the gate's test command, its config declaring
 * the protected entries (`oracle`, default true) and `custody` when given. Each `CHECK` command answers a
 * passing receipt and keeps the files of the box it ran in; each sandbox admission is kept.
 */
async function strong(
  label: string,
  n: number,
  o: { readonly oracle?: boolean; readonly custody?: ErasureScopeRef } = {},
) {
  [m.configs, m.bindings, m.views, m.admits] = [[], [], [], 0];
  const k = await composed(label);
  install(k.w, KINDS);
  const root = `${k.w.root}/workspace`;
  const boxes: Map<string, Uint8Array>[] = [];
  const admitted: SandboxAdmission[] = [];
  const declared = strongConfig(root, o.custody ? { custody: o.custody } : {});
  const { oracleFiles: _, ...plain } = declared;
  const config: Verify.TestCommandConfig = o.oracle === false ? plain : declared;
  const watched =
    (d: ComposedRunDeps): ComposedRunDeps["composition"]["sandbox"] =>
    (q) => {
      const s = d.composition.sandbox(q);
      if (!s.ok) {
        return s;
      }
      const core = s.value.sandbox;
      const admit: typeof core.admit = async (...a) =>
        ((x) => (admitted.push(x as SandboxAdmission), x))(await core.admit(...a));
      return ok({ ...s.value, sandbox: { ...core, admit } });
    };
  const r: Scripted = await runScripted(
    k,
    n,
    [[{ tool: "shell", id: "toolu_1", input: { argv: [CHECK] } }]],
    {
      backend: {
        files: FILES,
        scripts: { [CHECK]: (files) => (boxes.push(files), receipt(true)) },
      },
      edit: (q, d) => [
        { ...q, verification: { config, task: FIELDS } },
        { ...d, composition: { ...d.composition, sandbox: watched(d) } },
      ],
    },
  );
  const store = k.c.store();
  const scope = store.ok ? await store.value.ledger.reader.erasureScope(runOf(n)) : undefined;
  const { configs, bindings, views, admits } = m;
  return {
    k,
    r,
    config,
    boxes,
    admitted,
    scope,
    events: r.events ?? [],
    configs,
    bindings,
    views,
    admits,
  };
}
const deniesOf = (a: SandboxAdmission | undefined) => a?.profile.fs?.write?.deny ?? [];

describe("strong verification on the composed run (T94n.8 AC1)", () => {
  it("admits the oracle's placement behind the exact forbids, runs the command in its box, and answers both admissions as the view", async () => {
    const s = await strong("strong-admission", 41);
    expect(s.r.exit?.outcome).toMatchObject({ verification: { status: "passed" } });
    // The admission: the oracle's placement after the run's own, each profile denying every entry, each
    // ancestor under the root and the root, each exact, with the root a writable subtree.
    const placements = [...new Set(s.admitted.map((a) => a.placement))];
    expect(placements).toEqual([PLACEMENT, ORACLE]);
    const root = s.config.oracleFiles?.root as string;
    const exact = [root, ...["tests", "tests/unit", ...ENTRIES].map((p) => `${root}/${p}`)];
    for (const a of s.admitted) {
      expect(deniesOf(a)).toEqual(
        expect.arrayContaining(exact.map((path) => ({ path, match: "exact" }))),
      );
      expect(a.profile.fs?.write?.allow).toContainEqual({ path: root, match: "subtree" });
    }
    const roots = authorityOf(s.k).roots as readonly ProtectedRoot[];
    const oracle = s.admitted.find((a) => a.placement === ORACLE);
    expect(custodyDenials(oracle?.profile as never, roots)).toEqual([]);
    // The command: the shell call's in the subject's box, the attempt's one command in the oracle's.
    expect(s.boxes).toHaveLength(2);
    expect(s.boxes[0]).toBe(s.r.b.files.get(PLACEMENT));
    expect(s.boxes[1]).toBe(s.r.b.files.get(ORACLE));
    // The view: each placement's own admission, and the provider's record, its digest each probe's.
    const view = s.views.at(-1) as Verify.ProtectionView;
    const record = s.r.b.provider.capabilities;
    for (const [v, a] of [
      [view.subject, s.admitted.find((x) => x.placement === PLACEMENT)],
      [view.oracle, oracle],
    ] as const) {
      expect(v).toEqual({
        placement: a?.placement,
        profile: a?.profile,
        probe: a?.probe,
        capabilities: record,
      });
      expect(v.probe.capabilities).toBe(unwrap(digest(record), "test"));
    }
    expect(s.admits).toBe(1);
    // AC6: no fake key in a record, store file, key file or blob.
    expect(scanKeys(s.k.w.home, [KEY])).toMatchObject(CLEAN);
  });

  it("declares the run's erasure scope as the captures' custody, and keeps a given scope, not scored", async () => {
    const s = await strong("strong-custody", 42);
    // The effective config's custody is the run's own erasure scope, and its binding's digest covers it.
    expect(s.configs.map((c) => c.custody)).toEqual(s.configs.map(() => s.scope));
    expect(s.bindings.map((b) => b.configDigest)).toEqual(
      s.configs.map(() => unwrap(digest({ ...s.config, custody: s.scope }), "test")),
    );
    const settled = ofKind(s.events, "effects.effect.settled").at(-1)?.payload as {
      outcome: { result: { content: object; label: object } };
    };
    for (const ref of [settled.outcome.result.content, settled.outcome.result.label]) {
      expect(ref).toMatchObject({ origin: s.scope?.scope, erasureScope: s.scope?.erasureScope });
    }
    // A given scope, another conversation's, is kept, and the attempt is not scored.
    const other = conversationScope(SCOPE, "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4c98");
    const given = await strong("strong-custody-given", 43, { custody: other });
    expect(given.configs.map((c) => c.custody)).toEqual(given.configs.map(() => other));
    expect(given.bindings.map((b) => b.configDigest)).toEqual(
      given.configs.map(() => unwrap(digest(given.config), "test")),
    );
    expect(ofKind(given.events, "verify.requirement.verdict").map((e) => e.payload)).toMatchObject([
      { status: "unproven", code: "scope_mismatch", detail: "not-scorable" },
    ]);
  });

  it("admits one exec placement without oracleFiles, its command on the subject's and minted", async () => {
    const s = await strong("strong-none", 44, { oracle: false });
    expect([...new Set(s.admitted.map((a) => a.placement))]).toEqual([PLACEMENT]);
    expect(s.boxes).toEqual([s.r.b.files.get(PLACEMENT), s.r.b.files.get(PLACEMENT)]);
    expect(s.views).toEqual([]);
    expect(s.configs.map((c) => c.custody)).toEqual(s.configs.map(() => undefined));
    expect(mintsOf(s.events, intended(s.events, "verify.test-command"))).toEqual(MINTS);
  });
});

describe("oracle_unprotected (T94n.8 AC2)", () => {
  for (const [mutant, n] of [
    ["handle", 45],
    ["layer", 46],
  ] as const) {
    it(`refuses the ${mutant} mutant oracle_unprotected, with no command and no budget admission`, async () => {
      m.mutant = mutant;
      try {
        const s = await strong(`strong-mutant-${mutant}`, n);
        expect(s.boxes).toEqual([s.r.b.files.get(PLACEMENT)]);
        expect(s.admits).toBe(0);
        expect(intended(s.events, "verify.test-command")).toBeUndefined();
        expect(ofKind(s.events, "verify.requirement.verdict").map((e) => e.payload)).toMatchObject([
          { status: "unproven", code: "oracle_unprotected", detail: "not-run" },
        ]);
        // No session opens in the oracle's box: the check refuses before its listing.
        expect(
          ofKind(s.events, "sandbox.session.created").map(
            (e) => (e.payload as { placement: string }).placement,
          ),
        ).toEqual([PLACEMENT]);
      } finally {
        m.mutant = undefined;
      }
    });
  }
});
