/**
 * The onboarding (T95b; D-T93a-2's onboarding half; U2 §3.2; ADR-294 decisions 3 and 6). It starts
 * a run of one of the command tree's `start` leaves, verified or explicitly unverified:
 * - **A verified definition** (the coding definition) asks the answer port for the task's test
 *   argv, as data, and binds it through `bindCodingTask` into the definition's verified task. No
 *   argv is refused there, `config_invalid` at `["config"]`, answered as a value before anything
 *   starts: a verified start never runs unverified.
 * - **An unverified definition** (the conversation definition) is presented to the port as
 *   explicitly unverified, and its start carries no test command.
 * - **The answer reaches the run** as its launch's `verification`, through the entry's `run`
 *   binding, which the onboarding wraps: a launch of a run it started takes that run's
 *   `verification` in place of the bound binding's, and every other launch passes through
 *   unchanged. A coding start never goes out without a test command, which `sdk` would answer
 *   `outcome-unknown`, holding the engine's one live run's slot.
 * The label is the run's own: its terminal record's `verification` member, as the conversation view
 * shows it.
 */
import {
  type LiveRunInputs,
  type LiveRunLaunch,
  type LiveRuns,
  type PublishedDefinition,
  bindCodingTask,
  contracts,
  type contractsEngine,
} from "@heniochos/sdk";
import { type CommandNode, type DefinitionEntry, commandAt } from "./commands.js";

type Verification = NonNullable<LiveRunInputs["request"]["verification"]>;

/** The port the onboarding asks its questions through; the interactive rendering is T110's. */
export interface OnboardingAnswers {
  /**
   * The task's test argv, as data, for the verified definition `entry`; none when the user gives
   * none.
   */
  testArgv(entry: DefinitionEntry): Promise<readonly string[] | undefined>;
  /** Presents the definition `entry` as explicitly unverified, before its run starts. */
  unverified(entry: DefinitionEntry): Promise<void>;
}
/** One onboarded start. */
export interface OnboardingRequest {
  /** The start's operation id, its idempotency key. */
  readonly operationId: string;
  /** The tag of the `start` leaf's definition: `coding` or `conversation` by default. */
  readonly definition: string;
  readonly answers: OnboardingAnswers;
  /**
   * A verified start's test command less its argv, and the task's own fields; none for an
   * unverified one.
   */
  readonly task?: {
    readonly command: Omit<Verification["config"], "argv">;
    readonly fields: Verification["task"];
  };
}
/**
 * A started run and its label: verified, with its bound task contract, or explicitly unverified.
 */
export interface Onboarded {
  readonly run: contracts.RunRef;
  readonly verified: boolean;
  readonly contract?: ReturnType<typeof bindCodingTask>;
}
/** The onboarding of one started engine: the wrapped `run` binding and the onboarding call. */
export interface Onboarding {
  /**
   * The entry's `run` binding, wrapped: an onboarded run's launch takes its onboarding's
   * `verification`.
   */
  readonly run: (launch: LiveRunLaunch) => LiveRunInputs;
  /** Onboards one start of a `start` leaf over `session`. */
  readonly onboard: (
    session: contractsEngine.EngineClient,
    request: OnboardingRequest,
  ) => Promise<contracts.Result<Onboarded, contracts.Refusal>>;
}

/** `build`'s value, or the refusal a part's check throws, as a value. */
function attempt<T>(build: () => T): contracts.Result<T, contracts.Refusal> {
  try {
    return contracts.ok(build());
  } catch (e) {
    if (e instanceof contracts.RefusedError) {
      return contracts.err(e.refusal);
    }
    throw e;
  }
}
/** A start's reply as its run, or the engine's refusal: every class but `success` carries one. */
function startedRun(
  reply: contractsEngine.EngineReply<unknown>,
): contracts.Result<contracts.RunRef, contracts.Refusal> {
  if (reply.kind === "error") {
    return contracts.err(contracts.refusal(reply.error.data.code, reply.error.message));
  }
  // `runs/start`'s result is the engine's mutation result, its receipt's result the started run.
  const result = reply.value as contractsEngine.EngineMutationResult;
  if (result.class !== "success") {
    return contracts.err(result.refusal);
  }
  return contracts.ok((result.receipt.result as { readonly run: contracts.RunRef }).run);
}

/**
 * The onboarding over `commands`' `start` leaves and the shipped `definitions`, wrapping the
 * entry's `bound` run binding. An onboarded start is known by its operation id while its
 * `runs/start` is in flight, and its run by id from its launch on, so a resume of that run in the
 * same engine gets the same `verification`, or none.
 */
export function createOnboarding(
  commands: CommandNode,
  definitions: Readonly<Record<string, PublishedDefinition>>,
  bound: LiveRuns["run"],
): Onboarding {
  const starting = new Map<string, Verification | null>();
  const runs = new Map<string, Verification | null>();

  const run = (launch: LiveRunLaunch): LiveRunInputs => {
    const inputs = bound(launch);
    const operation = launch.operation?.id;
    if (operation !== undefined && starting.has(operation)) {
      runs.set(launch.run.run, starting.get(operation) ?? null);
    }
    if (!runs.has(launch.run.run)) {
      return inputs;
    }
    const verification = runs.get(launch.run.run);
    const { verification: _bound, ...request } = inputs.request;
    return { ...inputs, request: verification ? { ...request, verification } : request };
  };

  async function onboard(
    session: contractsEngine.EngineClient,
    request: OnboardingRequest,
  ): Promise<contracts.Result<Onboarded, contracts.Refusal>> {
    const entry = commandAt(commands, ["start", request.definition])?.entry;
    const definition = definitions[request.definition];
    if (entry === undefined || definition === undefined) {
      const reason = "no start leaf names this definition";
      return contracts.err(contracts.refusal("not_found", reason, ["definition"]));
    }
    let verification: Verification | null = null;
    let contract: Onboarded["contract"];
    if (entry.verified) {
      const argv = await request.answers.testArgv(entry);
      const { task } = request;
      const config = argv && task ? { ...task.command, argv: [...argv] } : undefined;
      // A missing configuration is refused at ["config"] before the fields are read.
      const binding = attempt(() => bindCodingTask(definition, config, task?.fields as never));
      if (!binding.ok) {
        return binding;
      }
      contract = binding.value;
      verification = { config: config as Verification["config"], task: task?.fields as never };
    } else {
      await request.answers.unverified(entry);
    }

    starting.set(request.operationId, verification);
    try {
      const definitionRef = { tag: request.definition };
      const reply = await session.runs.start({
        operationId: request.operationId,
        definition: definitionRef,
      } as never);
      const started = startedRun(reply);
      return started.ok
        ? contracts.ok({
            run: started.value,
            verified: entry.verified,
            ...(contract ? { contract } : {}),
          })
        : started;
    } finally {
      starting.delete(request.operationId);
    }
  }

  return Object.freeze({ run, onboard });
}
