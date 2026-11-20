// The kit's adoption support (T74 AC1; REQ-SEC-205): the host configuration the kit constructs
// `createAuthority` over, its seams with an in-memory sink, one admitted run, and REQ-SEC-205's
// smallest adopter, which decides each call through the run's decision point and keeps every decision's
// drafts in that sink. It imports only public entry points and the package's test fixtures, so the kit
// takes it over as it is (S1). Every id, digest and path is fictitious.
import { type Refusal, refusal, unwrap } from "@heniochos/contracts";
import type { CapabilityRequirement, Decision } from "@heniochos/contracts/authority";
import type { EventDraft } from "@heniochos/contracts/run";
import {
  type Authority,
  type AuthorityConfig,
  type AuthorityDeps,
  type PolicyLayerInput,
  type RunAuthority,
  createAuthority,
  createDecisionPoint,
  decomposeArgv,
  decomposeCommand,
  execCommands,
} from "@heniochos/authority";
import type { ToolCall } from "@heniochos/testkit";
import {
  BROKER,
  EXEC,
  FACTS,
  ROOTS,
  STORE,
  WORK,
  fakeBackend,
  headerSeam,
  ids,
  operator,
} from "./admission-support.js";
import { CONFIG as POINT, context, cref, effect } from "./decide-support.js";
import { localIdentity } from "./mediator-support.js";

const paths = (include: string[]) => ({ include, except: [] });
/** The adopter's grants: `echo` in the workspace is permitted, and a read under `/fixture/ask/` asks. */
const ECHO = {
  kind: "exec",
  scope: {
    program: "echo",
    commands: [[["echo"]]],
    cwd: paths([`${WORK}/**`]),
    network: "none",
    pty: false,
  },
  mode: "permit",
};
const ASK = { kind: "fs.read", scope: { paths: paths(["/fixture/ask/**"]) }, mode: "ask" };
export const KIT_CONFIG: AuthorityConfig = {
  policies: [operator([ECHO, ASK])] as PolicyLayerInput[],
  roots: ROOTS,
  broker: BROKER,
  operator: {},
};
export type Seam = ReturnType<typeof headerSeam>;
/** The part's seams: the store scope, an id source, the in-memory sink's header and append, and the host's operator-layer binder. */
export const depsOver = (seam: Seam): AuthorityDeps => ({
  store: STORE,
  ids: ids(),
  header: seam.header,
  append: seam.append,
  egress: () => [],
  identity: localIdentity().identity,
});
/** The kit's construction: `createAuthority`, its refusal thrown as a typed `RefusedError`. */
export const construct = (config: AuthorityConfig, deps: AuthorityDeps): Authority =>
  unwrap(createAuthority(config, deps), "authority");

export const isRun = (r: RunAuthority | Refusal): r is RunAuthority => !("code" in r);
/** One run of `config` with `layers`, admitted on the exec placement over a fake backend, with what its sink recorded. */
export async function admitted(
  config: AuthorityConfig = KIT_CONFIG,
  layers: readonly PolicyLayerInput[] = [],
  over: Partial<AuthorityDeps> | ((seam: Seam) => Partial<AuthorityDeps>) = {},
): Promise<{ readonly run: RunAuthority | Refusal; readonly seam: Seam }> {
  const seam = headerSeam();
  const more = typeof over === "function" ? over(seam) : over;
  const r = await construct(config, { ...depsOver(seam), ...more }).admit({
    runId: "run-1",
    facts: FACTS,
    layers,
    placements: [EXEC],
    backend: fakeBackend(),
  });
  return { run: r.ok ? r.value : r.error.refusal, seam };
}

/** An exec requirement for a call given as argv or a command string, in the workspace. */
export const execOf = (
  given: string | readonly string[],
  program = "echo",
): CapabilityRequirement =>
  ({
    kind: "exec",
    scope: {
      program,
      commands: execCommands(
        typeof given === "string" ? decomposeCommand(given) : decomposeArgv(given),
      ),
      cwd: paths([`${WORK}/**`]),
      network: "none",
      pty: false,
    },
  }) as CapabilityRequirement;

/** REQ-SEC-205's smallest adopter: each call decided through the run's decision point, its drafts kept in an in-memory sink. */
export async function smallestAdopter(config: AuthorityConfig = KIT_CONFIG) {
  const { run, seam } = await admitted(config);
  if (!isRun(run)) {
    throw new Error(run.code);
  }
  const commands = new Map<number, string | readonly string[]>();
  const made = unwrap(
    createDecisionPoint(POINT, {
      grants: () => run.view(),
      bound: run.bound,
      requirements: () => cref("9"),
      facts: (e) => ({ command: commands.get(e.effect.ordinal) ?? [] }),
    }),
    "authority",
  );
  const sink: EventDraft[] = [];
  let n = 0;
  /** Decides one call of `requirement`, given as `given`, with argument digest letter `args`. */
  const decide = async (
    requirement: CapabilityRequirement,
    given: string | readonly string[],
    args = "a",
  ): Promise<Decision> => {
    const e = effect([requirement], "observe", (n += 1), {
      argsDigest: `hmac-sha256:${args.repeat(64)}`,
    });
    commands.set(e.effect.ordinal, given);
    const ctx = context();
    const d = await made.point.decide(e, ctx);
    sink.push(...made.drafts(d, e, ctx));
    return d;
  };
  /** The bare loop's hook: an exec call runs only on a permit; an ask or a deny is a typed refusal. */
  const beforeTool = async (call: ToolCall): Promise<ToolCall | Refusal> => {
    if (call.name !== "exec") {
      return call;
    }
    const argv = Array.isArray(call.args.argv) ? (call.args.argv as string[]) : [];
    const d = await decide(execOf(argv, argv[0]), argv);
    if (d.verdict === "permit") {
      return call;
    }
    return refusal(
      d.verdict === "ask" ? "approval_required" : "denied",
      "authority did not permit this call",
    );
  };
  return { run, seam, sink, point: made.point, decide, beforeTool };
}
