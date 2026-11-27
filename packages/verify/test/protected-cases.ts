// T89a's cases (deliverable 6; REQ-KRN-628, -629 and -632 as T89a's parts; ADR-286), which the verify
// kit runs in S3 with T87's, T87a's and T89's: strong verification's protection established and
// refused on each failed condition of its check; tampered evidence before dispatch, after a judged
// attempt, during a held one and under a retry policy; captures outside the declared custody scope;
// and no captured byte in any draft or refusal. They run over the stand-ins of `support.ts` and
// `protected-support.ts`, import only public entry points and read no file.
import { RefusedError, refusal } from "@heniochos/contracts";
import type { LabeledRef, SandboxProfile } from "@heniochos/contracts/authority";
import type { CompletionDecision } from "@heniochos/contracts/harness";
import type { LoopFixture, Scenario } from "@heniochos/testkit";
import {
  type ProtectionView,
  type TestCommandConfig,
  createTestCommand,
  isHeld,
} from "@heniochos/verify";
import {
  ORACLE_FILES,
  ORACLE_PLACEMENT,
  type OracleOptions,
  ROOT,
  SUBJECT_PLACEMENT,
  UNREADABLE,
  placementView,
  profileOf,
} from "./protected-support.js";
import {
  CONFIG,
  H,
  HEAD,
  RUN,
  SCOPE,
  type WorldOptions,
  candidate,
  content,
  gateIn,
  receipt,
  taskOf,
  world,
} from "./support.js";

type Check = { readonly name: string; readonly holds: boolean };
const check = (name: string, holds: boolean): Check => ({ name, holds });
const PASS = [{ code: 0, stdout: receipt(3, 0) }];
const REQUIREMENT = taskOf().requirements[0] as never;
const TARGET = { run: RUN, head: HEAD, snapshot: H("1") } as never;
/** A decision's requirement verdict, as its drafts state it. */
const verdictOf = (d: CompletionDecision | undefined) =>
  d?.drafts.find((x) => x.kind === "verify.requirement.verdict")?.payload as
    { status?: string; code?: string; detail?: string } | undefined;
/** The gate's decisions over a strong world until it stops asking for a repair, at most `n`. */
async function decide(options: WorldOptions, n = 3) {
  const w = world(options);
  const gate = gateIn(w);
  const out: CompletionDecision[] = [];
  for (let i = 0; i < n; i += 1) {
    const d = await gate.beforeFinish(candidate());
    out.push(d);
    if (d.kind !== "retry") {
      break;
    }
  }
  return { w, decisions: out };
}
const refusedBy = (f: () => unknown): string => {
  try {
    f();
    return "constructed";
  } catch (x) {
    return x instanceof RefusedError ? `${x.refusal.code} ${x.refusal.path?.join(".")}` : "threw";
  }
};
/** The oracle's or the subject's view, rebuilt with `over` and its probe recomputed unless given. */
const rebuilt = (
  v: ProtectionView,
  side: keyof ProtectionView,
  over: Parameters<typeof placementView>[1],
): ProtectionView => ({ ...v, [side]: placementView(v[side].placement, over) });
type Rule = { readonly path: string; readonly match: "exact" | "subtree" };
/** A placement's profile whose write rules are `allow` and `deny`. */
const writes = (
  deny: readonly Rule[],
  allow: readonly Rule[] = [{ path: ROOT, match: "subtree" }],
  placement = SUBJECT_PLACEMENT,
): SandboxProfile => {
  const p = profileOf(placement);
  return { ...p, fs: { ...p.fs, write: { allow, deny } } } as SandboxProfile;
};

/** AC1 (REQ-KRN-628): with protection established, a strong validation runs as T87's does, its identity names every entry and digest, and a strong command with no seam is refused. */
const established: Scenario<LoopFixture> = {
  id: "verify.protected.established",
  async run() {
    const w = world({ scripts: PASS, oracle: {} });
    const r = await w.judge(REQUIREMENT, TARGET);
    const [allowed] = (await decide({ scripts: PASS, oracle: {} })).decisions;
    const exact = await decide({
      scripts: PASS,
      oracle: {
        view: (v) =>
          rebuilt(v, "subject", {
            profile: writes(
              ORACLE_FILES.entries.map((e) => ({ path: `${ROOT}/${e.path}`, match: "exact" })),
            ),
          }),
      },
    });
    const identity = (files?: TestCommandConfig["oracleFiles"]) =>
      createTestCommand({ ...CONFIG, ...(files ? { oracleFiles: files } : {}) }, w.deps).binding
        .configDigest;
    const [first, second] = ORACLE_FILES.entries;
    const ids = [
      identity(),
      identity(ORACLE_FILES),
      identity({
        ...ORACLE_FILES,
        entries: [{ ...first, digest: H("0") } as never, second as never],
      }),
      identity({ ...ORACLE_FILES, entries: [first as never] }),
      identity({ ...ORACLE_FILES, root: "/workspace-2" }),
    ];
    const { protection: _, ...bare } = w.deps;
    return [
      check(
        "a protected validation runs one command, admitted once, and is demonstrated",
        r.verdict.status === "demonstrated" && w.calls.length === 1 && w.intents.length === 1,
      ),
      check(
        "the oracle's protection was read through the view, and its entries listed with digests",
        (w.oracle?.log.views ?? 0) === 1 && w.oracle?.log.lists.join() === "test,test",
      ),
      check("through the gate it allows", allowed?.kind === "allow"),
      check(
        "an exact deny naming each entry protects it too",
        exact.decisions[0]?.kind === "allow",
      ),
      check(
        "its identity changes with any entry, digest or root",
        new Set(ids).size === ids.length,
      ),
      check(
        "a strong command with no protection seam is refused seam_missing",
        refusedBy(() => createTestCommand(w.config, bare)) === "seam_missing deps.protection",
      ),
      check(
        "a root that is not absolute is refused at its key",
        refusedBy(() =>
          createTestCommand(
            { ...w.config, oracleFiles: { ...ORACLE_FILES, root: "workspace" } },
            w.deps,
          ),
        ) === "config_invalid config.oracleFiles.root",
      ),
    ];
  },
};

const subjectProfile = profileOf(SUBJECT_PLACEMENT);
/** Each failed condition of the check, alone: the view the seam answers, or the oracle placement's state. */
const FAILURES: readonly (readonly [string, OracleOptions])[] = [
  ["the subject's placement is the oracle's", { view: (v) => ({ ...v, subject: v.oracle }) }],
  ["the oracle's command runs in the subject's placement", { outside: true }],
  [
    "the oracle's record is not its handle's",
    {
      view: (v) =>
        rebuilt(v, "oracle", {
          capabilities: { ...v.oracle.capabilities, isolation: "container" },
        }),
    },
  ],
  [
    "a probe ran for another profile",
    { view: (v) => rebuilt(v, "subject", { probe: { ...v.subject.probe, profile: H("0") } }) },
  ],
  [
    "a probe ran for another record",
    { view: (v) => rebuilt(v, "oracle", { probe: { ...v.oracle.probe, capabilities: H("0") } }) },
  ],
  [
    "a probe ran on another backend",
    {
      view: (v) =>
        rebuilt(v, "subject", { probe: { ...v.subject.probe, backend: "other-backend" } }),
    },
  ],
  [
    "a probe's level is none",
    { view: (v) => rebuilt(v, "subject", { probe: { ...v.subject.probe, level: "none" } }) },
  ],
  [
    "a probe did not enforce writes",
    {
      view: (v) =>
        rebuilt(v, "oracle", {
          probe: {
            ...v.oracle.probe,
            dimensions: {
              ...v.oracle.probe.dimensions,
              fsWrite: { state: "partial", prerequisite: "seatbelt" } as never,
            },
          },
        }),
    },
  ],
  [
    "a record does not confine",
    {
      view: (v) =>
        rebuilt(v, "subject", { capabilities: { ...v.subject.capabilities, isolation: "none" } }),
    },
  ],
  [
    "a record does not claim protected paths",
    {
      record: (r) => ({
        ...r,
        enforcement: { ...r.enforcement, fsWrite: { roots: true, protectedPaths: false } },
      }),
    },
  ],
  [
    "a profile has an extension",
    {
      view: (v) =>
        rebuilt(v, "subject", {
          profile: { ...subjectProfile, extensions: [{ mode: "unsandboxed" }] } as never,
        }),
    },
  ],
  [
    "the subject's profile does not deny the entries",
    { view: (v) => rebuilt(v, "subject", { profile: writes([]) }) },
  ],
  [
    "the oracle's profile does not deny the entries",
    {
      view: (v) => rebuilt(v, "oracle", { profile: writes([], undefined, ORACLE_PLACEMENT) }),
    },
  ],
  [
    "a deny on a sibling prefix is no deny",
    {
      view: (v) =>
        rebuilt(v, "subject", { profile: writes([{ path: `${ROOT}/tes`, match: "subtree" }]) }),
    },
  ],
  [
    "the root is not a writable subtree",
    {
      view: (v) =>
        rebuilt(v, "subject", {
          profile: writes(
            [{ path: `${ROOT}/test`, match: "subtree" }],
            [{ path: `${ROOT}/src`, match: "subtree" }],
          ),
        }),
    },
  ],
  ["an entry is a link", { entry: (e) => ({ ...e, kind: "symlink" }) }],
  ["an entry is missing", { entry: (e) => (e.path === "test/expected.txt" ? undefined : e) }],
  ["the placement cannot list the entries", { unlisted: true }],
  ["the seam answers a refusal", { view: () => UNREADABLE }],
  ["the seam throws", { throws: true }],
  ["the seam answers no typed value", { view: () => 42 }],
];
/** AC1 (REQ-KRN-628): each failed condition refuses before dispatch, oracle_unprotected: nothing admitted, nothing run, and the gate blocks. */
const refusals: Scenario<LoopFixture> = {
  id: "verify.protected.refusals",
  async run() {
    const checks: Check[] = [];
    for (const [name, oracle] of FAILURES) {
      const { w, decisions } = await decide({ scripts: PASS, oracle });
      const [d] = decisions;
      const v = verdictOf(d);
      checks.push(
        check(
          `${name}: refused oracle_unprotected, nothing admitted or run, blocked unavailable`,
          d?.kind === "block" &&
            d.reason === "verification_unavailable" &&
            v?.status === "unproven" &&
            v.detail === "not-run" &&
            v.code === "oracle_unprotected" &&
            w.intents.length === 0 &&
            w.calls.length === 0 &&
            w.log.contexts.length === 0,
        ),
      );
    }
    const bare = await world({
      scripts: PASS,
      oracle: { record: (r) => ({ ...r, isolation: "none" }) },
    }).judge(REQUIREMENT, TARGET);
    checks.push(
      check(
        "a handle that does not sandbox is not run, as T87's path reads it",
        bare.verdict.status === "unproven" && bare.verdict.reason === "sandbox_unavailable",
      ),
    );
    return checks;
  },
};

/** AC1 (REQ-KRN-628): a changed entry is never a pass, before dispatch, after a judged attempt, under a retry policy and while held. */
const tamper: Scenario<LoopFixture> = {
  id: "verify.protected.tamper",
  async run() {
    const before = await decide({ scripts: PASS, oracle: { tamper: "before" } });
    const during = world({ scripts: PASS, oracle: { tamper: "during" } });
    const judged = await during.judge(REQUIREMENT, TARGET);
    const retried = await decide({ scripts: PASS, oracle: { tamper: "during" } });
    const stale = await decide({ scripts: PASS, moveOnExec: true, oracle: { tamper: "during" } });
    const lost = world({ scripts: PASS, lose: true, oracle: { tamper: "during" } });
    const held = await lost.command.validate(REQUIREMENT, TARGET);
    const holding = await decide({ scripts: PASS, lose: true, oracle: { tamper: "during" } });
    const [b] = before.decisions;
    const [r1, r2] = retried.decisions;
    return [
      check(
        "before dispatch: not run, evidence_tampered, nothing admitted or run, blocked",
        b?.kind === "block" &&
          verdictOf(b)?.code === "evidence_tampered" &&
          verdictOf(b)?.detail === "not-run" &&
          before.w.calls.length === 0 &&
          before.w.intents.length === 0,
      ),
      check(
        "read again after the judged attempt settled: not-scorable evidence_tampered, never demonstrated",
        judged.verdict.status === "unproven" &&
          judged.verdict.reason === "evidence_tampered" &&
          judged.record?.outcome.kind === "not-scorable" &&
          during.calls.length === 1,
      ),
      check(
        "under a retry policy, the next round's check refuses before dispatch",
        r1?.kind === "retry" &&
          verdictOf(r1)?.code === "evidence_tampered" &&
          r2?.kind === "block" &&
          verdictOf(r2)?.code === "evidence_tampered" &&
          verdictOf(r2)?.detail === "not-run" &&
          retried.w.calls.length === 1,
      ),
      check(
        "through the gate, a snapshot that moved meanwhile reads evidence_stale",
        verdictOf(stale.decisions[0])?.code === "evidence_stale" &&
          !stale.decisions.some((d) => d.kind === "allow"),
      ),
      check(
        "a held attempt stays held: no verdict, nothing to commit",
        isHeld(held) &&
          holding.decisions.every((d) => d.kind === "escalate" && d.drafts.length === 0),
      ),
    ];
  },
};

const scoped = { scope: SCOPE, erasureScope: "es-1" } as never;
const unkeyed = {
  digest: H("4"),
  origin: SCOPE,
  erasureScope: "es-1",
  epoch: 1,
  digestDomain: "structural@1",
  byteLength: 8,
} as never;
/** A validation whose captures are `capture()`'s, under the custody scope `custody`. */
async function custody(custody: unknown, capture?: () => LabeledRef) {
  const w = world({ scripts: PASS, config: { custody } as never });
  const deps = capture
    ? { ...w.deps, capture: async () => ({ ok: true, value: capture() }) as never }
    : w.deps;
  const r = await createTestCommand(w.config, deps).validate(REQUIREMENT, TARGET);
  return isHeld(r) ? undefined : r;
}
/** AC3 (REQ-KRN-629): a capture outside the declared custody scope, or not keyed, is not scored, and nothing references it. */
const custodyScope: Scenario<LoopFixture> = {
  id: "verify.custody.scope",
  async run() {
    const inScope = await custody(scoped);
    const other = await custody({ scope: SCOPE, erasureScope: "es-2" });
    const store = await custody({ scope: { ...SCOPE, store: "store-2" }, erasureScope: "es-1" });
    const plain = await custody(scoped, () => ({ content: unkeyed, label: content(201) }) as never);
    const label = await custody(
      scoped,
      () => ({ content: content(101), label: { ...content(201), erasureScope: "es-2" } }) as never,
    );
    const undeclared = await createTestCommand(CONFIG, {
      ...world({ scripts: PASS }).deps,
      capture: async () => ({ ok: true, value: { content: unkeyed, label: unkeyed } }) as never,
    }).validate(REQUIREMENT, TARGET);
    const mismatch = (r: typeof other) =>
      r?.verdict.status === "unproven" &&
      r.verdict.reason === "scope_mismatch" &&
      r.record?.outcome.kind === "not-scorable";
    const refs = JSON.stringify([other?.record, plain?.record]);
    return [
      check(
        "a capture keyed in the declared scope is scored",
        inScope?.verdict.status === "demonstrated",
      ),
      check("a capture in another erasure scope is scope_mismatch", mismatch(other)),
      check("a capture of another store is scope_mismatch", mismatch(store)),
      check("a capture that is not keyed is scope_mismatch", mismatch(plain)),
      check("a label outside the scope is scope_mismatch", mismatch(label)),
      check(
        "the record references none of the capture",
        !refs.includes(content(101).digest) && !refs.includes(H("4")),
      ),
      check(
        "a command that declares no scope keeps T87's reading",
        !isHeld(undeclared) && undeclared.verdict.status === "demonstrated",
      ),
    ];
  },
};

const MARKER = "MARKER-T89A-captured-output";
/** AC3 (REQ-KRN-629; K6:436): captured output reaches no draft, reason, refusal or proposal in plaintext. */
const noPlaintext: Scenario<LoopFixture> = {
  id: "verify.custody.no-plaintext",
  async run() {
    const seen: string[] = [];
    const out = (code: number, text: string) => [{ code, stdout: `${MARKER}\n${text}` }];
    const runs: WorldOptions[] = [
      { scripts: out(0, receipt(3, 0)) },
      { scripts: out(1, receipt(3, 1)) },
      { scripts: out(0, "") },
      { scripts: out(0, receipt(3, 0)), oracle: { tamper: "during" } },
      { scripts: out(0, receipt(3, 0)), oracle: { tamper: "before" } },
      {
        scripts: out(0, receipt(3, 0)),
        config: { custody: { scope: SCOPE, erasureScope: "es-2" } } as never,
      },
    ];
    for (const options of runs) {
      const { w, decisions } = await decide(options);
      const scored = await w.command.score(TARGET, w.config.validator.declaration);
      seen.push(JSON.stringify([decisions, scored, w.intents]));
    }
    // A sandbox refusal whose reason holds the text: its message is captured, never stated.
    const w = world({ scripts: PASS });
    const refusing = { ...w.deps.exec, exec: async () => refusal("unauthorized", MARKER) } as never;
    const command = createTestCommand(w.config, { ...w.deps, exec: refusing });
    const refused = await command.validate(REQUIREMENT, TARGET);
    const unscored = await command.score(TARGET, w.config.validator.declaration);
    seen.push(JSON.stringify([refused, unscored]));
    return [
      check(
        "no decision's drafts or feedback, score, refusal or intent holds the output's text",
        seen.length === runs.length + 1 && seen.every((s) => !s.includes(MARKER)),
      ),
      check(
        "the refused command's message was captured as content",
        !isHeld(refused) && refused.effect?.outcome.kind === "tool_error",
      ),
    ];
  },
};

export const PROTECTED_CASES: readonly Scenario<LoopFixture>[] = [
  established,
  refusals,
  tamper,
  custodyScope,
  noPlaintext,
];
