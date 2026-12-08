/**
 * A composed run's views (T94n.6a; ADR-356; REQ-RUN-442, REQ-KRN-417, REQ-DX-152; D-T52-7, D-T54-4):
 * `effects`' `inspect` with `context`'s transcript and handle-table folds, and each model call's
 * strict check up to the position asked. The check is `tools`' `checkStrictEcho` over the surface the
 * request was sent under (`lastSurface` over the run's records before it) against the call's recorded
 * echo, with the surface's tools narrowed to the request's `allowedTools` when its stored assembly
 * names them, so a summariser call, which allows no tool, reads `consistent`. The warning is derived
 * from the two records, never a field of its own. It is assembly code: it reads the run's own stream
 * and its stored assemblies through the deps given, appends nothing and acts on nothing.
 */
import {
  type CallOptions,
  type EventEnvelope,
  type EventSeq,
  type Refusal,
  type Result,
  type RunRef,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { ModelCallRequestedBodyV2 } from "@heniochos/contracts/model";
import { HANDLE_TABLE, TRANSCRIPT } from "@heniochos/context";
import { type InspectDeps, type RunView, inspect } from "@heniochos/effects/replay";
import { type StrictEchoCheck, checkStrictEcho, lastSurface } from "@heniochos/tools";

/** `inspect`'s view of a composed run, with each model call's strict check up to its position. */
export interface ComposedRunView extends RunView {
  readonly strict: readonly {
    readonly call: number;
    readonly attempt: number;
    /** The position of the call's `model.call.requested`. */
    readonly at: number;
    readonly state: StrictEchoCheck["state"];
    readonly warnings: StrictEchoCheck["warnings"];
  }[];
}

/** The tools a stored assembly allows (surface names), or `undefined` when it names none. */
async function allowedOf(
  content: NonNullable<InspectDeps["content"]>,
  body: Partial<Pick<ModelCallRequestedBodyV2, "assembly">>,
  options: CallOptions,
): Promise<Result<readonly string[] | undefined, Refusal>> {
  if (!body.assembly) {
    // A revision-1 record has no stored assembly: its check reads the surface unnarrowed.
    return ok(undefined);
  }
  const read = await content(body.assembly, options);
  try {
    if (read.state === "ok") {
      const artifact = JSON.parse(new TextDecoder().decode(read.bytes)) as {
        allowedTools?: readonly string[];
      };
      return ok(artifact.allowedTools);
    }
  } catch {
    // A stored assembly is canonical JSON by construction; anything else is refused below.
  }
  return err(
    refusal("request_unreadable", "a recorded request's stored assembly does not read back"),
  );
}

/**
 * The composed run `run` at position `options.at` (default: its head), as `inspect` shows it with the
 * transcript and handle-table folds, plus each model call's strict check. `content` is required: the
 * strict check reads each request's stored assembly through it, whatever `options.content` asks.
 */
export async function inspectComposedRun(
  deps: Omit<InspectDeps, "projections" | "content"> & {
    readonly content: NonNullable<InspectDeps["content"]>;
  },
  run: RunRef,
  options: CallOptions & { readonly at?: number; readonly content?: boolean } = {},
): Promise<Result<ComposedRunView, Refusal>> {
  const view = await inspect(
    { ...deps, projections: { transcript: TRANSCRIPT, handles: HANDLE_TABLE } },
    run,
    options,
  );
  if (!view.ok) {
    return view;
  }
  const events: EventEnvelope[] = [];
  for await (const e of deps.reader.events(run, {
    until: view.value.at as EventSeq,
    ...(options.signal ? { signal: options.signal } : {}),
  })) {
    events.push(e);
  }
  const strict: ComposedRunView["strict"][number][] = [];
  // The surface each request was sent under, read forward from the last request's (one pass).
  let surface: ReturnType<typeof lastSurface>;
  let from = 0;
  for (const [i, e] of events.entries()) {
    if (e.kind !== "model.call.requested") {
      continue;
    }
    surface = lastSurface(events.slice(from, i)) ?? surface;
    from = i;
    const body = e.payload as ModelCallRequestedBodyV2;
    const allowed = await allowedOf(deps.content, body, options);
    if (!allowed.ok) {
      return allowed;
    }
    const tools = (surface?.tools ?? []).filter(
      (t) => allowed.value?.includes(t.surfaceName) ?? true,
    );
    const check = checkStrictEcho({ tools }, body.strict);
    strict.push({ call: body.call, attempt: body.attempt, at: e.seq, ...check });
  }
  return ok({ ...view.value, strict });
}
