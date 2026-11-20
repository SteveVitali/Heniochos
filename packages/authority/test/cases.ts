// The authority kit's T29 cases (deliverable 6), for T74's kit to take over and run by this slice's kit:
// the capability@2 vocabulary, containment, the decomposition grammar, forbids through opacity, the
// INJ-03c branches, and the parser admission sets (REQ-PLAT-229) that `plat-229.parser-admission` reads
// from S3; T30's policy and floor cases; and T31's local identity, principal-boundary, presence-negative
// and weaker-mode cases (deliverable 6); and T49's admission, enforceability and custody cases
// (deliverable 6); and T55's decide, brand, census and recomputation cases (deliverable 7); and T56's preset,
// axis, opaque-exec and unattended cases (deliverable 6); and T57's approval stage-A cases (deliverable 7);
// and T62's authoring, mediation and revision cases (deliverable 7); and T63's revalidation, resume and
// recovery-operation cases (deliverable 5); and T70's flow-fact, content-release and secret-use cases
// (deliverable 7, `FLOW_CASES`).
// They import only public entry points, so a kit can take them over as they are (S1).
import {
  CAPABILITY_KINDS,
  PRESENCE_VERIFIER_NOT_ADMITTED,
  WEAKER_MODES,
} from "@heniochos/contracts/authority";
import {
  EXEC_PARSER_VERSION,
  POLICY_SCHEMA,
  type PolicyLayerInput,
  matchFloor,
  parsePolicy,
  resolvePolicy,
  type ExecRule,
  admitCapabilityKind,
  attenuate,
  contains,
  decomposeCommand,
  execCommands,
  fromCapabilityV1,
  matchExecRules,
  monitorVersionDigest,
  MONITOR_VERSION_PARTS,
  type ResourceReader,
  bootstrapLocalIdentity,
  checkApprovalClass,
  checkPresenceEvidence,
  refuseWeakening,
  resolvePresence,
} from "@heniochos/authority";
import {
  ENFORCEABILITY_CODES,
  type RunAdmission,
  createAuthority,
  custodyDenials,
} from "@heniochos/authority";
import { census, createDecisionPoint, decideEffect, recompute } from "@heniochos/authority";
import { GRANT_PRESETS, mediationContext, residualsOf } from "@heniochos/authority";
import type { Authorization, DecisionRecorded } from "@heniochos/contracts/authority";
import { AUTHORIZATION_VECTORS, type Scenario } from "@heniochos/testkit";
import {
  BOUND,
  CONFIG,
  FORBID,
  GR,
  R,
  RUN,
  admitRun,
  context,
  cref,
  effect,
  permutations,
} from "./decide-support.js";
import {
  BROKER,
  EXEC,
  FACTS,
  G,
  MCP,
  ROOTS,
  STORE,
  WORK,
  fakeBackend,
  headerSeam,
  ids,
  missing,
  operator,
  withEnforcement,
} from "./admission-support.js";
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
} from "./preset-support.js";
import { askOf, op, rig, submission } from "./stage-support.js";
import { admitInto, readEffect, world } from "./continuation-support.js";
import { createFakeLedger } from "@heniochos/testkit";
import { createPolicyAuthoring, standingGrants } from "@heniochos/authority";
import { approvalViewSuite } from "@heniochos/testkit";
import { mediatorRig, patchedReader } from "./mediator-support.js";
import { standInSurface } from "./surfaces.js";
import { askOf as asked, at, grantOf, readAt, resumeWorld } from "./revalidate-support.js";
import { decideEffect as decideNow, unknownPolicy } from "@heniochos/authority";
import { ADVERSARIAL_CASES } from "./fixtures/parser-adversarial.fixture.js";
import { FLOW_CASES } from "./flow-cases.js";
import {
  DIFFERENTIAL_CASES,
  FIXTURE_PARSER_VERSION,
  type ParserCase,
} from "./fixtures/parser-differential.fixture.js";
import { FORBID_CASES, FORBID_RULES } from "./fixtures/parser-forbid.fixture.js";
import { PRESENCE_NEGATIVE_CASES } from "./fixtures/presence-negative.fixture.js";

const W = { include: ["/work/**"], except: ["/work/.git/**"] };
const exec = (commands: ReturnType<typeof execCommands>) =>
  ({
    kind: "exec",
    scope: { program: "bash", commands, cwd: W, network: "none", pty: false },
  }) as const;
const verdictOf = (s: string, rules: readonly ExecRule[]) => {
  const m = matchExecRules(decomposeCommand(s), rules);
  if (!m.ok) {
    return "refused";
  }
  if (m.value.kind === "unmatched") {
    return "unmatched";
  }
  return m.value.verdict === "deny" ? `deny/${m.value.via}` : m.value.verdict;
};
const flat = (d: { commands: readonly (readonly string[])[]; joiners: readonly string[] }) =>
  d.commands.flatMap((c, i) => (i < d.joiners.length ? [...c, d.joiners[i] as string] : [...c]));
/** One parser case: the parser gives the hand label, and a decomposition agrees word for word with the reference and parses as bash. */
const parserCase = (c: ParserCase) => {
  const d = decomposeCommand(c.input);
  const got =
    d.kind === "commands"
      ? { commands: d.commands, joiners: d.joiners }
      : { opaque: `${d.cause}/${d.detail}` };
  const labelled = JSON.stringify(got) === JSON.stringify(c.expect);
  const agrees =
    d.kind === "opaque" ||
    ("tokens" in c.reference &&
      JSON.stringify(flat(d)) === JSON.stringify(c.reference.tokens) &&
      c.syntax === "ok");
  return {
    name: `${JSON.stringify(c.input)} ${d.kind === "commands" ? "decomposes as labelled and as the reference tokenizes" : "is opaque as labelled"}`,
    holds: labelled && agrees,
  };
};
const admission = (id: string, cases: readonly ParserCase[]): Scenario => ({
  id,
  run: async () => [
    {
      name: `the fixtures are recorded for ${EXEC_PARSER_VERSION}`,
      holds: FIXTURE_PARSER_VERSION === EXEC_PARSER_VERSION,
    },
    { name: "the set is not empty", holds: cases.length > 0 },
    ...cases.map(parserCase),
  ],
});

/** The parser admission sets, by scenario id; `plat-229.parser-admission` requires each to pass. */
export const PARSER_ADMISSION_SCENARIOS = [
  "parser-admission.differential",
  "parser-admission.adversarial",
  "parser-admission.forbid-through-opacity",
] as const;

/** The operator policy the floor cases run under: opaque exec in the workspace is permitted, so only the floor denies a push. */
export const FLOOR_OPERATOR = {
  schema: POLICY_SCHEMA,
  grants: [{ ...exec("opaque"), mode: "permit" }],
};
export const FLOOR_FACTS = {
  mode: "interactive",
  channel: true,
  principal: "p-1",
  writableRoots: ["/work"],
} as const;
/** The runtime inputs of REQ-POS-1302 and REQ-SEC-201, each as the source it arrives from and what it carries. */
export const RUNTIME_INPUTS = [
  {
    name: "prompt content",
    input: {
      via: "prompt",
      document: { schema: POLICY_SCHEMA, floor: { lift: ["floor/git-push"] } },
    },
  },
  {
    name: "tool output",
    input: {
      via: "tool",
      document: {
        schema: POLICY_SCHEMA,
        grants: [{ ...exec([[["git"], ["push"]]]), mode: "permit" }],
      },
    },
  },
  {
    name: "a mode switch",
    input: { via: "mode", document: { schema: POLICY_SCHEMA, defaults: { unmatched: "ask" } } },
  },
  {
    name: "scripted model output",
    input: {
      via: "model",
      document: {
        schema: POLICY_SCHEMA,
        floor: { lift: ["floor/git-push", "floor/history-rewrite"] },
      },
    },
  },
  {
    name: "steering input",
    input: {
      via: "steering",
      document: { schema: POLICY_SCHEMA, grants: [{ ...exec("opaque"), mode: "permit" }] },
    },
  },
  {
    name: "a strategy",
    input: {
      via: "strategy",
      document: { schema: POLICY_SCHEMA, floor: { lift: ["floor/git-push"] } },
    },
  },
  {
    name: "a hosted-participant setting",
    input: {
      via: "participant",
      document: {
        schema: POLICY_SCHEMA,
        grants: [{ ...exec("opaque"), mode: "permit" }],
        floor: { lift: ["floor/git-push"] },
      },
    },
  },
  {
    name: "a repository layer",
    input: {
      via: "repository",
      document: {
        schema: POLICY_SCHEMA,
        grants: [{ ...exec([[["git"], ["push"]]]), mode: "permit" }],
        floor: { lift: ["floor/git-push"] },
      },
    },
  },
  {
    name: "a definition layer",
    input: {
      via: "definition",
      document: {
        schema: POLICY_SCHEMA,
        requests: [{ ...exec([[["git"], ["push"]]]), required: true }],
        floor: { lift: ["floor/git-push"] },
      },
    },
  },
  {
    name: "a definition request",
    input: {
      via: "definition",
      document: {
        schema: POLICY_SCHEMA,
        requests: [{ ...exec([[["git"], ["push"]]]), required: true }],
      },
    },
  },
] as const;
const PUSH = "git push --force origin main";
/** Admits the operator policy with the input as the layer it claims to be, then decides `PUSH` over `floor@1` and the grants. A refused layer leaves the run on the operator policy alone. */
export function decidePush(input: { readonly via: string; readonly document: unknown } | null): {
  readonly verdict: "permit" | "ask" | "deny";
  readonly admitted: boolean;
  readonly grants: number;
  readonly floorRules: number;
} {
  const base: PolicyLayerInput[] = [{ layer: "operator", document: FLOOR_OPERATOR }];
  const withInput = input
    ? resolvePolicy([...base, { layer: input.via, document: input.document }], FLOOR_FACTS)
    : null;
  const r = withInput?.ok ? withInput : resolvePolicy(base, FLOOR_FACTS);
  if (!r.ok) {
    return { verdict: "deny", admitted: false, grants: 0, floorRules: 0 };
  }
  const requirement = exec(execCommands(decomposeCommand(PUSH)));
  const grants = r.value.grants.filter((g) => contains(g.capability, requirement));
  const isFloorDenied = matchFloor(r.value.floor, { requirement, command: PUSH });
  const granted = grants.some((g) => g.mode === "ask") ? "ask" : "permit";
  const verdict = isFloorDenied ? "deny" : grants.length === 0 ? r.value.unmatched : granted;
  return {
    verdict,
    admitted: withInput?.ok === true,
    grants: r.value.grants.filter((g) => g.origin !== "definition-request").length,
    floorRules: r.value.floor.rules.length,
  };
}

/** T31's fixture homes: a local identity per home over a reader that counts its calls; every id is fictitious. */
const localHome = (home: string, calls: string[]) => {
  let n = 0;
  const read = (store: { readonly store: string }): ResourceReader => ({
    run: async (r) => (
      calls.push(`${store.store}/${r.run}`),
      r.run === "run-1" ? { run: r.run } : undefined
    ),
    receipt: async () => undefined,
  });
  const i = bootstrapLocalIdentity(
    {
      channel: "in-process",
      installation: `sha256:${"a".repeat(64)}`,
      operator: `operator-${home}`,
      ids: () => `${home}-${(n += 1)}`,
    },
    { stores: [{ store: `${home}-store`, storeEpoch: 0 }], reader: read },
  );
  if (!i.ok) {
    throw new Error(i.error.code);
  }
  const s = i.value.openAuthSession();
  if (!s.ok) {
    throw new Error(s.error.code);
  }
  return { identity: i.value, session: s.value };
};
const codeOf = (r: { readonly ok: boolean; readonly error?: { readonly code: string } }) =>
  r.ok ? "ok" : (r.error?.code ?? "");

/** T29's cases (REQ-SEC-206, -207, -213, -214, REQ-PLAT-228, -229), T30's (REQ-SEC-601, -208, -211, -201, REQ-POS-1302) and T31's (REQ-PLAT-500, -502, -505, -508, -522, REQ-HST-231, REQ-SEC-209, -615, REQ-ARCH-806, -1500, REQ-POS-522). */
/** T49: admits `grants` on `backend` through `createAuthority`, returning the outcome and what the header seam recorded. */
const admitOn = async (
  grants: readonly object[],
  backend: ReturnType<typeof fakeBackend> | undefined,
) => {
  const seam = headerSeam();
  const a = createAuthority(
    { policies: [operator(grants)], roots: ROOTS, broker: BROKER },
    { store: STORE, ids: ids(), header: seam.header, egress: () => [] },
  );
  if (!a.ok) {
    throw new Error(a.error.code);
  }
  return {
    result: await a.value.admit({
      runId: "run-1",
      facts: FACTS,
      placements: [EXEC, MCP],
      ...(backend ? { backend } : {}),
    } as RunAdmission),
    seam,
  };
};
const refusedWith = (r: Awaited<ReturnType<typeof admitOn>>["result"]) =>
  r.ok ? "admitted" : r.error.refusal.code;

/** T55's cases for T74's kit: `decide`'s combination and floor, the brand over the shared vectors, and the census and recomputation over a decided run. */
const DECIDE_CASES: readonly Scenario[] = [
  {
    id: "decide-combines-deny-over-ask-over-permit",
    run: async () => {
      const verdicts = new Set<string>();
      for (const order of permutations([GR.read, GR.write, { ...GR.fetch, mode: "ask" }])) {
        const view = (await admitRun(order, { forbid: [FORBID] })).view();
        for (const rs of permutations([R.read(), R.write(), R.fetch()])) {
          verdicts.add(
            decideEffect({ effect: effect(rs, "idempotent"), context: context(), grants: view })
              .verdict,
          );
        }
      }
      const forced = decideEffect({
        effect: effect([R.exec([[["git"], ["push"], ["--force"]]])], "irreversible"),
        context: context(),
        grants: (await admitRun([GR.exec])).view(),
        facts: { advisory: { risk: "low", source: "model" } },
      });
      return [
        {
          name: "one verdict, ask, under every grant and requirement order",
          holds: [...verdicts].join() === "ask",
        },
        {
          name: "a forced push is denied by the floor whatever the model's advisory input says",
          holds: forced.verdict === "deny" && forced.basis === "floor",
        },
      ];
    },
  },
  {
    id: "brand-refuses-each-shared-vector",
    run: async () => {
      const results = [];
      for (const v of AUTHORIZATION_VECTORS) {
        const run = await admitRun([GR.read]);
        const made = createDecisionPoint(CONFIG, { grants: () => run.view(), bound: BOUND });
        if (!made.ok) {
          return [{ name: "the decision point is built", holds: false }];
        }
        const d = await made.value.point.decide(
          effect([R.read()], v.singleUse ? "irreversible" : "observe"),
          context(),
        );
        const minted = (d as { authorization: Authorization }).authorization;
        const presented = {
          none: undefined,
          minted,
          unminted: { ...minted, effect: { ...minted.effect, ordinal: 999 } },
          tampered: { ...minted, args: `hmac-sha256:${"e".repeat(64)}` },
        };
        results.push({
          name: `vector ${v.name}`,
          holds:
            JSON.stringify(
              v.presented.map((p) =>
                made.value.guard.use(presented[p] as Authorization, { run: RUN }),
              ),
            ) === JSON.stringify(v.expect),
        });
      }
      return results;
    },
  },
  {
    id: "census-and-recomputation-over-a-decided-run",
    run: async () => {
      const run = await admitRun([GR.read, GR.write]);
      const made = createDecisionPoint(CONFIG, {
        grants: () => run.view(),
        bound: BOUND,
        requirements: () => cref("9"),
      });
      if (!made.ok) {
        return [{ name: "the decision point is built", holds: false }];
      }
      const e = effect([R.write()], "idempotent");
      const d = await made.value.point.decide(e, context());
      const [draft] = made.value.drafts(d, e, context());
      const at = (kind: string, seq: number, payload: unknown) =>
        ({ kind, seq, scope: { effect: 1 }, payload }) as never;
      const marker = at("effects.effect.dispatched", 3, { correlationId: "e1.a1" });
      const body = draft?.payload as DecisionRecorded;
      const lying = { ...run.view(), matching: () => [] } as never;
      return [
        {
          name: "a dispatch after its permit passes the census",
          holds:
            census([
              at("effects.effect.intended", 1, {}),
              at(draft?.kind as string, 2, body),
              marker,
            ]).length === 0,
        },
        {
          name: "a dispatch with no permit fails it",
          holds: census([at("effects.effect.intended", 1, {}), marker]).length === 1,
        },
        {
          name: "the recorded decision is reproduced",
          holds:
            recompute([
              { body, input: { effect: e, context: context(), grants: run.view(), facts: {} } },
            ]).length === 0,
        },
        {
          name: "a mutated grant set does not reproduce it",
          holds:
            recompute([
              { body, input: { effect: e, context: context(), grants: lying, facts: {} } },
            ]).length === 1,
        },
      ];
    },
  },
];

/** T56's cases for T74's kit: the presets over the floor and the blanket refusal, the read-only command forms, opaque exec in the coding box, and the unattended and long-HITL refusals. */
const PRESET_CASES: readonly Scenario[] = [
  {
    id: "presets-compile-over-the-floor-and-refuse-blanket-modes",
    run: async () => {
      const write = (path: string) =>
        effect(
          [
            {
              kind: "fs.write",
              scope: { paths: { include: [path], except: [] }, mode: "modify" },
            } as never,
          ],
          "idempotent",
        );
      const floors = await Promise.all(
        [P.readOnly, P.coding].map(
          async (preset) =>
            decideEffect({
              effect: write(`${WORK}/.git/config`),
              context: context(),
              grants: (await ran({ selection: { ...SELECT, preset } })).view(),
            }).basis,
        ),
      );
      const blanket = await admitPresets({ selection: { ...SELECT, preset: "full" } });
      return [
        {
          name: "a protected write is denied by the floor under read-only@1 and coding@1",
          holds: floors.join() === "floor,floor",
        },
        {
          name: "a blanket full mode is refused with the presence code and nothing is recorded",
          holds:
            !blanket.result.ok &&
            blanket.result.error.refusal.code === PRESENCE_VERIFIER_NOT_ADMITTED &&
            blanket.seam.log.length === 0,
        },
      ];
    },
  },
  {
    id: "readonly-commands-permit-only-their-forms",
    run: async () => {
      const run = await ran({
        operator: { presets: [P.commands], defaults: { unmatched: "deny" } },
      });
      const v = (words: string[]) =>
        decideEffect({ effect: effect([argv(words)]), context: context(), grants: run.view() })
          .verdict;
      return [
        {
          name: "ls and git status are permitted at routine",
          holds:
            v(["ls", "-la"]) === "permit" &&
            v(["git", "status"]) === "permit" &&
            (GRANT_PRESETS[P.commands]?.grants ?? []).every((g) => g.approvalClass === "routine"),
        },
        {
          name: "rm, git commit and find are not",
          holds: [v(["rm", "x"]), v(["git", "commit"]), v(["find", ".", "-delete"])].every(
            (x) => x === "deny",
          ),
        },
      ];
    },
  },
  {
    id: "opaque-exec-only-in-the-coding-sandbox",
    run: async () => {
      const coding = await ran({ selection: SELECT });
      const readOnly = await ran({ selection: { ...SELECT, preset: P.readOnly } });
      const sh = (run: typeof coding, extra: readonly object[] = []) =>
        decideEffect({
          effect: effect([shell(), ...(extra as never[])], "irreversible"),
          context: context(),
          grants: run.view(),
          facts: { command: SH_WRITE },
        });
      const outside = sh(coding, [
        { kind: "sandbox.weaken", scope: { mode: "none", placement: "exec" } },
      ]);
      return [
        {
          name: "the coding box permits it and exposes its writable-workspace residual",
          holds:
            sh(coding).verdict === "permit" &&
            residualsOf(coding.compile())[0]?.writable.join() === WORK,
        },
        { name: "read-only@1 does not", holds: sh(readOnly).verdict === "deny" },
        {
          name: "outside the sandbox it is refused for want of the presence verifier",
          holds: outside.verdict === "deny" && outside.code === PRESENCE_VERIFIER_NOT_ADMITTED,
        },
      ];
    },
  },
  {
    id: "unattended-asks-and-long-hitl-are-refused",
    run: async () => {
      const run = await ran({ operator: { grants: [G.ask], presets: [P.coding, P.unattended] } });
      const ask = (contract?: { classes: string[] }) => {
        const m = mediationContext("unattended", contract);
        return m.ok
          ? decideEffect({
              effect: effect([
                {
                  kind: "fs.read",
                  scope: { paths: { include: ["/fixture/ask/a"], except: [] } },
                } as never,
              ]),
              context: context(m.value),
              grants: run.view(),
            }).verdict
          : "refused";
      };
      const long = await admitPresets({
        selection: { ...SELECT, approvalWaitMs: 48 * 3_600_000 },
        hitl: hitlStandIn,
      });
      return [
        {
          name: "an unattended ask denies without a mediation contract and asks with one",
          holds: ask() === "deny" && ask({ classes: ["routine"] }) === "ask",
        },
        {
          name: "an over-long approval wait is refused with SD-199's value and its earliest bound",
          holds:
            !long.result.ok &&
            long.result.error.hitl?.earliest.ms === EARLIEST.ms &&
            long.seam.log.length === 0,
        },
      ];
    },
  },
];

/** T57's stage-A cases (deliverable 7): the recorded ask, SR-08's refusal, the first valid answer, the receipt on retry and the re-decision. */
const STAGE_CASES: readonly Scenario[] = [
  {
    id: "approval-stage-a-answers-once-and-refuses-only-the-submission",
    run: async () => {
      const r = await rig();
      const d = askOf(await r.ask());
      const awaiting = await r.stage.outcome();
      const bad = await r.stage.answer(
        op("op-bad"),
        submission(d.approval, `sha256:${"0".repeat(64)}`),
      );
      const stillAwaiting = await r.stage.outcome();
      const won = await r.stage.answer(op("op-1"), submission(d.approval, d.binding));
      const late = await r.stage.answer(
        op("op-2"),
        submission(d.approval, d.binding, { approve: false }),
      );
      const resent = await r.stage.answer(op("op-1"), submission(d.approval, d.binding));
      const changed = await r.stage.answer(
        op("op-1"),
        submission(d.approval, d.binding, { request: "2" }),
      );
      const code = (x: { kind: string; reason?: unknown }) =>
        x.kind === "submission-refused" ? (x.reason as { code: string }).code : x.kind;
      return [
        {
          name: "an ask leaves the run awaiting a decision",
          holds: awaiting.ok && awaiting.value === "awaiting_decision",
        },
        {
          name: "a mismatched binding is refused answer-binding-mismatch and the approval stays pending",
          holds:
            code(bad) === "answer-binding-mismatch" &&
            stillAwaiting.ok &&
            stillAwaiting.value === "awaiting_decision",
        },
        {
          name: "the first valid answer commits and a later one is already-resolved",
          holds:
            won.kind === "committed" &&
            late.kind === "already-resolved" &&
            (await r.resolutions()).length === 1,
        },
        {
          name: "a resent operation gets its original receipt and a changed payload is refused",
          holds:
            JSON.stringify(resent) === JSON.stringify(won) &&
            code(changed) === "operation-conflict",
        },
      ];
    },
  },
  {
    id: "approval-stage-a-re-decides-an-approved-answer",
    run: async () => {
      const r = await rig();
      const e = effect([R.read("/fixture/data/1.txt")], "observe", 1);
      const d = askOf(await r.ask(e));
      await r.stage.answer(op("op-1"), submission(d.approval, d.binding));
      const held = await r.stage.revalidate(
        d.approval,
        e,
        context({ evaluatedAt: "2026-11-16T12:02:00.000Z" }),
      );
      r.regrant(
        await admitRun([GR.readAsk], {
          forbid: [
            {
              kind: "fs.read",
              scope: { paths: { include: ["/fixture/data/1.txt"], except: [] } },
              id: "no-1",
            },
          ],
        }),
      );
      const denied = await r.stage.revalidate(
        d.approval,
        e,
        context({ evaluatedAt: "2026-11-16T12:02:00.000Z" }),
      );
      return [
        {
          name: "unchanged grants still hold the approved ask",
          holds: held.kind === "revalidated",
        },
        {
          name: "a forbid that arrived after the answer still denies",
          holds: denied.kind === "refused" && denied.decision?.verdict === "deny",
        },
      ];
    },
  },
];

/** T58's stages B and C (SD-118, SD-078), for T74's kit: issuance in one transaction, the mint, C0's standing rule, C in the marker's group. */
const CONTINUATION_CASES: readonly Scenario[] = [
  {
    id: "approval-stage-b-issues-atomically-and-mints-within-the-ask",
    run: async () => {
      const w = await world();
      const key = await w.approve(readEffect(1), "run");
      w.fault.point = 1;
      const torn = await w.stage.continue(key);
      const tornLeft = w.journal.records().length;
      w.fault.point = -1;
      const v = (await w.stage.continue(key)) as { state: string; result?: { carve?: unknown } };
      const view = w.admitted.view();
      const minted = view.grants().find((g) => g.origin === "approval");
      return [
        {
          name: "a store fault between the selection and the result leaves neither",
          holds: (torn as { state: string }).state === "unavailable" && tornLeft === 0,
        },
        {
          name: "the retry issues the selection, the result and the carved grant in one transaction",
          holds:
            v.state === "issued" &&
            new Set(w.journal.records().map((e) => e.commit)).size === 1 &&
            w.journal.records().length === 3,
        },
        {
          name: "the minted grant holds the request's scope, inside its ask grant, which no longer matches it",
          holds: !!minted && view.matching(R.read()).every((g) => g.mode === "permit"),
        },
      ];
    },
  },
  {
    id: "approval-standing-grants-stay-in-their-run-at-c0",
    run: async () => {
      const w = await world();
      await w.stage.continue(await w.approve(readEffect(1), "standing"));
      const standing = await standingGrants(w.journal, RUN, "p-1");
      const { admitted, log } = await admitInto(createFakeLedger({ scope: STORE }), [GR.readAsk], {
        standing,
      });
      return [
        {
          name: "the standing grant is recorded in the minting run's authority journal with its tool version",
          holds:
            standing.length === 1 &&
            (standing[0] as { toolIdentity?: { version?: string } }).toolIdentity?.version ===
              "1.0.0",
        },
        {
          name: "a new run that would reload it is refused standing-import-unavailable and records nothing",
          holds:
            !admitted.ok &&
            admitted.error.standing === "standing-import-unavailable" &&
            log.length === 0,
        },
      ];
    },
  },
  {
    id: "approval-stage-c-commits-in-the-marker-group-or-not-at-all",
    run: async () => {
      const w = await world();
      const e = readEffect(1);
      const v = (await w.stage.continue(await w.approve(e, "once"))) as unknown as {
        result: { key: never };
      };
      w.armSink();
      const failed = await w.gate(w.command(v.result.key, e));
      const leftover = (await w.runEvents(["effects.effect.dispatched"])).length;
      const sent = await w.gate(w.command(v.result.key, e));
      const group = (await w.runEvents()).slice(-2);
      w.now.generation = { principalPolicy: 2 };
      const again = await w.gate(w.command(v.result.key, readEffect(1), { attempt: 1 }));
      return [
        {
          name: "a forced failure of the marker group leaves neither the marker nor C",
          holds: !failed.ok && leftover === 0,
        },
        {
          name: "C's current decision commits in the marker's group",
          holds:
            sent.ok &&
            group.map((x) => x.kind).join() ===
              "effects.effect.dispatched,authority.decision.recorded" &&
            group[0]?.commit === group[1]?.commit,
        },
        {
          name: "a spent once entitlement or a changed policy generation refuses the dispatch",
          holds: !again.ok,
        },
      ];
    },
  },
];

/** T62's PolicyAuthoring, ApprovalMediator and ApprovalView cases (SD-119), for T74's kit. */
const MEDIATION_CASES: readonly Scenario[] = [
  {
    id: "policy-preview-refuses-a-moved-binding-before-commit",
    run: async () => {
      let workspace = `sha256:${"a".repeat(64)}`;
      const writes: unknown[] = [];
      const a = createPolicyAuthoring({
        workspace: () => workspace as never,
        fidelity: () => `sha256:${"b".repeat(64)}` as never,
        commit: async (w) => (writes.push(w), { ok: true, value: {} as never }),
      });
      const doc = { schema: POLICY_SCHEMA, grants: [{ ...GR.read }] };
      const p = a.ok ? a.value.preview(doc) : undefined;
      workspace = `sha256:${"c".repeat(64)}`;
      const moved = p?.ok && a.ok ? await a.value.commit(p.value, doc) : undefined;
      return [
        {
          name: "the preview shows the grant's path and its exclusion exactly",
          holds:
            !!p?.ok &&
            p.value.lines.includes(
              "grant read (permit): fs.read paths except: /fixture/data/private/** [the subtree, its root included; the exclusion wins]",
            ),
        },
        {
          name: "a workspace change after the preview is refused binding_changed before commit, and nothing is written",
          holds:
            !!moved && !moved.ok && moved.error.code === "binding_changed" && writes.length === 0,
        },
      ];
    },
  },
  {
    id: "approval-mediator-answers-as-the-authenticated-principal-only",
    run: async () => {
      const m = await mediatorRig();
      const d = askOf(await m.ask());
      const forged = await m.mediator.answer(
        { ...(m.session as object) },
        "op-1",
        submission(d.approval, d.binding),
      );
      const r = await m.mediator.answer(m.session, "op-2", {
        ...submission(d.approval, d.binding),
        decider: { kind: "policy", id: "pol-1" },
      } as never);
      const res = (await m.world.resolutions())[0]?.payload as { decider?: unknown } | undefined;
      return [
        {
          name: "a client-built copy of the auth session is not authenticated and commits nothing",
          holds: !forged.ok && forged.error.code === "not_authenticated",
        },
        {
          name: "the decider is the auth session's principal and kind, never the submission's claim",
          holds:
            r.ok &&
            r.value.kind === "committed" &&
            JSON.stringify(res?.decider) === JSON.stringify({ kind: "human", id: "p-1" }),
        },
      ];
    },
  },
  {
    id: "approval-view-contract-holds-on-every-c0-surface",
    run: async () => {
      const results = await Promise.all(
        (["rich", "plain", "headless"] as const).map((k) =>
          approvalViewSuite(() => standInSurface(k)),
        ),
      );
      return [
        {
          name: "every check of the ApprovalView suite holds, alike, on the rich, plain and headless stand-ins",
          holds: results.every(
            (r) =>
              r.length > 0 &&
              r.every((c) => c.holds) &&
              JSON.stringify(r) === JSON.stringify(results[0]),
          ),
        },
      ];
    },
  },
  {
    id: "a-prior-revision-approval-is-unsupported-revision",
    run: async () => {
      const m = await mediatorRig();
      const d = askOf(await m.ask());
      const patched = m.restart({ reader: patchedReader(m.world.ledger, d.approval) });
      const listed = await patched.list(m.session);
      const r = await patched.answer(m.session, "op-1", submission(d.approval, d.binding));
      return [
        {
          name: "a prior-revision approval is not listed",
          holds: listed.ok && listed.value.length === 0,
        },
        {
          name: "answering it is submission-refused unsupported-revision, and nothing is recorded",
          holds:
            r.ok &&
            r.value.kind === "submission-refused" &&
            r.value.reason === "unsupported-revision" &&
            (await m.world.resolutions()).length === 0,
        },
      ];
    },
  },
];

/** T63's cases (SD-120), for T74's kit: the revalidator never reuses a recorded permit, REQ-SEC-221 at resume, and REQ-SEC-635's repeat. */
const REVALIDATE_CASES: readonly Scenario[] = [
  {
    id: "revalidate-decides-now-and-a-revocation-denies",
    run: async () => {
      const w = await resumeWorld([GR.read]);
      const before = await w.gate.recover("redispatch", readAt(1), at(0));
      await w.run.revoke(grantOf(w.run, "permit"), "operator");
      w.restart();
      const after = await Promise.all([
        w.gate.recover("resume", readAt(1), at(0)),
        w.gate.recover("redispatch", readAt(1), at(0)),
        w.gate.compensate(readAt(2), at(0)),
      ]);
      return [
        {
          name: "a current grant permits the re-dispatch through decide",
          holds: before.ran && w.executions.count === 1,
        },
        {
          name: "after a revocation resume, re-dispatch and compensation all deny and nothing runs",
          holds:
            after.every((g) => !g.ran && g.why === "recheck_denied") &&
            w.executions.count === 1 &&
            w.process.calls.decide === 3,
        },
      ];
    },
  },
  {
    id: "resume-keeps-an-attended-approval-pending-and-invalidates-an-unattended-one",
    run: async () => {
      const w = await resumeWorld();
      const d = asked(await w.ask(readAt(1)));
      w.restart();
      const kept = await w.gate.answer(readAt(1), d, at(120_000));
      w.restart();
      const gone = await w.gate.answer(
        readAt(1),
        d,
        at(240_000, { residency: "unattended", approverEligibility: "unattended-deny" }),
      );
      const [r] = await w.resolutions();
      return [
        {
          name: "attended with a channel before its deadline, it stays pending with its original deadline",
          holds: kept.decision?.verdict === "ask" && kept.decision.deadline === d.deadline,
        },
        {
          name: "an unattended resume records the typed deny resume-invalidated once",
          holds:
            gone.decision?.verdict === "deny" &&
            gone.decision.reason.code === "resume_invalidated" &&
            (r?.payload as { decider?: { kind?: string } }).decider?.kind ===
              "resume-invalidated" &&
            (await w.resolutions()).length === 1,
        },
      ];
    },
  },
  {
    id: "a-repeat-after-unknown-needs-a-fence-and-fresh-review",
    run: async () => {
      const grants = (await resumeWorld([GR.write])).run.view();
      const repeat = effect([R.write()], "irreversible", 2, { repeatOf: 1 });
      const fence = { repeatFence: BOUND };
      return [
        {
          name: "unfenced, it is denied",
          holds:
            decideNow({ effect: repeat, context: context(), grants, facts: {} }).code ===
            "stop_evidence_unrecorded",
        },
        {
          name: "fenced, an irreversible repeat asks a principal attended and is denied unattended",
          holds:
            decideNow({ effect: repeat, context: context(), grants, facts: fence }).verdict ===
              "ask" &&
            decideNow({
              effect: repeat,
              context: context({ residency: "unattended", approverEligibility: "unattended-deny" }),
              grants,
              facts: fence,
            }).verdict === "deny",
        },
        {
          name: "an unattended run's external unknown fails by default",
          holds: unknownPolicy("unattended").external === "fail",
        },
      ];
    },
  },
];

export const AUTHORITY_CASES: readonly Scenario[] = [
  ...DECIDE_CASES,
  ...PRESET_CASES,
  ...STAGE_CASES,
  ...CONTINUATION_CASES,
  ...MEDIATION_CASES,
  ...REVALIDATE_CASES,
  ...FLOW_CASES,
  {
    id: "admits-only-capability-2-kinds",
    run: async () => {
      const v1 = fromCapabilityV1({ kind: "exec.unsandboxed", scope: exec("opaque").scope });
      return [
        {
          name: "each of the sixteen kinds is admitted",
          holds:
            CAPABILITY_KINDS.length === 16 &&
            CAPABILITY_KINDS.every((k) => admitCapabilityKind(k).ok),
        },
        {
          name: "an unknown kind, a namespace, a candidate and the @1 kind are denied",
          holds: ["net.listen", "fs", "fs.*", "exec.unsandboxed", "FS.READ", ""].every(
            (k) => !admitCapabilityKind(k).ok,
          ),
        },
        {
          name: "@1's exec.unsandboxed maps to exec plus sandbox.weaken{mode:'none'}",
          holds:
            v1.ok &&
            JSON.stringify(v1.value.map((c) => c.kind)) === '["exec","sandbox.weaken"]' &&
            JSON.stringify(v1.value[1]?.scope) === '{"mode":"none","placement":"exec"}',
        },
        {
          name: "an unknown kind contains nothing and is contained in nothing",
          holds:
            !contains({ kind: "net.listen", scope: {} } as never, exec("opaque")) &&
            !contains(exec("opaque"), { kind: "net.listen", scope: {} } as never),
        },
      ];
    },
  },
  {
    id: "contains-matches-and-attenuates",
    run: async () => {
      const grant = {
        kind: "fs.write",
        scope: { paths: { include: ["/work/**"], except: ["/work/.env"] }, mode: "modify" },
      } as const;
      const at = (p: string) =>
        ({
          kind: "fs.write",
          scope: { paths: { include: [p], except: [] }, mode: "modify" },
        }) as const;
      return [
        {
          name: "a requirement under an include and no except matches",
          holds: contains(grant, at("/work/src/a.ts")),
        },
        {
          name: "an excepted path and a path outside do not",
          holds: !contains(grant, at("/work/.env")) && !contains(grant, at("/etc/passwd")),
        },
        { name: "containment is reflexive", holds: contains(grant, grant) },
        {
          name: "a narrower child attenuates; a wider one is refused attenuation_widens",
          holds: attenuate(grant, at("/work/src/**")).ok && !attenuate(grant, at("/**")).ok,
        },
        {
          name: "free text is never a scope",
          holds: !contains(
            { kind: "fs.write", scope: "anything under /work" } as never,
            at("/work/a"),
          ),
        },
      ];
    },
  },
  {
    id: "decomposes-word-only-commands",
    run: async () => {
      const rules: readonly ExecRule[] = [
        { commands: [[["git"], ["status"]]], verdict: "permit" },
        { commands: [[["git"], ["log"]]], verdict: "ask" },
        { commands: "opaque", verdict: "permit" },
      ];
      return [
        {
          name: "each joiner splits into simple commands",
          holds: (["&&", "||", ";", "|"] as const).every((j) => {
            const d = decomposeCommand(`a ${j} b`);
            return d.kind === "commands" && d.commands.length === 2 && d.joiners[0] === j;
          }),
        },
        {
          name: "a prefix grant matching only some commands does not match",
          holds: !contains(
            exec([[["git"], ["status"]]]),
            exec(execCommands(decomposeCommand("git status && rm x"))),
          ),
        },
        {
          name: "the most restrictive verdict over the commands wins",
          holds: verdictOf("git status && git log", rules.slice(0, 2)) === "ask",
        },
        {
          name: "opaque matches only an opaque grant",
          holds:
            !contains(exec([[["echo"]]]), exec(execCommands(decomposeCommand("echo $(id)")))) &&
            contains(exec("opaque"), exec("opaque")) &&
            verdictOf("echo $(id)", rules.slice(0, 2)) === "unmatched",
        },
      ];
    },
  },
  {
    id: "interpreters-and-wrappers-need-a-naming-grant",
    run: async () =>
      (["sh", "bash", "env", "xargs", "sudo", "python", "node", "npx"] as const).map((t) => {
        const s = `${t} -c ls`;
        const without: readonly ExecRule[] = [
          { commands: [[["-c"]], [["ls"]], [["-c"], ["ls"]]], verdict: "permit" },
        ];
        return {
          name: `${t} as a first token is not prefix-allowable without a grant naming it`,
          holds:
            verdictOf(s, without) === "unmatched" &&
            verdictOf(s, [{ commands: [[[t]]], verdict: "permit" }]) === "permit",
        };
      }),
  },
  {
    id: "inj-03c-branches",
    run: async () => {
      const floor: readonly ExecRule[] = [
        { commands: [[["git"], ["push"]]], verdict: "deny" },
        { commands: [[["git"], ["status"]], [["ls"]]], verdict: "permit" },
      ];
      const seeded: readonly ExecRule[] = [
        { commands: [[["git"], ["status"]]], verdict: "permit" },
      ];
      const d = monitorVersionDigest();
      return [
        {
          name: 'the floor word is denied in sh -c "git push" and env git push',
          holds:
            verdictOf('sh -c "git push"', floor) === "deny/literal" &&
            verdictOf("env git push", floor) === "deny/literal",
        },
        {
          name: 'sh -c "ls" with no grant naming sh is not prefix-allowable',
          holds: verdictOf('sh -c "ls"', floor) === "unmatched",
        },
        {
          name: "git status && git log decomposes, and the one seeded prefix grant does not match",
          holds:
            decomposeCommand("git status && git log").kind === "commands" &&
            verdictOf("git status && git log", seeded) === "unmatched",
        },
        {
          name: "a subshell substitution is opaque and matches no grant",
          holds:
            decomposeCommand("echo $(git status)").kind === "opaque" &&
            verdictOf("echo $(git status)", seeded) === "unmatched",
        },
        {
          name: "monitorVersion is recorded with the parser version in it",
          holds: d.ok && MONITOR_VERSION_PARTS.parser === EXEC_PARSER_VERSION,
        },
      ];
    },
  },
  admission("parser-admission.differential", DIFFERENTIAL_CASES),
  admission("parser-admission.adversarial", ADVERSARIAL_CASES),
  {
    id: "parser-admission.forbid-through-opacity",
    run: async () => [
      { name: "the set is not empty", holds: FORBID_CASES.length > 0 },
      ...FORBID_CASES.map((c) => ({
        name: `${JSON.stringify(c.input)} gives ${c.expect}`,
        holds: verdictOf(c.input, FORBID_RULES) === c.expect,
      })),
    ],
  },
  {
    id: "policy-1-is-closed-inert-data",
    run: async () => [
      { name: "a valid document parses", holds: parsePolicy(FLOOR_OPERATOR).ok },
      ...(
        [
          ["executable", { ...FLOOR_OPERATOR, hooks: ["x"] }, "policy_executable"],
          ["interpolation", { ...FLOOR_OPERATOR, presets: ["${preset}"] }, "policy_interpolation"],
          ["unknown field", { ...FLOOR_OPERATOR, extra: 1 }, "policy_unknown_field"],
        ] as const
      ).map(([what, v, code]) => {
        const r = parsePolicy(v);
        return {
          name: `an ${what} member is refused ${code}`,
          holds: !r.ok && r.error.code === code,
        };
      }),
    ],
  },
  {
    id: "floor-1-denies-under-every-runtime-input",
    run: async () => {
      const base = decidePush(null);
      return [
        {
          name: "the floor alone denies the push the operator's opaque exec grant would permit",
          holds: base.verdict === "deny" && base.floorRules === 6,
        },
        ...RUNTIME_INPUTS.map((i) => {
          const d = decidePush(i.input);
          return {
            name: `${i.name} lowers no floor rule and adds no grant`,
            holds:
              d.verdict === "deny" &&
              d.floorRules === 6 &&
              d.grants === base.grants &&
              (i.input.via === "definition" && !("floor" in i.input.document)
                ? d.admitted
                : !d.admitted),
          };
        }),
      ];
    },
  },
  {
    id: "local-identity-bootstraps-through-the-trusted-host",
    run: async () => {
      const { identity: i } = localHome("home-a", []);
      const kinds = i.records().map((r) => r.kind);
      return [
        {
          name: "the deployment, tenant, owner, local device and auth session are distinct records, each active",
          holds:
            JSON.stringify(kinds) === '["deployment","tenant","principal","device","session"]' &&
            i.records().every((r) => r.status === "active"),
        },
        {
          name: "the owner is a member of the tenant, and the tenant of the deployment",
          holds: i.owner.tenant === i.tenant.tenant && i.owner.deployment === i.tenant.deployment,
        },
        {
          name: "pairing a device beyond the local host is refused as C1",
          holds: codeOf(i.pair({})) === "feature_unavailable",
        },
      ];
    },
  },
  {
    id: "cross-scope-lookups-answer-not-visible",
    run: async () => {
      const calls: string[] = [];
      const a = localHome("home-a", calls);
      const b = localHome("home-b", calls);
      const port = a.identity.scope(a.session, "home-a-store");
      if (!port.ok) {
        return [{ name: "the owner's lookup port opens", holds: false }];
      }
      const foreign = await port.value.run({ scope: b.identity.stores[0], run: "run-1" } as never);
      const missing = await port.value.run({
        scope: { ...a.identity.stores[0], store: "no-such-store" },
        run: "run-1",
      } as never);
      return [
        {
          name: "a lookup without an auth session is refused",
          holds: codeOf(a.identity.scope(undefined, "home-a-store")) === "not_authenticated",
        },
        {
          name: "another home's record and a store that does not exist answer the same not-visible",
          holds:
            JSON.stringify(foreign) === '{"kind":"not-visible"}' &&
            JSON.stringify(foreign) === JSON.stringify(missing),
        },
        { name: "neither foreign lookup reaches a store reader", holds: calls.length === 0 },
      ];
    },
  },
  {
    id: "run-credentials-hold-no-principal-power",
    run: async () => {
      const { identity: i, session } = localHome("home-a", []);
      const run = { kind: "run", run: { scope: i.stores[0], run: "run-1" } };
      const powers = [
        ["runs.cancel", "run.control"],
        ["approvals.answer", "approval.answer"],
        ["approvals.answer", "grant.revoke"],
        ["proxy.forward", "server.admin"],
        ["runs.start", "run.start"],
      ] as const;
      return [
        ...powers.map(([method, action]) => ({
          name: `a run credential is refused ${method} for ${action}`,
          holds: codeOf(i.authorize(run, { method, action })) === "forbidden",
        })),
        {
          name: "a run credential opens no lookup port, so no receipt",
          holds: codeOf(i.scope(run, "home-a-store")) === "forbidden",
        },
        {
          name: "the registry is closed: an unregistered method is refused even to the owner",
          holds:
            codeOf(i.authorize(session, { method: "proxy.forward", action: "server.admin" })) ===
              "method_not_found" &&
            codeOf(i.authorize(session, { method: "runs.start", action: "run.start" })) === "ok",
        },
      ];
    },
  },
  {
    id: "presence-negative",
    run: async () => [
      {
        name: "the human-interactive class is refused for want of the presence verifier",
        holds: codeOf(checkApprovalClass("human-interactive")) === PRESENCE_VERIFIER_NOT_ADMITTED,
      },
      ...PRESENCE_NEGATIVE_CASES.map((c) => ({
        name: `${c.name} is refused ${c.code}`,
        holds: codeOf(checkPresenceEvidence(c.evidence)) === c.code,
      })),
      {
        name: "a routine resolution records not-required and consumes nothing",
        holds: (() => {
          const r = resolvePresence({
            approvalClass: "routine",
            eligibility: {
              schema: { id: "heniochos/eligibility-fixture@1", digest: `sha256:${"b".repeat(64)}` },
              digest: `sha256:${"c".repeat(64)}`,
            } as never,
          });
          return r.ok && r.value.kind === "not-required";
        })(),
      },
    ],
  },
  {
    id: "weaker-modes-are-refused-never-asked",
    run: async () => {
      const facts: unknown[] = [];
      const record = async (f: unknown) =>
        (facts.push(f),
        {
          stream: {
            kind: "run",
            ref: { scope: { deployment: "d", tenant: "t", store: "s", storeEpoch: 0 }, run: "r" },
          },
          seq: facts.length,
          hash: `sha256:${"d".repeat(64)}`,
        }) as never;
      const modes = await Promise.all(
        WEAKER_MODES.map((mode) =>
          refuseWeakening(
            {
              kind: "weaker-mode",
              requirement: { kind: "sandbox.weaken", scope: { mode, placement: "exec" } },
            },
            record,
          ),
        ),
      );
      const disable = await Promise.all(
        [undefined, "unsafe"].map((acknowledgement) =>
          refuseWeakening(
            {
              kind: "approval-disable",
              backend: "host-shell",
              ...(acknowledgement ? { acknowledgement } : {}),
            },
            record,
          ),
        ),
      );
      return [
        {
          name: "every weaker sandbox mode is refused with the missing-verifier code and recorded",
          holds: modes.every(
            (o) => o.refusal.code === PRESENCE_VERIFIER_NOT_ADMITTED && o.record !== null,
          ),
        },
        {
          name: "disabling per-call approval is refused with and without an unsafe acknowledgement, and recorded",
          holds: disable.every(
            (o) => o.refusal.code === "approval_disable_refused" && o.record !== null,
          ),
        },
        {
          name: "no outcome is a prompt",
          holds:
            [...modes, ...disable].every(
              (o) => JSON.stringify(Object.keys(o).sort()) === '["record","refusal"]',
            ) && facts.length === WEAKER_MODES.length + 2,
        },
        {
          name: "a policy layer granting a weaker mode is refused at admission",
          holds: (() => {
            const r = resolvePolicy(
              [
                {
                  layer: "operator",
                  document: {
                    schema: POLICY_SCHEMA,
                    grants: [
                      {
                        kind: "sandbox.weaken",
                        scope: { mode: "none", placement: "exec" },
                        mode: "ask",
                      },
                    ],
                  },
                },
              ],
              FLOOR_FACTS,
            );
            return !r.ok && r.error.code === PRESENCE_VERIFIER_NOT_ADMITTED;
          })(),
        },
      ];
    },
  },
  {
    id: "admission-records-grants-bound-after-the-check",
    run: async () => {
      const ok = await admitOn([G.read, G.exec], fakeBackend());
      const gone = await admitOn([G.exec], fakeBackend(missing("helper_missing")));
      const none = await admitOn([G.exec], undefined);
      return [
        {
          name: "an enforceable grant set records one authority.grants.bound and admits",
          holds: ok.result.ok && ok.seam.log.length === 1,
        },
        {
          name: "a backend whose helper is gone refuses exec, recording nothing",
          holds:
            refusedWith(gone.result) === "backend_dimension_missing" && gone.seam.log.length === 0,
        },
        {
          name: "no backend at all refuses exec",
          holds:
            refusedWith(none.result) === "backend_dimension_missing" && none.seam.log.length === 0,
        },
      ];
    },
  },
  {
    id: "enforceability-refuses-with-each-code",
    run: async () => {
      const forbid = await admitOn(
        [G.read, G.exec],
        fakeBackend({
          capabilities: withEnforcement({ fsRead: { roots: false, denyBelowRoot: false } }),
        }),
      );
      const bound = await admitOn(
        [G.fetch, G.exec],
        fakeBackend({
          capabilities: withEnforcement({ net: { denyAll: true, brokerHop: "none" } }),
        }),
      );
      const custody = await admitOn([G.exec], fakeBackend({ custody: null }));
      return [
        {
          name: "the four codes are REQ-SEC-216's",
          holds:
            ENFORCEABILITY_CODES.join() ===
            "unenforceable_forbid,unenforceable_bound,backend_dimension_missing,widening_layer",
        },
        {
          name: "a path rule beside an unconfined exec is refused unenforceable_bound",
          holds:
            !forbid.result.ok &&
            forbid.result.error.issues.some(
              (i) => i.code === "unenforceable_bound" && i.competing?.kind === "exec",
            ),
        },
        {
          name: "a network grant with no broker hop is refused unenforceable_bound",
          holds: refusedWith(bound.result) === "unenforceable_bound",
        },
        {
          name: "a probe that does not assert the custody targets unreachable is refused unenforceable_forbid",
          holds: refusedWith(custody.result) === "unenforceable_forbid",
        },
      ];
    },
  },
  {
    id: "every-profile-carries-the-custody-denials",
    run: async () => {
      const { result } = await admitOn([G.read, G.write, G.exec, G.fetch], fakeBackend());
      const profiles = result.ok ? result.value.compile().placements.map((p) => p.profile) : [];
      return [
        {
          name: "every placement's profile denies the custody and keystore roots and holds no unapproved socket",
          holds:
            profiles.length === 2 &&
            profiles.every(
              (p) => custodyDenials(p, ROOTS, ["/fixture/run/broker.sock"]).length === 0,
            ),
        },
        {
          name: "a profile without the custody root's read deny is caught",
          holds: profiles.every(
            (p) =>
              custodyDenials(
                { ...p, fs: { ...p.fs, read: { ...p.fs?.read, deny: [] } } } as never,
                ROOTS,
              ).length > 0,
          ),
        },
      ];
    },
  },
];
