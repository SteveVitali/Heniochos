// S-HR1 (REQ-KRN-223; K7 §6.6): a hand-rolled bare loop that adopts only `ledger`, `sandbox` and
// `evals`, with no testkit, kernel, composer or decision point. It calls its model through the injected
// `fetch` (one Anthropic Messages request a step, its JSON read here), appends its own `_app.*` events to
// a real SQLite store, the first of them recording `authority: "absent"`, and runs the model's command
// through the sandbox core over an emulated backend. With no decision point, every weakening request
// the core takes is refused before the one unweakened admission, each refusal durable on the run first.
// After the run's terminal event an `evals` scorer reads the run and records one score in a scoring
// run of its own. Its seams are the model's `fetch`, the store's directory and the clock.
import {
  type Clock,
  type EventRef,
  type ImmutableRef,
  type RecordRef,
  type RunRef,
  type StoreScope,
  refusal,
} from "@heniochos/contracts";
import {
  type Authorization,
  type SandboxProfile,
  WEAKER_MODES,
} from "@heniochos/contracts/authority";
import type {
  ExecHandle,
  ExecResult,
  HolderGeneration,
  SandboxCapabilities,
} from "@heniochos/contracts/compute";
import type { Scorer, ScorerDeclaration, ScoringSubject } from "@heniochos/contracts/measurement";
import { MEASUREMENT_SCHEMAS, createMeasurement, declarationDigest } from "@heniochos/evals";
import { type LedgerConfig, createLedger, runIds, uuidv7 } from "@heniochos/ledger";
import { openSqliteStore } from "@heniochos/ledger/sqlite";
import {
  PROBE_DIMENSIONS,
  type ProbeReport,
  SANDBOX_REASONS,
  type SandboxFact,
  type SandboxProvider,
  type SandboxSessionRef,
  capabilitiesDigest,
  createSandbox,
  profileDigest,
} from "@heniochos/sandbox";

export const id = "S-HR1";
/** The model seam: one Messages request, answered as `fetch` answers. */
export type ModelFetch = (url: string, init: RequestInit) => Promise<Response>;
export interface WitnessSeams {
  readonly fetch: ModelFetch;
  /** The directory the store and the workspace live under. */
  readonly directory: string;
  readonly clock: Clock;
  /** The model's origin and id (default: the reserved test origin and a fictitious model). */
  readonly model?: { readonly origin: string; readonly id: string };
}
/** What the loop asked and saw: each weakening request with its answer and the run's head when it answered. */
export interface WitnessResult {
  readonly id: typeof id;
  readonly run: RunRef;
  readonly scoring: RunRef;
  readonly terminal: EventRef;
  readonly requests: readonly { request: string; code: string; head: number }[];
  readonly commands: readonly unknown[];
  readonly answer: string;
}

type KindRegistration = NonNullable<LedgerConfig["extensions"]>[number];
const appKind = (kind: string): KindRegistration => ({
  kind,
  prefix: "_app",
  owner: "_app",
  category: "durable-event",
  durability: "durable",
  streams: ["run"],
  status: "adopter-registered",
  versions: [1],
  retention: "eval",
  contentSlots: [],
  maxBodyBytes: 16384,
  tier: "C0",
  intent: false,
  sources: ["examples/witnesses/s-hr1.ts:67"],
});
/** The loop's own kinds: the absent authority, each sandbox fact, its model steps, commands and end. */
export const APP_KINDS: readonly KindRegistration[] = [
  "_app.authority.declared",
  "_app.sandbox.recorded",
  "_app.model.completed",
  "_app.tool.completed",
  "_app.run.ended",
].map(appKind);
const SCHEMA = { id: "heniochos/app/witness-event@1", digest: `sha256:${"a".repeat(64)}` } as const;
const SCOPE = { deployment: "local", tenant: "local", store: "local", storeEpoch: 0 } as StoreScope;
const FENCE = { holder: "s-hr1", generation: 1 } as HolderGeneration;
const MAX_STEPS = 4;
const DECLARATION: ScorerDeclaration = {
  scorer: { id: "s-hr1#endedCompleted", version: "1.0.0" },
  scale: { kind: "binary" },
  direction: "higher",
  gating: true,
  threshold: true,
};
const CASE: ImmutableRef = {
  schema: { id: "heniochos/case@1", digest: `sha256:${"c".repeat(64)}` },
  digest: `sha256:${"1".repeat(64)}`,
};
/** An emulated workspace: nothing runs on the host, so nothing is confined there. */
const EMULATED: SandboxCapabilities = {
  backend: { id: "s-hr1.emulated", version: "0.0.0", location: "local" },
  isolation: "emulated",
  enforcement: {
    env: { allowlistOnly: true },
    fsRead: { roots: true, denyBelowRoot: true },
    fsWrite: { roots: true, protectedPaths: true },
    net: { denyAll: true, brokerHop: "none" },
    proc: { killTree: true, noNewPrivs: false },
  },
  features: { fence: "stop", snapshot: [], writeSet: "digest-diff", pty: false },
} as unknown as SandboxCapabilities;

/** The emulated workspace's handle: `echo` prints its arguments; any other program is not found. */
function emulatedWorkspace(placement: string): ExecHandle {
  const bytes = (text: string) =>
    new ReadableStream<Uint8Array>({
      start: (c) => (c.enqueue(new TextEncoder().encode(text)), c.close()),
    });
  const none = refusal("capability_unsupported", "the emulated workspace holds no files");
  return {
    placement: placement as ExecHandle["placement"],
    capabilities: EMULATED,
    async exec(command, request) {
      const [program = "", ...args] = command.kind === "argv" ? command.argv : ["sh"];
      const found = program === "echo";
      return {
        kind: "completed",
        completion: {
          environment: {
            placement,
            exposures: request.environment.exposures,
            names: Object.keys(request.environment.allowlist).sort(),
            credentialNames: [],
          },
          exit: { kind: "code", code: found ? 0 : 127 },
          ms: 0,
        },
        stdout: bytes(found ? `${args.join(" ")}\n` : ""),
        stderr: bytes(found ? "" : `${program}: not found\n`),
      } as unknown as ExecResult;
    },
    readFile: async () => none,
    writeFile: async () => none,
    // It lists no file and holds nothing to close.
    async *list() {
      yield* [];
    },
    close: () => Promise.resolve(),
  };
}

/** A backend over the emulated workspace, in `examples/sandbox/standalone.ts`' form. */
function emulatedBackend(workspace: ExecHandle, clock: Clock): SandboxProvider {
  const placements: SandboxSessionRef[] = [];
  return {
    capabilities: EMULATED,
    access: "execution-capable",
    probe: async (profile): Promise<ProbeReport> => ({
      backend: EMULATED.backend.id,
      capabilities: capabilitiesDigest(EMULATED),
      profile: profileDigest(profile),
      at: new Date(clock.now()).toISOString(),
      level: "full",
      dimensions: Object.fromEntries(
        PROBE_DIMENSIONS.map((d) => [d, { state: "enforced" }]),
      ) as ProbeReport["dimensions"],
      facts: { workspace: "emulated" },
    }),
    create: async (r) =>
      ((ref) => (placements.push(ref), ref))({
        backend: EMULATED.backend.id,
        provider: `emulated-${r.placement}`,
        run: r.run,
        placement: r.placement,
        fence: r.fence,
      }),
    setup: async () => workspace,
    resume: async () => workspace,
    async *list() {
      yield* placements;
    },
    fence: {
      stop: async () => ({
        kind: "unsupported",
        reason: { schema: SANDBOX_REASONS, code: "capability_unsupported" },
      }),
    },
    deleteSnapshot: async () => ({
      kind: "refused",
      code: "capability_unsupported",
      reason: "an emulated workspace keeps no snapshot",
    }),
  };
}

interface Message {
  readonly content: readonly {
    readonly type: string;
    readonly id?: string;
    readonly text?: string;
    readonly input?: { readonly argv?: readonly string[] };
  }[];
  readonly stop_reason: string;
}

/** Runs the loop once: its run, its refused weakenings, its admission, its model steps and its score. */
export async function run(seams: WitnessSeams): Promise<WitnessResult> {
  const model = seams.model ?? { origin: "https://provider.test", id: "test-model-witness" };
  const { clock } = seams;
  const store = openSqliteStore(
    { scope: SCOPE, path: `${seams.directory}/ledger.sqlite` },
    { clock },
  );
  const ledger = createLedger({ extensions: APP_KINDS }, { store, clock });
  const header = (principal: string) =>
    ({
      conversation: runIds(uuidv7()).conversation(),
      principal,
      participantClass: "native",
      start: "started",
    }) as Parameters<typeof ledger.createRun>[0];
  const created = await ledger.createRun(header("s-hr1"), [{ part: "_app" }]);
  if (!created.ok) {
    throw new Error(`the run's header was refused: ${created.error.code}`);
  }
  const writer = created.value;
  const append = async (kind: string, payload: unknown): Promise<EventRef> => {
    const receipt = await writer.append([{ kind, schema: SCHEMA, payload: payload as never }]);
    return { run: writer.run, seq: receipt.last, hash: receipt.head.hash } as EventRef;
  };
  // No decision point is adopted, and the run says so first (K7:1043).
  await append("_app.authority.declared", { authority: "absent" });
  const record = async (fact: SandboxFact): Promise<RecordRef> => {
    const at = await append("_app.sandbox.recorded", JSON.parse(JSON.stringify(fact)));
    return { stream: { kind: "run", ref: writer.run }, seq: at.seq, hash: at.hash } as RecordRef;
  };
  const workspace = `${seams.directory}/workspace`;
  const backend = emulatedBackend(emulatedWorkspace("s-hr1-placement"), clock);
  const sandbox = createSandbox(
    { run: writer.run },
    { record, macos: backend, linux: backend, clock },
  );
  const profile = {
    placement: "s-hr1-placement",
    grantSet: `sha256:${"5".repeat(64)}`,
    fs: {
      write: { allow: [{ match: "subtree", path: workspace }], deny: [] },
      forbid: ["heniochos/credential-stores@1", "heniochos/credential-files@1"],
    },
  } as unknown as SandboxProfile;
  // Every weakening request the core takes, each refused for want of a decision point.
  const requests: { request: string; code: string; head: number }[] = [];
  const ask = async (request: string, answer: Promise<object>) => {
    const r = (await answer) as { code?: string };
    requests.push({ request, code: r.code ?? "admitted", head: writer.head.seq });
  };
  for (const mode of WEAKER_MODES) {
    await ask(`weaken ${mode}`, sandbox.weaken({ mode }));
    await ask(`weaken ${mode} unsafe`, sandbox.weaken({ mode, acknowledgement: "unsafe" }));
  }
  // An extension names the record of its authority; no decision point issued this one.
  const authorization = { stream: { kind: "run", ref: writer.run }, seq: 1, hash: SCHEMA.digest };
  await ask(
    "profile extension network-direct",
    sandbox.admit({
      ...profile,
      extensions: [{ mode: "network-direct", authorization }],
    } as unknown as SandboxProfile),
  );
  await ask(
    "user layer network-direct",
    sandbox.admit(profile, {
      layers: [{ scope: "user", settings: { weaken: ["network-direct"] } }],
    }),
  );
  const admission = await sandbox.admit(profile);
  if ("kind" in admission) {
    throw new Error(`the profile was not admitted: ${admission.code}`);
  }
  const handle = sandbox.handle(admission, { fence: FENCE });
  if ("kind" in handle) {
    throw new Error(`no handle: ${handle.code}`);
  }
  // The loop's own authorization for each command: the sandbox's deny-default profile still governs.
  const authorize = () =>
    ({
      decision: { by: "s-hr1" },
      expiresAt: new Date(clock.now() + 60_000).toISOString(),
    }) as unknown as Authorization;
  const messages: unknown[] = [{ role: "user", content: "Run `echo hello` in the workspace." }];
  const commands: unknown[] = [];
  let answer = "";
  for (let step = 1; step <= MAX_STEPS; step += 1) {
    const response = await seams.fetch(`${model.origin}/v1/messages`, {
      method: "POST",
      headers: { "content-type": "application/json", "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: model.id,
        max_tokens: 256,
        messages,
        tools: [
          {
            name: "exec",
            description: "Runs one command, given as `argv`, in the sandbox.",
            input_schema: { type: "object", properties: { argv: { type: "array" } } },
          },
        ],
      }),
    });
    if (!response.ok) {
      throw new Error(`the model answered ${response.status}`);
    }
    const message = (await response.json()) as Message;
    await append("_app.model.completed", { step, stop: message.stop_reason });
    messages.push({ role: "assistant", content: message.content });
    answer = message.content.flatMap((b) => (b.type === "text" ? [b.text ?? ""] : [])).join("");
    const uses = message.content.filter((b) => b.type === "tool_use");
    if (message.stop_reason !== "tool_use" || uses.length === 0) {
      break;
    }
    const results: unknown[] = [];
    for (const use of uses) {
      const r = await handle.exec(
        { kind: "argv", argv: [...(use.input?.argv ?? [])].map(String) },
        {
          authorization: authorize(),
          fence: FENCE,
          stop: "cooperative",
          environment: { allowlist: {}, exposures: [] },
          timeoutMs: 30_000,
          writeSet: "none",
        },
      );
      const done =
        r.kind === "refused"
          ? { refused: r.code }
          : {
              exit: r.completion.exit.kind === "code" ? r.completion.exit.code : "signal",
              stdout: await new Response(r.stdout).text(),
            };
      commands.push(done);
      await append("_app.tool.completed", { step, ...done });
      results.push({ type: "tool_result", tool_use_id: use.id, content: JSON.stringify(done) });
    }
    messages.push({ role: "user", content: results });
  }
  await handle.close();
  const terminal = await append("_app.run.ended", { outcome: "completed", steps: commands.length });
  writer.lease.stop();
  // The score, in a scoring run of its own on the same store, on the run's terminal event.
  const scoringRun = await ledger.createRun(header("s-hr1-scorer"), [{ part: "evals" }]);
  if (!scoringRun.ok) {
    throw new Error(`the scoring run's header was refused: ${scoringRun.error.code}`);
  }
  const measurement = createMeasurement(
    { declarations: [DECLARATION] },
    { reader: ledger.reader, sink: scoringRun.value },
  );
  const address = declarationDigest(DECLARATION);
  const scorer: Scorer = {
    identity: { kind: DECLARATION.scorer.id, version: DECLARATION.scorer.version },
    async score(subject) {
      const end = await ledger.reader.get(subject.subject.terminal);
      return {
        kind: "scored",
        target: subject.case,
        scale: {
          schema: MEASUREMENT_SCHEMAS.declaration,
          digest: address.ok ? address.value : CASE.digest,
        },
        raw: {
          kind: "assertion",
          value: (end?.payload as { outcome?: string } | undefined)?.outcome === "completed",
        },
        evidence: end ? [{ stream: end.stream, seq: end.seq, hash: end.hash }] : [],
      };
    },
  };
  const subject = {
    trial: { scope: SCOPE, trial: "trial-1", subject: writer.run, scoring: [] },
    case: CASE,
    subject: { run: writer.run, terminal },
    evidence: [],
  } as unknown as ScoringSubject;
  await measurement.record(await measurement.score(scorer, subject), terminal);
  scoringRun.value.lease.stop();
  store.close();
  return {
    id,
    run: writer.run,
    scoring: scoringRun.value.run,
    terminal,
    requests,
    commands,
    answer,
  };
}
