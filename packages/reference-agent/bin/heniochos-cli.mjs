#!/usr/bin/env node
// The reference agent's headless entry (D-T96b-3; ADR-399): it only calls the shipped binding,
// `runHeadlessProcess`, over `createReferenceEngine` with `createCompositionHost()` and the operator's
// configuration: the host's `fetch`, which the composition confines to its broker's route. No landed
// source builds the production `identity` and `run` bindings yet, so the configuration names neither
// and the start refuses `config_invalid` before any engine starts; the coordinator routes them to
// FIX.11, before T105 (worker rulings 1 and 4 for T100e).
import { createReferenceEngine, runHeadlessProcess } from "@heniochos/reference-agent";
import { createCompositionHost } from "@heniochos/sdk";

const configuration = { bindings: { fetch } };
await runHeadlessProcess(process, {
  start: createReferenceEngine,
  host: createCompositionHost(),
  configuration,
});
