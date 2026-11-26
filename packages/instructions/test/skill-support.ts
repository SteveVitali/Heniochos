// The skills cases' rig (T81), kit-ready for T81a: it imports only the part's public entry,
// `contracts`, `testkit` and `node:` built-ins, and reads no committed file. Skill trees are written to
// a per-test temporary directory and deleted by `done`. Admissions are T80's real records on a memory
// scope journal, read back through T80's real `admissionReader`. The YAML seam is a fixture parser
// serving the corpus's recorded answers; the content port is a memory store of keyed references; the
// script effect runs through a stand-in gate over testkit's fake decision point and fake exec, so
// nothing real is executed.
import { createHmac, randomBytes } from "node:crypto";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  type ContentRef,
  type Digest,
  type EventEnvelope,
  type Head,
  type Refusal,
  type Result,
  type StreamRef,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  AdmittedSubject,
  DecisionContext,
  GenerationTuple,
  PrincipalAuthSession,
  ProposedEffect,
} from "@heniochos/contracts/authority";
import type { YamlParser } from "@heniochos/contracts/compose";
import type { ExecRequest } from "@heniochos/contracts/compute";
import type {
  ContentInput,
  DispatchPermit,
  EffectProposal,
  EffectView,
  ScopeJournal,
} from "@heniochos/contracts/run";
import {
  type ContentPort,
  type ExtensionRef,
  type ScriptIntent,
  type ScriptRun,
  type SkillSource,
  type SkillsConfig,
  type SkillsDeps,
  admissionReader,
  admit,
  commitAdmission,
  createSkills,
  identify,
  nodeFiles,
  readAdmissions,
  statusChange,
  treeDigest,
} from "@heniochos/instructions";
import { createFakeDecisionPoint, createFakeExec } from "@heniochos/testkit";
import { CORPUS, TREE_YAML } from "./fixtures/skills.fixture.js";

export const H = (c: string) => `sha256:${c.repeat(64)}` as Digest;
export const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-t81", storeEpoch: 0 };
export const RUN = { scope: SCOPE, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a81" };
export const PRINCIPAL = "principal-t81";
export const GENERATION = {
  storeEpoch: 0,
  session: 1,
  principalPolicy: 1,
  grants: 1,
  writer: 1,
  scopeFreeze: 0,
  placement: 1,
} as GenerationTuple;
/** The principal's auth session that verifies, and one that does not. */
export const AUTH = {
  subject: { kind: "principal", id: PRINCIPAL },
  kind: "human",
  session: "auth-81-good",
  generation: 1,
  ceiling: ["run.control"],
} as unknown as PrincipalAuthSession;
export const FORGED = { ...AUTH, session: "auth-81-forged" } as PrincipalAuthSession;
export const FENCE = { holder: "holder-81", generation: 1 } as ExecRequest["fence"];
export const CONTEXT = {
  run: RUN,
  principal: PRINCIPAL,
  generation: GENERATION,
  policy: { schema: { id: "heniochos/policy@1", digest: H("1") }, digest: H("2") },
  residency: "attached",
  approverEligibility: "human",
  evaluatedAt: "2026-01-01T00:00:00.000Z",
  budgetAccount: { scope: SCOPE, id: "acct-81" },
  taintFacts: [],
} as unknown as DecisionContext;

/** The fixture YAML seam: the corpus's recorded answer for each text it holds, `yaml_syntax` for any other. */
export function fixtureYaml(): YamlParser & { calls: number } {
  const table = new Map<string, unknown>(
    [...CORPUS, ...TREE_YAML].map((e) => [e.yaml, e.parsed] as const),
  );
  const self = {
    calls: 0,
    parse(text: string) {
      self.calls += 1;
      const parsed = table.get(text) as { refused?: string } | undefined;
      if (parsed === undefined) {
        return Promise.resolve(err(refusal("yaml_syntax", "not a fixture text", [])));
      }
      return Promise.resolve(
        typeof parsed?.refused === "string"
          ? err(refusal(parsed.refused, "the recorded refusal", []))
          : ok(parsed as never),
      );
    },
  };
  return self;
}

/** A memory content port of keyed references; `bytes` reads one back, `captures` counts them. */
export function memoryContent(): ContentPort & {
  readonly bytes: (ref: ContentRef) => Uint8Array | undefined;
  captures: number;
} {
  const key = randomBytes(32);
  const blobs = new Map<string, Uint8Array>();
  const self = {
    captures: 0,
    capture(input: ContentInput) {
      self.captures += 1;
      const digest = `hmac-sha256:${createHmac("sha256", key).update(input.bytes).digest("hex")}`;
      blobs.set(digest, new Uint8Array(input.bytes));
      const ref = {
        origin: SCOPE,
        erasureScope: "conv-81",
        epoch: 0,
        digest,
        digestDomain: "keyed-content@1",
        byteLength: input.bytes.length,
      };
      return Promise.resolve(ok({ ref: ref as never }));
    },
    read(ref: ContentRef) {
      const b = blobs.get(ref.digest);
      return Promise.resolve(
        b
          ? { state: "ok" as const, bytes: b, mediaType: "x", losses: [] }
          : { state: "missing" as const },
      );
    },
    bytes: (ref: ContentRef) => blobs.get(ref.digest),
  };
  return self as never;
}

/** A memory scope journal: a group commits at its stream's head, and a stale head conflicts. */
export function memoryJournal(): ScopeJournal {
  const streams = new Map<string, EventEnvelope[]>();
  const head = (s: StreamRef): Head => {
    const n = streams.get(JSON.stringify(s))?.length ?? 0;
    return (n ? { kind: "committed", seq: n, hash: H("e") } : { kind: "empty", seq: 0 }) as Head;
  };
  return {
    scope: SCOPE as never,
    commit(groups) {
      for (const [at, g] of groups.entries()) {
        const to = g.to as { readonly stream: StreamRef; readonly expected: Head };
        if (head(to.stream).seq !== to.expected.seq) {
          return Promise.resolve(err({ at, error: { code: "conflict" } } as never));
        }
        const list = streams.get(JSON.stringify(to.stream)) ?? [];
        list.push(
          ...g.group.map((d) => ({ ...d, seq: list.length + 1 }) as unknown as EventEnvelope),
        );
        streams.set(JSON.stringify(to.stream), list);
      }
      return Promise.resolve(ok([]));
    },
    head: (s) => Promise.resolve(head(s)),
    async *read(s) {
      yield* streams.get(JSON.stringify(s)) ?? [];
    },
  };
}

/** Skill trees under a per-test temporary directory, each at `<install>/<directory>`. */
export function trees(layout: Readonly<Record<string, Readonly<Record<string, string>>>>) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "t81-")));
  const write = (at: string, rel: string, text: string | Uint8Array) => {
    mkdirSync(dirname(join(base, at, rel)), { recursive: true });
    writeFileSync(join(base, at, rel), text);
  };
  for (const [at, files] of Object.entries(layout)) {
    for (const [rel, text] of Object.entries(files)) {
      write(at, rel, text);
    }
  }
  return {
    base,
    root: (at: string) => join(base, at),
    write,
    done: () => rmSync(base, { recursive: true, force: true }),
  };
}

/**
 * One loader over `layout`: the real file port, T80's admissions on a memory journal, the fixture
 * YAML seam, a memory content port and an auth-session check that verifies `AUTH` only. `admitted`
 * admits a tree as a principal does; `revoke` records its revocation.
 */
export async function rig(
  layout: Readonly<Record<string, Readonly<Record<string, string>>>>,
  config: Partial<SkillsConfig> = {},
) {
  const t = trees(layout);
  const files = nodeFiles();
  const journal = memoryJournal();
  const content = memoryContent();
  const yaml = fixtureYaml();
  const installed = new Map<string, string>();
  const resolver = {
    resolve: (r: ExtensionRef) => {
      const root =
        r.source.form === "digest" ? installed.get(r.source.value) : t.root(r.source.value);
      return Promise.resolve(root ? ok({ root }) : err(refusal("not_found", "not installed")));
    },
  };
  const deps: SkillsDeps = {
    files,
    content,
    yaml,
    admissions: admissionReader(journal, PRINCIPAL),
    resolver,
    authSessions: { verify: (s) => Promise.resolve(s.session === AUTH.session) },
  };
  /** The source of the tree at `at`, installed (resolvable by its digest) but not admitted. */
  async function source(at: string, namespace = "local"): Promise<SkillSource> {
    const d = await treeDigest(files, t.root(at));
    if (!d.ok) {
      throw new Error(`the fixture tree digests: ${d.error.code}`);
    }
    installed.set(d.value.digest, t.root(at));
    return { namespace, tree: d.value.digest };
  }
  async function admitted(at: string, namespace = "local", allowedTools?: readonly string[]) {
    const got = await identify(
      { kind: "skill", source: { form: "path", value: at } },
      { files, resolver },
    );
    if (!got.ok) {
      throw new Error(`the fixture skill is identified: ${got.error.code}`);
    }
    const a = admit({
      identity: got.value.identity,
      scope: SCOPE as never,
      placement: "sandboxed-exec",
      admissionScope: { level: "user" },
      capabilitySummary: H("c"),
      ...(allowedTools ? { declared: { allowedTools } } : {}),
      evidence: { schema: { id: "heniochos/evidence-bundle@1", digest: H("a") }, digest: H("b") },
      policy: {
        schema: { id: "heniochos/trust-policy/extension@1", digest: H("a") },
        digest: H("f"),
      },
      decider: { principal: PRINCIPAL as never, approvalClass: "principal" },
    } as never);
    if (!a.ok || !(await commitAdmission(journal, PRINCIPAL, a.value.drafts)).ok) {
      throw new Error("the fixture admission commits");
    }
    return { source: await source(at, namespace), record: a.value.record as AdmittedSubject };
  }
  async function revoke(record: AdmittedSubject) {
    const entries = await readAdmissions(journal, PRINCIPAL);
    const change = entries.ok
      ? statusChange(entries.value, {
          id: record.admission,
          newStatus: "revoked",
          cause: "principal",
          by: PRINCIPAL,
        } as never)
      : entries;
    if (!change.ok || !(await commitAdmission(journal, PRINCIPAL, [change.value])).ok) {
      throw new Error("the fixture revocation commits");
    }
  }
  const skills = createSkills({ generation: GENERATION, ...config }, deps);
  return { t, deps, content, yaml, skills, source, admitted, revoke, done: t.done };
}

/** A script call's run: a stand-in gate over testkit's fake decision point, testkit's fake exec as the placement, and a budget. */
export function scriptRun(
  over: {
    readonly permit?: boolean;
    readonly isolation?: "none" | "emulated";
    readonly budget?: Result<void, Refusal>;
    readonly propose?: ScriptRun["propose"];
  } = {},
) {
  const point = createFakeDecisionPoint({ permit: over.permit === false ? [] : ["exec"] });
  const fake = createFakeExec({
    placement: "placement-81",
    fence: FENCE,
    programs: { "/bin/sh": { stdout: "MARK-OUT-81e4\n" } },
  });
  const commands: { readonly argv: readonly string[]; readonly request: ExecRequest }[] = [];
  const proposals: EffectProposal[] = [];
  const budgets: ScriptIntent[] = [];
  const exec = {
    ...fake,
    capabilities: { ...fake.capabilities, isolation: over.isolation ?? "emulated" },
    exec: (
      command: Parameters<typeof fake.exec>[0],
      request: ExecRequest,
      options?: Parameters<typeof fake.exec>[2],
    ) => {
      commands.push({ argv: command.kind === "argv" ? command.argv : [], request });
      return fake.exec(command, request, options);
    },
  };
  const gate = {
    async run(
      proposal: EffectProposal,
      context: DecisionContext,
      attempt: (p: DispatchPermit) => Promise<EffectView["outcome"]>,
    ) {
      proposals.push(proposal);
      const effect = { run: context.run, ordinal: proposals.length };
      const decision = await point.decide(
        {
          origin: proposal.origin,
          effect,
          args: proposal.args,
          argsDigest: `hmac-sha256:${"0".repeat(64)}`,
          requirements: proposal.requirements,
          effectClass: proposal.spec.class,
          preview: proposal.preview,
          mediation: proposal.mediation,
        } as ProposedEffect,
        context,
      );
      const tool = proposal.tool.id;
      if (decision.verdict !== "permit") {
        return ok({
          effect,
          state: "settled_denied",
          outcome: { kind: "denied", tool },
          attempts: 0,
        } as EffectView);
      }
      const stop = new AbortController();
      const outcome = await attempt({
        effect: proposals.length,
        attempt: 1,
        key: H("9"),
        signal: stop.signal,
        kill: stop.signal,
      } as unknown as DispatchPermit);
      return ok({ effect, state: "settled", outcome, attempts: 1 } as EffectView);
    },
  };
  const propose =
    over.propose ??
    ((intent: ScriptIntent) =>
      Promise.resolve({
        origin: "invoke",
        tool: { id: intent.tool, version: "1" },
        args: { digest: H("3") },
        timeoutMs: intent.timeoutMs,
        requirements: [intent.requirement],
        preview: { digest: H("4") },
        mediation: { detectedBy: "native" },
        spec: intent.spec,
      } as unknown as EffectProposal));
  const run: ScriptRun = {
    gate,
    context: CONTEXT,
    exec: exec as never,
    budget: {
      admit: (intent) => (budgets.push(intent), Promise.resolve(over.budget ?? ok(undefined))),
    },
    propose,
    mount: "/skills/fmt",
    fence: FENCE,
    environment: { PATH: "/usr/bin:/bin" },
  };
  return { run, point, commands, proposals, budgets };
}
