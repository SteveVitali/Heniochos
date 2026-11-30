/**
 * The `model` and `egress` fields' model route (D-T59-5's brokered-handle clause; REQ-SEC-440; T94b
 * ruling 0, item 3; ADR-299). The model route's placement loads the Anthropic Messages preset, narrowed
 * by no layer here, and a placement with no loaded policy has no route base. A run's model client is
 * `model`'s client over model-aisdk's backend, of the `anthropic-messages` dialect, and every call it
 * makes carries one credential: the brokered handle over the placement's minted credentials. No
 * `direct` handle is built here; admitting a handle by the operator layer is T94e's
 * (`admitCredentialHandle`, T94b ruling 2). The client's transport is the composition's own, and the
 * client's dispatch gate admits a call only under the handle's base, the broker's route base, so a
 * call never reaches an upstream's origin.
 */
import { type AmbientDeps, type Digest, type Refusal, type Result, ok } from "@heniochos/contracts";
import type { EgressPolicy } from "@heniochos/contracts/authority";
import type { PlacementCredentials } from "@heniochos/contracts/compute";
import type {
  CallContent,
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
import { type ModelClientDeps, createModelClient } from "@heniochos/model";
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
}
/** A run's model client, and the brokered handle each of its calls carries (the kernel's `credentials`). */
export interface ModelRoute {
  readonly client: ModelClient;
  readonly credentials: BrokeredHandle;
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

/** Builds a run's model client on the brokered handle of its placement's minted credentials. */
export function buildModelRoute(
  transport: typeof fetch,
  request: ModelRouteRequest,
  ambient: AmbientDeps,
): Result<ModelRoute, Refusal> {
  const handle = brokeredHandle(request.credentials, MODEL_ROUTE);
  if (!handle.ok) {
    return handle;
  }
  const credentials = handle.value;
  const inner = createModelClient(
    {
      endpoint: { id: request.endpoint, class: "provider", baseUrl: credentials.baseUrl },
      backend: createAiSdkBackend(),
      ...(request.prices ? { prices: request.prices } : {}),
      ...(request.capabilities ? { capabilities: request.capabilities } : {}),
    },
    {
      ...ambient,
      // The client's gate admits only requests under the handle's base, the route base.
      fetch: transport,
      identify: request.identify,
      ...(request.content ? { content: request.content } : {}),
    },
  );
  const client: ModelClient = {
    capabilities: (model, options) => inner.capabilities(model, options),
    estimate: (r) => inner.estimate(r),
    // Every call carries the route's brokered handle, whatever the caller passed.
    stream: (r, call, options) => inner.stream(r, { ...call, credentials }, options),
  };
  return ok(Object.freeze({ client: Object.freeze(client), credentials }));
}
