/**
 * The `model` and `egress` fields' model route (D-T59-5's brokered-handle clause; REQ-SEC-440; T94b
 * ruling 0, item 3; ADR-299). The model route's placement loads the Anthropic Messages preset, narrowed
 * by no layer here, and a placement with no loaded policy has no route base. A run's model client is
 * `model`'s client over model-aisdk's backend, of the `anthropic-messages` dialect, and every call it
 * makes carries one credential: the brokered handle over the placement's minted credentials, or a
 * caller's named `direct` handle, which no code here builds or admits: the composed run admits it by
 * the operator layer on its grants record (`run-broker.ts`; ADR-362). The client's transport is the
 * composition's own, and the client's dispatch gate admits a call only under the route's base: the
 * broker's route base, or a named route's provider base. A composition's code may build the client
 * through the request's `wrapper` (SD-188's slot; ADR-392) over the same config and deps.
 */
import { type AmbientDeps, type Digest, type Refusal, type Result, ok } from "@heniochos/contracts";
import type { EgressPolicy } from "@heniochos/contracts/authority";
import type { PlacementCredentials } from "@heniochos/contracts/compute";
import type {
  CallContent,
  CredentialHandle,
  ModelCapabilities,
  ModelClient,
  PriceTable,
} from "@heniochos/contracts/model";
import {
  type BrokeredHandle,
  EGRESS_PRESET_IDS,
  brokeredHandle,
  presetDocument,
} from "@heniochos/egress";
import { type ModelClientConfig, type ModelClientDeps, createModelClient } from "@heniochos/model";
import { createAiSdkBackend } from "@heniochos/model-aisdk";

/** The route the Anthropic Messages preset declares, which the model client's calls take. */
export const MODEL_ROUTE = "anthropic-messages";

/** What a run's model client is built from; each member a later insert binds is named. */
export interface ModelRouteRequest {
  /** `ModelRef.endpoint` of the run's model, the definition's `inputs.model`. */
  readonly endpoint: string;
  /** The model placement's minted credentials (the broker client's `mint`; T94e binds it on the composed run). */
  readonly credentials: PlacementCredentials;
  /** Each call's record identity (D-T44-8; T94d binds it). */
  readonly identify: ModelClientDeps["identify"];
  /** The run's content port (D-T44-8; T94d). */
  readonly content?: CallContent;
  /** The run's bound price table and capability records: inputs, never a committed real value (D-T35-3). */
  readonly prices?: PriceTable;
  readonly capabilities?: readonly ModelCapabilities[];
  /** A caller's named `direct` route (REQ-SEC-440; ADR-362); without it, every call is brokered. */
  readonly direct?: DirectModelRoute;
  /**
   * SD-188's `ModelClient` wrapper slot (ADR-392): builds the run's model client in place of
   * `createModelClient`, its default, over the same config and deps (a leg harness's
   * `scriptModelClient`). Only composition code binds it; no document or shipped entry does.
   */
  readonly wrapper?: (config: ModelClientConfig, deps: ModelClientDeps) => ModelClient;
}
/**
 * A caller's named `direct` route: the handle, the provider base its calls go to, and the name the
 * operator layer's `direct` list is read against, since a `direct` handle carries none.
 */
export interface DirectModelRoute {
  readonly name: string;
  readonly baseUrl: string;
  readonly handle: Exclude<CredentialHandle, BrokeredHandle>;
}
/** A run's model client, and the one handle each of its calls carries (the kernel's `credentials`). */
export interface ModelRoute {
  readonly client: ModelClient;
  readonly credentials: CredentialHandle;
}

/** The model route placement's egress policy: deny by default, with the Anthropic Messages preset's route. */
export function modelRoutePolicy(
  placement: string,
  grantSet: Digest,
): Result<EgressPolicy, Refusal> {
  const preset = presetDocument(EGRESS_PRESET_IDS.anthropicMessages);
  if (!preset.ok) {
    return preset;
  }
  const policy: EgressPolicy = {
    schema: "heniochos/egress-policy@1",
    placement,
    grantSet,
    version: 1,
    default: "deny",
    destinations: [],
    routes: preset.value.routes,
    addresses: { literals: [] },
    presets: [{ id: preset.value.id, digest: preset.value.digest }],
  } as EgressPolicy;
  return ok(Object.freeze(policy));
}

/** Builds a run's model client on its named `direct` route, or on the brokered handle of its minted credentials. */
export function buildModelRoute(
  transport: typeof fetch,
  request: ModelRouteRequest,
  ambient: AmbientDeps,
): Result<ModelRoute, Refusal> {
  const named = request.direct;
  const brokered = named ? undefined : brokeredHandle(request.credentials, MODEL_ROUTE);
  if (brokered && !brokered.ok) {
    return brokered;
  }
  const credentials: CredentialHandle = brokered
    ? brokered.value
    : (named as DirectModelRoute).handle;
  const baseUrl = brokered ? brokered.value.baseUrl : (named as DirectModelRoute).baseUrl;
  const inner = (request.wrapper ?? createModelClient)(
    {
      endpoint: { id: request.endpoint, class: "provider", baseUrl },
      backend: createAiSdkBackend(),
      ...(request.prices ? { prices: request.prices } : {}),
      ...(request.capabilities ? { capabilities: request.capabilities } : {}),
    },
    {
      ...ambient,
      // The client's gate admits only requests under the route's base.
      fetch: transport,
      identify: request.identify,
      ...(request.content ? { content: request.content } : {}),
    },
  );
  const client: ModelClient = {
    capabilities: (model, options) => inner.capabilities(model, options),
    estimate: (r) => inner.estimate(r),
    // Every call carries the route's one handle, whatever the caller passed.
    stream: (r, call, options) => inner.stream(r, { ...call, credentials }, options),
  };
  return ok(Object.freeze({ client: Object.freeze(client), credentials }));
}
