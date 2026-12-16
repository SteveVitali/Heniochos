/**
 * `productionIdentity` (FIX.11; ADR-403): the host's local identity in production, bootstrapped through
 * `authority`'s `bootstrapLocalIdentity` over the installation record that `sdk`'s host port writes once
 * and reads back. It reads nothing itself: the record's digest and first ids come from the host port,
 * the operator from the configuration's `operator.designation`, and the stores from its scope.
 */
import { type CompositionHost, authority, contracts, deployment } from "@heniochos/sdk";
import type { ReferenceConfig } from "./engine.js";

/**
 * The identity over `host`'s installation record: channel `in-process`, the record's digest as the
 * installation binding, the configured designation as the operator, the record's four ids first and
 * fresh ones after, and the configured scope's store, whose reader answers absent. Refused
 * `config_invalid` at `["config", "operator", "designation"]` when no designation is configured; the
 * layout's, the host port's and the bootstrap's refusals pass through unchanged.
 */
export function productionIdentity(
  host: CompositionHost,
  config: ReferenceConfig,
): contracts.Result<authority.LocalIdentity, contracts.Refusal> {
  const operator = config.operator?.designation;
  if (typeof operator !== "string") {
    return contracts.err(
      contracts.refusal(
        "config_invalid",
        "the production identity takes the operator's designation from the configuration",
        ["config", "operator", "designation"],
      ),
    );
  }
  const layout = deployment.defaultLayout(host.facts());
  if (!layout.ok) {
    return layout;
  }
  const record = host.installation(layout.value);
  if (!record.ok) {
    return record;
  }
  const { deployment: d, tenant, principal, device } = record.value.ids;
  const first = [d, tenant, principal, device];
  return authority.bootstrapLocalIdentity(
    {
      channel: "in-process",
      installation: record.value.installation,
      operator,
      ids: () => first.shift() ?? contracts.randomIds.next(),
    },
    {
      stores: [{ store: config.scope.store, storeEpoch: config.scope.storeEpoch }],
      reader: () => ({ run: async () => undefined, receipt: async () => undefined }),
    },
  );
}
