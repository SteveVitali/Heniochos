#!/usr/bin/env node
// The reference agent's headless entry (D-T96b-3; ADR-399): it only calls the shipped binding,
// `runHeadlessProcess`, over `createReferenceEngine` with `createCompositionHost()` and the host's
// `fetch`, which the composition confines to its broker's route. The start reads the operator's
// `trust/reference-agent.json`, which binds the production `identity` and `run` (ADR-404) and may state
// each run's reasoning mode, request-body bound, price table and envelope (ADR-461). With no document
// it refuses `config_invalid` before any engine starts.
import { createReferenceEngine, runHeadlessProcess } from "@heniochos/reference-agent";
import { createCompositionHost } from "@heniochos/sdk";

const configuration = { bindings: { fetch } };
await runHeadlessProcess(process, {
  start: createReferenceEngine,
  host: createCompositionHost(),
  configuration,
});
