/**
 * The reference agent's production configuration and `run` (FIX.11a; ADR-404).
 * - **The document.** With no configuration handed in code, the shipped binding's start reads
 *   `reference-agent.json` in the layout's `trust/` once, through the host port's `operatorFile`:
 *   owner-only, at most 65,536 bytes, JSON with no reviver. No path comes from argv or the
 *   environment. Absent, the configuration is handed on unchanged, so T100e's start refusal stands.
 * - **The start.** A document is checked (`checkedConfig`) before any binding is built; then the
 *   production `run` and FIX.11's `productionIdentity` are bound over it.
 * - **The run** builds each launch's inputs from `runs` alone, with no sandbox.
 * - **The model client** (FIX.24; ADR-461) is `sdk`'s own unless `runs` states a reasoning mode or a
 *   request-body bound. Then the route's `wrapper` slot takes `controlledClient`: `model`'s default
 *   client over the same configuration, with those two applied. No scripted client can be bound. A
 *   configured price table is that client's; `createReferenceEngine` binds a configured envelope.
 * It reads nothing itself: the host port reads the document and the installation record.
 */
import { type LiveRuns, contracts, type contractsModel, deployment, model } from "@heniochos/sdk";
import {
  type ReferenceBindings,
  type ReferenceConfig,
  checkedConfig,
  controlsOf,
  resolved,
} from "./engine.js";
import type { HeadlessConfiguration } from "./headless-entry.js";
import { productionIdentity } from "./installation.js";

/** The configuration document's name in `trust/`, and its cap. */
const DOCUMENT = "reference-agent.json";
const DOCUMENT_MAX_BYTES = 65_536;
/** The production run's one placement. */
const PLACEMENT = "exec-reference-agent";
const MEMBERS = ["limits", "workspace", "admission", "capabilities", "tariff"] as const;

const invalid = (path: readonly string[], reason: string) =>
  contracts.err(contracts.refusal("config_invalid", reason, ["config", ...path]));

type Controls = Pick<NonNullable<ReferenceConfig["runs"]>, "reasoning" | "maxRequestBytes">;

/** `client`, each request asking `reasoning`, as it is estimated and as it is sent. */
export const asking = (
  reasoning: NonNullable<Controls["reasoning"]>,
  client: contractsModel.ModelClient,
): contractsModel.ModelClient => ({
  capabilities: (m, options) => client.capabilities(m, options),
  estimate: (request) => client.estimate({ ...request, reasoning }),
  stream: (request, call, options) => client.stream({ ...request, reasoning }, call, options),
});

/** A rendered body's bytes, or undefined for a form whose size is not read. */
function sizeOf(body: unknown): number | undefined {
  if (typeof body === "string") {
    return new TextEncoder().encode(body).byteLength;
  }
  return body instanceof Uint8Array ? body.byteLength : undefined;
}

/**
 * `backend`, its identity kept, refusing `bounds_exceeded` a request whose rendered body is over `max`
 * bytes or of an unread form: the refusal comes before `start`, and nothing is sent.
 */
export function bodyBounded(backend: model.ModelBackend, max: number): model.ModelBackend {
  return {
    identity: backend.identity,
    dialect: backend.dialect,
    headers: backend.headers,
    credentialSlot: backend.credentialSlot,
    knobs: backend.knobs,
    check: (request, knobs) => backend.check(request, knobs),
    async *open(request, context) {
      let refused: contracts.Refusal | undefined;
      const fetch: typeof globalThis.fetch = (input, init) => {
        const size = sizeOf(init?.body);
        if (size !== undefined && size <= max) {
          return context.fetch(input, init);
        }
        const reason = `a request body is at most ${String(max)} bytes, in a form whose size is read`;
        refused = contracts.refusal("bounds_exceeded", reason, ["request", "body"]);
        return Promise.reject(new contracts.RefusedError("reference-agent", refused));
      };
      try {
        for await (const part of backend.open(request, { ...context, fetch })) {
          if (refused) {
            break;
          }
          yield part;
        }
      } catch (e) {
        if (!refused) {
          throw e;
        }
      }
      if (refused) {
        yield { type: "refused", refusal: refused };
      }
    },
  };
}

/** The production run's client: `model`'s default one, its backend bounded and its requests asking as configured. */
export const controlledClient =
  ({ reasoning, maxRequestBytes }: Controls) =>
  (config: model.ModelClientConfig, deps: model.ModelClientDeps): contractsModel.ModelClient => {
    const backend =
      maxRequestBytes === undefined ? config.backend : bodyBounded(config.backend, maxRequestBytes);
    const client = model.createModelClient({ ...config, backend }, deps);
    return reasoning === undefined ? client : asking(reasoning, client);
  };

/**
 * The production `run` over `config.runs`: each launch's limits, its placement over
 * `runs.workspace`, its admission facts from `runs.admission` with the launch's principal and the
 * workspace as its one writable root, and the seams `model` (the configured endpoint,
 * `runs.capabilities` and `runs.prices`, with `controlledClient` where `runs` states a reasoning
 * mode or a request-body bound), `tariff` and `decisions`. Refused `config_invalid` at
 * `["config", "runs"]` with no `runs`, at the member's path for a missing member or an invalid
 * control, and at `["config", "runs", "workspace"]` for a workspace that is not absolute and resolved.
 */
export function productionRun(
  config: ReferenceConfig,
): contracts.Result<LiveRuns["run"], contracts.Refusal> {
  const runs = config.runs;
  if (runs === undefined) {
    return invalid(["runs"], "the production run takes its inputs from the configuration's runs");
  }
  const missing = MEMBERS.find((member) => runs[member] === undefined);
  if (missing !== undefined) {
    return invalid(["runs", missing], "the production run's input is not configured");
  }
  if (!resolved(runs.workspace)) {
    return invalid(["runs", "workspace"], "the run's workspace is an absolute, resolved path");
  }
  const checked = controlsOf(runs);
  if (!checked.ok) {
    return checked;
  }
  const { snapshots, ...controls } = checked.value;
  const isControlled = controls.reasoning !== undefined || controls.maxRequestBytes !== undefined;
  const { limits, workspace, admission, capabilities, tariff } = runs;
  return contracts.ok((launch) => ({
    request: {
      limits,
      placement: { id: PLACEMENT, workspace: [workspace] },
      admission: {
        facts: {
          mode: admission.mode,
          channel: admission.channel,
          principal: launch.principal,
          writableRoots: [workspace],
        },
      },
    },
    seams: {
      model: {
        endpoint: config.model.endpoint,
        capabilities: snapshots?.capabilities ?? capabilities,
        ...(snapshots ? { prices: snapshots.prices } : {}),
        ...(isControlled ? { wrapper: controlledClient(controls) } : {}),
      },
      tariff: () => tariff,
      decisions: {},
    },
  }));
}

/**
 * The configuration the shipped binding starts with: `configuration` itself when the document is
 * absent, else the checked document with its production `run` and identity bound. The layout's and
 * the host port's refusals pass through, as do the check's, the run's and the identity's.
 */
export function configuredStart(
  host: ReferenceBindings["host"],
  configuration: HeadlessConfiguration,
): contracts.Result<HeadlessConfiguration, contracts.Refusal> {
  const layout = deployment.defaultLayout(host.facts());
  if (!layout.ok) {
    return layout;
  }
  const document = host.operatorFile(layout.value, DOCUMENT, DOCUMENT_MAX_BYTES);
  if (!document.ok || document.value === undefined) {
    return document.ok ? contracts.ok(configuration) : document;
  }
  const config = checkedConfig(document.value);
  if (!config.ok) {
    return config;
  }
  const run = productionRun(config.value);
  if (!run.ok) {
    return run;
  }
  const identity = productionIdentity(host, config.value);
  if (!identity.ok) {
    return identity;
  }
  const bindings = { ...configuration.bindings, identity: identity.value, run: run.value };
  return contracts.ok({ config: config.value, bindings });
}
