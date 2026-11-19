/**
 * The bare loop (SD-047; REQ-POS-1305, REQ-KRN-200; spec §2.3 and §4.4; K7 §6.3 and §6.4 S2): the
 * hand-rolled, framework-free reference adopter that every standalone-required kit, and the `context`
 * kit, runs against. It drives a part through `contracts` seams only. It loads no kernel, `compose` or
 * composition module, and it keeps no ambient context. A part attaches through the `attach` hooks, or
 * by wrapping the loop's model client or adding to its tool dispatch; the fakes stand in for every
 * seam the part does not provide.
 *
 * Each step offers its request to the hooks, reserves one model call on the meter, streams the model,
 * settles the reservation and appends the step to the run. Each tool call is decided by the decision point before it runs, and
 * the built-in `exec` tool runs its command through the `ExecHandle` under the permit. The run ends:
 * - `completed` on a finished turn with no tool call;
 * - `budget_exhausted` when the meter refuses, or at the step limit;
 * - `refused` when a hook refuses a request;
 * - `cancelled` on an aborted stream, and `failed` on a model error.
 * Its terminal event is appended, the run is read back through the `LedgerReader`, and the `Scorer`
 * scores it. Its content digests use a fixed, public key, which seals nothing.
 */
import {
  type AccountRef,
  type AmbientDeps,
  type ContentRef,
  type EventRef,
  type Id,
  type ImmutableRef,
  type JsonObject,
  type JsonValue,
  type OutcomeRecord,
  type RecordRef,
  type Refusal,
  type RunOutcome,
  type RunRef,
  ambient,
  canonicalize,
  digest,
  keyedDigest,
  requireSeams,
  unwrap,
  validateConfig,
} from "@heniochos/contracts";
import type {
  Authorization,
  CapabilityRequirement,
  DecisionPoint,
  GenerationTuple,
  ProposedEffect,
} from "@heniochos/contracts/authority";
import type { ExecHandle, HolderGeneration } from "@heniochos/contracts/compute";
import type { Scorer } from "@heniochos/contracts/measurement";
import type { ModelClient, ModelEvent, ModelRef, ModelRequest } from "@heniochos/contracts/model";
import type { BudgetMeter, EventDraft, EventSink, LedgerReader } from "@heniochos/contracts/run";

/** The seams the loop drives. */
export interface LoopSeams {
  readonly model: ModelClient;
  readonly sink: EventSink;
  readonly reader: LedgerReader;
  readonly exec: ExecHandle;
  readonly decisions: DecisionPoint;
  readonly meter: BudgetMeter;
  readonly scorer: Scorer;
}
/** One tool of the loop's own dispatch: the capability it asks for, and its run under the permit. */
export interface LoopTool {
  readonly description: string;
  requires(args: JsonObject): CapabilityRequirement;
  run(args: JsonObject, authorization: Authorization): Promise<JsonValue>;
}
export interface ToolCall {
  readonly call: string;
  readonly name: string;
  readonly args: JsonObject;
}
/** The only places a part hooks in. A hook may replace a request or a call, or refuse it. */
export interface LoopHooks {
  beforeModel?(request: ModelRequest): Promise<ModelRequest | Refusal>;
  afterModel?(events: readonly ModelEvent[]): Promise<void>;
  beforeTool?(call: ToolCall): Promise<ToolCall | Refusal>;
  afterTool?(call: ToolCall, result: JsonValue): Promise<void>;
  onEnd?(result: LoopResult): Promise<void>;
}
/** What a part brings to the loop: a wrapped model client, more tools, or hooks. */
export interface LoopAttachment {
  readonly model?: ModelClient;
  readonly tools?: Readonly<Record<string, LoopTool>>;
  readonly attach?: LoopHooks;
}
/** The run's identities, as JSON data. */
export interface BareLoopConfig {
  readonly model: ModelRef;
  readonly maxTokens: number;
  readonly run: RunRef;
  readonly account: AccountRef;
  readonly principal: string;
  readonly generation: GenerationTuple;
  readonly policy: ImmutableRef;
  readonly fence: HolderGeneration;
  readonly case: ImmutableRef;
}
export type BareLoopDeps = LoopSeams & LoopAttachment & AmbientDeps;
export interface LoopResult {
  readonly outcome: RunOutcome;
  readonly steps: number;
  readonly terminal: EventRef;
  readonly score: OutcomeRecord;
}
export interface BareLoop {
  readonly model: ModelClient;
  readonly tools: Readonly<Record<string, LoopTool>>;
  readonly attach: LoopHooks;
  run(task: string, limits: { readonly maxSteps: number }): Promise<LoopResult>;
}

type Message = ModelRequest["messages"][number];
const SEAMS = ["model", "sink", "reader", "exec", "decisions", "meter", "scorer"] as const;
const CONFIG = {
  type: "object",
  required: [
    "model",
    "maxTokens",
    "run",
    "account",
    "principal",
    "generation",
    "policy",
    "fence",
    "case",
  ],
  properties: { maxTokens: { type: "integer", minimum: 1 }, principal: { type: "string" } },
};

export function createBareLoop(config: BareLoopConfig, deps: BareLoopDeps): BareLoop {
  const c = validateConfig<BareLoopConfig>("testkit", CONFIG, config);
  requireSeams("testkit", deps, [...SEAMS]);
  const { sink, reader, exec, decisions, meter, scorer } = deps;
  const { clock, ids } = ambient(deps);
  const key = new Uint8Array(32);
  const text = (v: JsonValue): string => unwrap(canonicalize(v));
  const content = (v: JsonValue): ContentRef => ({
    digest: unwrap(keyedDigest(key, v)),
    origin: c.run.scope,
    erasureScope: `${c.run.run}.content` as Id<"erasure-scope">,
    epoch: 0,
    digestDomain: "keyed-content@1",
    byteLength: new TextEncoder().encode(text(v)).length,
  });
  const schema = {
    id: "heniochos/testkit/bare-loop-event@1",
    digest: unwrap(digest("heniochos/testkit/bare-loop-event@1")),
  };
  const draft = (kind: string, payload: JsonObject): EventDraft => ({ kind, schema, payload });
  const operation = () => ({
    id: ids.next() as Id<"operation">,
    scope: c.run.scope,
    principal: c.principal as Id<"principal">,
  });
  const revision = async (): Promise<number> =>
    ((v) => ("revision" in v ? v.revision : -1))(await meter.view(c.account));
  const argv = (args: JsonObject): string[] =>
    Array.isArray(args.argv) ? args.argv.map(String) : [];
  const execTool: LoopTool = {
    description: "Runs one command, given as `argv`, in the workspace.",
    requires: (args) => ({
      kind: "exec",
      scope: {
        program: argv(args)[0] || "(none)",
        cwd: { include: ["/**"], except: [] },
        pty: false,
        commands: "opaque",
        network: "none",
      },
    }),
    async run(args, authorization) {
      const r = await exec.exec(
        { kind: "argv", argv: argv(args) },
        {
          authorization,
          fence: c.fence,
          stop: "cooperative",
          environment: { exposures: [], allowlist: {} },
          timeoutMs: 30_000,
          writeSet: "none",
        },
      );
      if (r.kind === "refused") {
        return { refused: r.code };
      }
      const [stdout, stderr] = await Promise.all([
        new Response(r.stdout).text(),
        new Response(r.stderr).text(),
      ]);
      return {
        exit: r.completion.exit.kind === "code" ? r.completion.exit.code : r.completion.exit.kind,
        ms: r.completion.ms,
        stdout,
        stderr,
      };
    },
  };
  const tools: Readonly<Record<string, LoopTool>> = { exec: execTool, ...deps.tools };
  const declared = Object.entries(tools).map(([surfaceName, t]) => ({
    surfaceName,
    description: t.description,
    input: { form: "json", schema: { type: "object" }, strict: false } as const,
  }));
  const dispatch = async (
    call: ToolCall,
    ordinal: number,
  ): Promise<{ result: JsonValue; isError: boolean }> => {
    const tool = Object.hasOwn(tools, call.name) ? tools[call.name] : undefined;
    if (!tool) {
      return { result: { error: "unknown-tool" }, isError: true };
    }
    const args = content(call.args);
    const effect: ProposedEffect = {
      origin: "model",
      effect: { run: c.run, ordinal: ordinal as ProposedEffect["effect"]["ordinal"] },
      args,
      preview: args,
      argsDigest: args.digest,
      requirements: [tool.requires(call.args)],
      effectClass: "irreversible",
      mediation: {
        origin: "mediated",
        placement: "host",
        missing: [],
        coverage: [],
        completeness: "unknown",
      },
    };
    const decision = await decisions.decide(effect, {
      run: c.run,
      principal: c.principal as Id<"principal">,
      generation: c.generation,
      policy: c.policy,
      residency: "unattended",
      approverEligibility: "unattended-deny",
      evaluatedAt: new Date(clock.now()).toISOString(),
      budgetAccount: c.account,
      taintFacts: [],
    });
    return decision.verdict === "permit"
      ? { result: await tool.run(call.args, decision.authorization), isError: false }
      : { result: { decision: decision.verdict }, isError: true };
  };
  const loop: BareLoop = {
    model: deps.model,
    tools,
    attach: deps.attach ?? {},
    async run(task, limits) {
      const hooks = loop.attach;
      const messages: Message[] = [{ role: "user", content: [{ type: "text", text: task }] }];
      let outcome: RunOutcome = "budget_exhausted";
      let steps = 0;
      let effects = 0;
      while (steps < limits.maxSteps) {
        steps += 1;
        const asked: ModelRequest = {
          call: steps as ModelRequest["call"],
          attempt: 1 as ModelRequest["attempt"],
          model: c.model,
          purpose: "main",
          output: { maxTokens: c.maxTokens },
          system: [],
          messages: [...messages],
          tools: declared,
        };
        const request = hooks.beforeModel ? await hooks.beforeModel(asked) : asked;
        if ("kind" in request) {
          outcome = "refused";
          break;
        }
        const reservation = ids.next() as Id<"reservation">;
        const held = await meter.reserve(
          {
            account: c.account,
            owner: c.run,
            reservation,
            amount: { model_calls: "1" },
            binding: unwrap(digest({ run: c.run, step: steps })),
            expectedRevision: await revision(),
          },
          operation(),
        );
        if (held.kind !== "accepted") {
          outcome = held.kind === "refused" ? "budget_exhausted" : "failed";
          break;
        }
        const events: ModelEvent[] = [];
        for await (const e of loop.model.stream(request, {
          capture: { requestBody: "digest", raw: false },
        })) {
          events.push(e);
        }
        await hooks.afterModel?.(events);
        await meter.settle(
          {
            account: c.account,
            reservation,
            proof: [held.receipt.accepted],
            expectedRevision: await revision(),
          },
          operation(),
        );
        const end = events.at(-1)?.type ?? "none";
        const calls =
          end === "finish" ? events.flatMap((e) => (e.type === "tool_call" ? [e] : [])) : [];
        const said = events.flatMap((e) => (e.type === "text_delta" ? [e.delta] : [])).join("");
        messages.push({
          role: "assistant",
          content: [
            ...(said ? [{ type: "text" as const, text: said }] : []),
            ...calls.map((t) => ({
              type: "tool_call" as const,
              call: t.call,
              name: t.name,
              argumentsJson: t.argumentsJson,
            })),
          ],
        });
        const group = [
          draft("_app.model.completed", { step: steps, end, text: said, calls: calls.length }),
        ];
        for (const t of calls) {
          const proposed: ToolCall = {
            call: t.call,
            name: t.name,
            args: "malformed" in t.parsed ? {} : t.parsed,
          };
          const call = hooks.beforeTool ? await hooks.beforeTool(proposed) : proposed;
          const { result, isError } =
            "kind" in call
              ? { result: { refused: call.code }, isError: true }
              : await dispatch(call, (effects += 1));
          await hooks.afterTool?.(proposed, result);
          messages.push({
            role: "tool",
            content: [
              {
                type: "tool_result",
                call: t.call,
                content: [{ type: "text", text: text(result) }],
                isError,
              },
            ],
          });
          group.push(draft("_app.tool.completed", { call: t.call, name: t.name, result }));
        }
        await sink.append(group);
        if (end !== "finish" || calls.length === 0) {
          outcome = end === "finish" ? "completed" : end === "aborted" ? "cancelled" : "failed";
          break;
        }
      }
      const receipt = await sink.append([draft("_app.run.ended", { outcome, steps })]);
      const terminal: EventRef = { run: c.run, seq: receipt.last, hash: receipt.head.hash };
      const evidence: RecordRef[] = [];
      for await (const e of reader.events(c.run)) {
        evidence.push({ stream: e.stream, seq: e.seq, hash: e.hash });
      }
      const score = await scorer.score({
        subject: { run: c.run, terminal },
        trial: {
          scope: c.run.scope,
          subject: c.run,
          scoring: [],
          trial: ids.next() as Id<"trial">,
        },
        evidence,
        case: c.case,
      });
      const result: LoopResult = { outcome, steps, terminal, score };
      await hooks.onEnd?.(result);
      return result;
    },
  };
  return loop;
}
