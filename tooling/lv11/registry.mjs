// The LV-11 check registry (SD-002). Later tickets append entries; the entry point runs them all,
// in this order. `module` resolves against this file; `export` names the check object (default
// `check`), whose run(ctx) returns { findings, details? } and receives
// { root, now, artifacts, storeIds } (ctx.artifacts are the composed build's packed tarballs).
export default [
  { id: "plat-105.pm-config", requirements: ["REQ-PLAT-105"], decisions: ["SD-174"], module: "../release-age/floor.mjs" },
  { id: "plat-100.node-lines", requirements: ["REQ-PLAT-100"], module: "../matrix/node-lines.mjs" },
  { id: "plat-112.toolchain", requirements: ["REQ-PLAT-112"], module: "../toolchain/install.mjs" },
  { id: "plat-101.core-imports", requirements: ["REQ-PLAT-101"], module: "../scan/rules.mjs", export: "coreImportsCheck" },
  { id: "scope-106.spikes-excluded", requirements: ["REQ-SCOPE-106", "REQ-PLAT-232"], module: "../scan/rules.mjs", export: "spikesCheck" },
  { id: "plat-103.packed-artifacts", requirements: ["REQ-PLAT-103"], module: "../pack/harness.mjs", export: "packedArtifactsCheck" },
  { id: "dx-108.contracts-peers", requirements: ["REQ-DX-108"], decisions: ["SD-149"], module: "../peers/contracts-major.mjs", export: "contractsPeersCheck" },
  { id: "dx-132.identifiers", requirements: ["REQ-DX-132"], decisions: ["SD-153"], module: "../scan/identifiers.mjs", export: "identifiersCheck" },
  { id: "arch-113.contracts-boundary", requirements: ["REQ-ARCH-113"], module: "../scan/contracts-boundary.mjs", export: "contractsBoundaryCheck" },
  { id: "dx-122.schema-drift", requirements: ["REQ-DX-122", "REQ-SCOPE-312"], decisions: ["SD-024"], module: "../schema/pipeline.mjs", export: "schemaDriftCheck" },
  { id: "scope-312.closed-sums", requirements: ["REQ-SCOPE-312"], decisions: ["SD-024"], module: "../schema/sums.mjs", export: "closedSumsCheck" },
  { id: "arch-218.namespaced-pairs", requirements: ["REQ-ARCH-218"], decisions: ["SD-026"], module: "../schema/pipeline.mjs", export: "namespacedPairsCheck" },
  { id: "plat-226.bounded-check", requirements: ["REQ-PLAT-226"], module: "../schema/contract-functions.mjs", export: "boundedCheckCheck" },
  { id: "dx-158.canonical-vectors", requirements: ["REQ-DX-158"], decisions: ["SD-025"], module: "../schema/contract-functions.mjs", export: "canonicalVectorsCheck" },
  // T4: these read operator-supplied inputs from the environment (CONF_TERMS, CONF_TERMS_FLOOR,
  // CONF_CORPUS; SD-007, OQ-16 A) and fail closed without them; none is ever a hosted-CI job.
  { id: "scope-103.confidentiality-sweep", requirements: ["REQ-SCOPE-103", "REQ-SCOPE-102"], decisions: ["SD-007"], module: "../sweeps/confidentiality.mjs", export: "confidentialitySweepCheck" },
  { id: "scope-103.not-hosted", requirements: ["REQ-SCOPE-103"], module: "../sweeps/hosted-ci.mjs", export: "notHostedCheck" },
  { id: "arch-1504.term-list-digest", requirements: ["REQ-ARCH-1504"], decisions: ["SD-007", "SD-008"], module: "../sweeps/term-digest.mjs", export: "termDigestCheck" },
  { id: "scope-104.overlap-scan", requirements: ["REQ-SCOPE-104"], module: "../sweeps/overlap.mjs", export: "overlapCheck" },
  { id: "scope-107.secret-scan", requirements: ["REQ-SCOPE-107"], decisions: ["SD-009", "SD-175"], module: "../sweeps/secrets.mjs", export: "secretScanCheck" },
  // T5: the registry drift gate (REQ-ARCH-121's own leg is LV-01) and the glossary lint.
  { id: "arch-121.registry-drift", requirements: [], decisions: ["SD-029", "SD-030", "SD-177"], module: "../registry/generate.mjs", export: "registryDriftCheck" },
  { id: "arch-109.glossary-lint", requirements: ["REQ-ARCH-109", "REQ-POS-521"], decisions: ["SD-030"], module: "../glossary/lint.mjs", export: "glossaryLintCheck" },
];
