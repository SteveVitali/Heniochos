/**
 * The reference agent's production configuration and `run` (FIX.11a; ADR-404).
 * - **The document.** With no configuration handed in code, the shipped binding's start reads
 *   `reference-agent.json` in the layout's `trust/` once, through the host port's `operatorFile`:
 *   owner-only, at most 65,536 bytes, JSON with no reviver. No path comes from argv or the
 *   environment. Absent, the configuration is handed on unchanged, so T100e's start refusal stands.
 * - **The start.** A document is checked (`checkedConfig`) before any binding is built; then the
 *   production `run` and FIX.11's `productionIdentity` are bound over it.
 * - **The run** builds each launch's inputs from `runs` alone, with no wrapper and no sandbox.
 * It reads nothing itself: the host port reads the document and the installation record.
 */
import { type LiveRuns, contracts, deployment } from "@heniochos/sdk";
import { type ReferenceBindings, type ReferenceConfig, checkedConfig, resolved } from "./engine.js";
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

/**
 * The production `run` over `config.runs`: each launch's limits, its placement over
 * `runs.workspace`, its admission facts from `runs.admission` with the launch's principal and the
 * workspace as its one writable root, and the seams `model` (the configured endpoint and
 * `runs.capabilities`), `tariff` and `decisions`. Refused `config_invalid` at `["config", "runs"]`
 * with no `runs`, at the member's path for a missing member, and at
 * `["config", "runs", "workspace"]` for a workspace that is not absolute and resolved.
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
      model: { endpoint: config.model.endpoint, capabilities },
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
