/**
 * The offline plan, its C0 slice (REQ-PLAT-317, -318; L5 §6; spec §13.4 "Offline profile"; ADR-174). An
 * offline plan binds the admitted price and capability snapshots, by the digests they were admitted
 * under, to the explicitly authorized endpoint, the adapter's identity, the runtime's identity (or
 * `unknown`) and the model, with the snapshots' provenance. It adds no fact: a model the price snapshot
 * does not price stays `unpriced`, a capability the record does not state stays unknown, and nothing is
 * marked verified. Offline execution goes through `offlineTransport`, which carries inference to the
 * authorized endpoint only and refuses every other destination (a catalogue refresh, a discovery probe,
 * a runtime or model download, a cloud fallback), recording each refusal. The packaged offline profile
 * is C1.
 */
import {
  type Digest,
  type Refusal,
  type Result,
  digest,
  err,
  ok,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import type { ComponentIdentity } from "@heniochos/contracts/compose";
import type { ModelCapabilities, ModelRef, PriceTable } from "@heniochos/contracts/model";
import type { ModelBackend } from "./backend.js";
import { type BoundSnapshots, bindSnapshots } from "./capabilities.js";
import type { EndpointConfig } from "./client.js";

/** The serving software's identity (the runtime of a local or self-hosted model) as the operator registered it; with no registration it stays `unknown`. */
export interface OfflineServing {
  readonly name: string;
  readonly version: string;
  readonly digest?: Digest;
}
/** The admitted snapshots: the data, the digests they were admitted under, and where they came from. */
export interface AdmittedSnapshots {
  readonly prices: PriceTable;
  readonly capabilities: readonly ModelCapabilities[];
  readonly admitted: { readonly priceTable: Digest; readonly capabilities: Digest };
  readonly provenance: {
    readonly source: "probe" | "operator" | "release";
    readonly evidence: readonly Digest[];
  };
}
export interface OfflinePlan {
  readonly mode: "offline";
  /** The one destination inference may reach: the endpoint's origin and the dialect's inference path. */
  readonly endpoint: {
    readonly id: string;
    readonly origin: string;
    readonly inferencePath: string;
  };
  readonly adapter: ComponentIdentity;
  readonly runtime: OfflineServing | "unknown";
  readonly model: ModelRef;
  readonly snapshots: BoundSnapshots;
  readonly provenance: AdmittedSnapshots["provenance"];
  /** The digest of everything above but the snapshot data, which `snapshots.bindings` names by digest. */
  readonly digest: Digest;
}

/**
 * Binds an offline plan to the endpoint and the dialect's inference path (for Anthropic Messages,
 * `ANTHROPIC_WIRE.path`). Refused: snapshots whose digests differ from the admitted ones
 * (`snapshot_digest_mismatch`), a base URL or inference path that is not one (`config_invalid`), a
 * backend with no implementation digest (`adapter_digest_missing`).
 */
export function bindOfflinePlan(input: {
  readonly endpoint: EndpointConfig;
  readonly inferencePath: string;
  readonly backend: ModelBackend;
  readonly runtime?: OfflineServing;
  readonly model: ModelRef;
  readonly snapshots: AdmittedSnapshots;
}): Result<OfflinePlan, Refusal> {
  let origin: string;
  try {
    origin = new URL(input.endpoint.baseUrl).origin;
  } catch {
    return err(
      refusal("config_invalid", "the authorized endpoint's base URL is a URL", [
        "endpoint",
        "baseUrl",
      ]),
    );
  }
  if (!/^\/[!-~]*$/u.test(input.inferencePath ?? "")) {
    return err(
      refusal("config_invalid", "the inference path is an absolute URL path", ["inferencePath"]),
    );
  }
  if (input.backend?.identity?.implDigest === undefined) {
    return err(
      refusal(
        "adapter_digest_missing",
        "an offline plan binds the adapter's implementation digest",
        ["backend"],
      ),
    );
  }
  const bound = bindSnapshots(input.snapshots.prices, input.snapshots.capabilities);
  if (!bound.ok) {
    return bound;
  }
  const { admitted } = input.snapshots;
  if (
    bound.value.bindings.priceTable !== admitted.priceTable ||
    bound.value.bindings.capabilities !== admitted.capabilities
  ) {
    return err(
      refusal(
        "snapshot_digest_mismatch",
        "an offline plan binds the snapshots exactly as they were admitted",
        ["snapshots"],
      ),
    );
  }
  const body = {
    mode: "offline" as const,
    endpoint: { id: input.endpoint.id, origin, inferencePath: input.inferencePath },
    adapter: input.backend.identity,
    runtime: input.runtime ?? ("unknown" as const),
    model: input.model,
    provenance: input.snapshots.provenance,
  };
  return ok(
    Object.freeze({
      ...body,
      snapshots: bound.value,
      digest: unwrap(digest({ ...body, bindings: bound.value.bindings }), "model"),
    }),
  );
}

/**
 * The offline transport over `transport`: inference (a POST to the plan's endpoint and inference path)
 * passes; anything else (another origin, a probe or catalogue path at the endpoint, a download) is
 * refused before it leaves (`model/offline_destination_refused`), its method, origin and path in `refused`.
 */
export function offlineTransport(
  plan: OfflinePlan,
  transport: typeof fetch,
): { readonly fetch: typeof fetch; readonly refused: readonly string[] } {
  const refused: string[] = [];
  const guarded = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    const method = (
      init?.method ?? (input instanceof Request ? input.method : "GET")
    ).toUpperCase();
    if (
      url.origin !== plan.endpoint.origin ||
      url.pathname !== plan.endpoint.inferencePath ||
      method !== "POST"
    ) {
      refused.push(`${method} ${url.origin}${url.pathname}`);
      throw new TypeError("model/offline_destination_refused");
    }
    return transport(input, init);
  };
  return { fetch: guarded as typeof fetch, refused };
}
