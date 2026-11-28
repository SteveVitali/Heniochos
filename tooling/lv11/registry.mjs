// The LV-11 check registry (SD-002). Later tickets append entries; the entry point runs them all,
// in this order. `module` resolves against this file; `export` names the check object (default
// `check`), whose run(ctx) returns { findings, details? }, or { notRun: <reason code>, details? }
// when nothing it covers has landed, and receives { root, now, artifacts, storeIds, apiBase }
// (ctx.artifacts are the composed build's packed tarballs; apiBase the semver gate's git ref).
export default [
  {
    id: "plat-105.pm-config",
    requirements: ["REQ-PLAT-105"],
    decisions: ["SD-174"],
    module: "../release-age/floor.mjs",
  },
  { id: "plat-100.node-lines", requirements: ["REQ-PLAT-100"], module: "../matrix/node-lines.mjs" },
  { id: "plat-112.toolchain", requirements: ["REQ-PLAT-112"], module: "../toolchain/install.mjs" },
  {
    id: "plat-101.core-imports",
    requirements: ["REQ-PLAT-101"],
    module: "../scan/rules.mjs",
    export: "coreImportsCheck",
  },
  {
    id: "scope-106.spikes-excluded",
    requirements: ["REQ-SCOPE-106", "REQ-PLAT-232"],
    module: "../scan/rules.mjs",
    export: "spikesCheck",
  },
  {
    id: "plat-103.packed-artifacts",
    requirements: ["REQ-PLAT-103"],
    module: "../pack/harness.mjs",
    export: "packedArtifactsCheck",
  },
  {
    id: "dx-108.contracts-peers",
    requirements: ["REQ-DX-108"],
    decisions: ["SD-149"],
    module: "../peers/contracts-major.mjs",
    export: "contractsPeersCheck",
  },
  {
    id: "dx-132.identifiers",
    requirements: ["REQ-DX-132"],
    decisions: ["SD-153"],
    module: "../scan/identifiers.mjs",
    export: "identifiersCheck",
  },
  {
    id: "arch-113.contracts-boundary",
    requirements: ["REQ-ARCH-113"],
    module: "../scan/contracts-boundary.mjs",
    export: "contractsBoundaryCheck",
  },
  {
    id: "dx-122.schema-drift",
    requirements: ["REQ-DX-122", "REQ-SCOPE-312"],
    decisions: ["SD-024"],
    module: "../schema/pipeline.mjs",
    export: "schemaDriftCheck",
  },
  {
    id: "scope-312.closed-sums",
    requirements: ["REQ-SCOPE-312"],
    decisions: ["SD-024"],
    module: "../schema/sums.mjs",
    export: "closedSumsCheck",
  },
  {
    id: "arch-218.namespaced-pairs",
    requirements: ["REQ-ARCH-218"],
    decisions: ["SD-026"],
    module: "../schema/pipeline.mjs",
    export: "namespacedPairsCheck",
  },
  {
    id: "plat-226.bounded-check",
    requirements: ["REQ-PLAT-226"],
    module: "../schema/contract-functions.mjs",
    export: "boundedCheckCheck",
  },
  {
    id: "dx-158.canonical-vectors",
    requirements: ["REQ-DX-158"],
    decisions: ["SD-025"],
    module: "../schema/contract-functions.mjs",
    export: "canonicalVectorsCheck",
  },
  // T4: these read operator-supplied inputs from the environment (CONF_TERMS, CONF_TERMS_FLOOR,
  // CONF_CORPUS; SD-007, OQ-16 A) and fail closed without them; none is ever a hosted-CI job.
  {
    id: "scope-103.confidentiality-sweep",
    requirements: ["REQ-SCOPE-103", "REQ-SCOPE-102"],
    decisions: ["SD-007"],
    module: "../sweeps/confidentiality.mjs",
    export: "confidentialitySweepCheck",
  },
  {
    id: "scope-103.not-hosted",
    requirements: ["REQ-SCOPE-103"],
    module: "../sweeps/hosted-ci.mjs",
    export: "notHostedCheck",
  },
  {
    id: "arch-1504.term-list-digest",
    requirements: ["REQ-ARCH-1504"],
    decisions: ["SD-007", "SD-008"],
    module: "../sweeps/term-digest.mjs",
    export: "termDigestCheck",
  },
  {
    id: "scope-104.overlap-scan",
    requirements: ["REQ-SCOPE-104"],
    module: "../sweeps/overlap.mjs",
    export: "overlapCheck",
  },
  {
    id: "scope-107.secret-scan",
    requirements: ["REQ-SCOPE-107"],
    decisions: ["SD-009", "SD-175"],
    module: "../sweeps/secrets.mjs",
    export: "secretScanCheck",
  },
  // T5: the registry drift gate (REQ-ARCH-121's own leg is LV-01) and the glossary lint.
  {
    id: "arch-121.registry-drift",
    requirements: [],
    decisions: ["SD-029", "SD-030", "SD-177"],
    module: "../registry/generate.mjs",
    export: "registryDriftCheck",
  },
  {
    id: "arch-109.glossary-lint",
    requirements: ["REQ-ARCH-109", "REQ-POS-521"],
    decisions: ["SD-030"],
    module: "../glossary/lint.mjs",
    export: "glossaryLintCheck",
  },
  // T6: the API reports, the semver gate, the census and entry rule, schema versions and
  // deprecations, and the five REQ-PLAT-411 release gates (a gate with nothing landed is not-run).
  {
    id: "dx-167.api-reports",
    requirements: ["REQ-DX-167", "REQ-DX-113", "REQ-POS-325"],
    decisions: ["SD-155"],
    module: "../api/report.mjs",
    export: "apiReportsCheck",
  },
  {
    id: "dx-129.public-signatures",
    requirements: ["REQ-DX-129"],
    decisions: ["SD-155"],
    module: "../api/report.mjs",
    export: "publicSignaturesCheck",
  },
  {
    id: "dx-160.semver-gate",
    requirements: ["REQ-DX-160", "REQ-DX-161", "REQ-DX-167", "REQ-DX-168", "REQ-POS-325"],
    decisions: ["SD-155"],
    module: "../api/semver.mjs",
    export: "semverGateCheck",
  },
  {
    id: "dx-123.declaration-census",
    requirements: ["REQ-DX-123"],
    decisions: ["SD-158"],
    module: "../api/census.mjs",
    export: "declarationCensusCheck",
  },
  {
    id: "dx-113.contracts-entry",
    requirements: ["REQ-DX-113"],
    decisions: ["SD-158"],
    module: "../api/census.mjs",
    export: "contractsEntryCheck",
  },
  {
    id: "dx-164.schema-versions",
    requirements: ["REQ-DX-164"],
    decisions: ["SD-157"],
    module: "../api/semver.mjs",
    export: "schemaVersionsCheck",
  },
  {
    id: "dx-163.deprecations",
    requirements: ["REQ-DX-163"],
    decisions: ["SD-156"],
    module: "../api/semver.mjs",
    export: "deprecationsCheck",
  },
  {
    id: "plat-411.generated-drift",
    requirements: ["REQ-PLAT-411"],
    module: "../release-gates/gates.mjs",
    export: "generatedDriftGate",
  },
  {
    id: "plat-411.public-only-examples",
    requirements: ["REQ-PLAT-411"],
    module: "../release-gates/gates.mjs",
    export: "publicExamplesGate",
  },
  {
    id: "plat-411.error-brands",
    requirements: ["REQ-PLAT-411"],
    module: "../release-gates/gates.mjs",
    export: "errorBrandsGate",
  },
  {
    id: "plat-411.abort-cleanup",
    requirements: ["REQ-PLAT-411"],
    module: "../release-gates/gates.mjs",
    export: "abortCleanupGate",
  },
  {
    id: "plat-411.untrusted-schema",
    requirements: ["REQ-PLAT-411"],
    module: "../release-gates/gates.mjs",
    export: "untrustedSchemaGate",
  },
  // T7: contracts S0 run from the testkit and CI side, the one-way testkit edge, and the language and
  // native-code admission check (ADR-045, ADR-046).
  {
    id: "arch-913.contracts-s0",
    requirements: ["REQ-ARCH-913"],
    module: "../kits/contracts-s0.mjs",
    export: "contractsS0Check",
  },
  {
    id: "arch-913.testkit-direction",
    requirements: ["REQ-ARCH-913"],
    module: "../kits/contracts-s0.mjs",
    export: "testkitDirectionCheck",
  },
  {
    id: "arch-913.language-admission",
    requirements: ["REQ-ARCH-913"],
    module: "../language/admission.mjs",
    export: "languageAdmissionCheck",
  },
  // T8: the AdoptionGraph gate, U1's R0–R8 and the package, module and install rules against
  // package-graph.csv (ADR-047, ADR-048), and rule R9 over the example index (ADR-049).
  {
    id: "plat-410.adoption-graph",
    requirements: [
      "REQ-PLAT-410",
      "REQ-ARCH-112",
      "REQ-ARCH-916",
      "REQ-DX-100",
      "REQ-DX-101",
      "REQ-DX-102",
      "REQ-DX-103",
      "REQ-DX-104",
      "REQ-DX-105",
      "REQ-DX-106",
      "REQ-DX-109",
      "REQ-DX-120",
      "REQ-DX-121",
      "REQ-DX-162",
      "REQ-SCOPE-302",
    ],
    decisions: ["SD-045", "SD-080"],
    module: "../graph/gate.mjs",
    export: "adoptionGraphCheck",
  },
  {
    id: "dx-150.example-index",
    requirements: ["REQ-DX-150"],
    decisions: ["SD-045"],
    module: "../graph/examples.mjs",
    export: "exampleIndexCheck",
  },
  // T9: the run subpath's idempotency-key derivation against its golden vectors (ADR-051).
  {
    id: "dx-153.idempotency-vectors",
    requirements: ["REQ-DX-153"],
    decisions: ["SD-032"],
    module: "../schema/contract-functions.mjs",
    export: "idempotencyVectorsCheck",
  },
  // T14: dependency admission (ADR-079 to ADR-083). `plat-207.release-age` reads the registries only
  // with ADMISSION_LIVE=1, on the operator's runner; elsewhere it evaluates the committed evidence,
  // and is not-run without it.
  {
    id: "plat-206.candidate-closure",
    requirements: ["REQ-PLAT-206", "REQ-DX-510", "REQ-PLAT-208"],
    decisions: ["SD-010"],
    module: "../admission/checks.mjs",
    export: "closureCheck",
  },
  {
    id: "plat-207.release-age",
    requirements: [
      "REQ-PLAT-207",
      "REQ-ARCH-1105",
      "REQ-DX-510",
      "REQ-DX-511",
      "REQ-PLAT-208",
      "REQ-PLAT-210",
      "REQ-PLAT-219",
      "REQ-PLAT-615",
    ],
    decisions: ["SD-011", "SD-012"],
    module: "../admission/checks.mjs",
    export: "releaseAgeCheck",
  },
  {
    id: "plat-233.audit-store",
    requirements: ["REQ-PLAT-233"],
    decisions: ["SD-010"],
    module: "../admission/checks.mjs",
    export: "auditStoreCheck",
  },
  {
    id: "plat-218.evaluator-placement",
    requirements: ["REQ-PLAT-218"],
    decisions: ["SD-011"],
    module: "../admission/checks.mjs",
    export: "placementCheck",
  },
  // T15: provenance, signatures and feeds, the release outcome, the install-execution policy and
  // package-manager isolation (ADR-084 to ADR-088). The evidence checks read live only with
  // ADMISSION_LIVE=1, on the operator's runner; elsewhere they evaluate committed supply evidence,
  // and are not-run without it.
  {
    id: "plat-211.provenance",
    requirements: ["REQ-PLAT-211"],
    decisions: ["SD-011", "SD-012"],
    module: "../admission/supply-checks.mjs",
    export: "provenanceCheck",
  },
  {
    id: "plat-212.signatures-feeds",
    requirements: ["REQ-PLAT-212"],
    decisions: ["SD-011"],
    module: "../admission/supply-checks.mjs",
    export: "signaturesFeedsCheck",
  },
  {
    id: "plat-220.release-outcome",
    requirements: ["REQ-PLAT-220"],
    decisions: ["SD-011"],
    module: "../admission/supply-checks.mjs",
    export: "releaseOutcomeCheck",
  },
  {
    id: "plat-213.install-execution",
    requirements: ["REQ-PLAT-213", "REQ-DX-513", "REQ-SEC-308"],
    decisions: ["SD-013", "SD-174"],
    module: "../admission/supply-checks.mjs",
    export: "installExecutionCheck",
  },
  {
    id: "plat-213.install-hooks",
    requirements: ["REQ-PLAT-213", "REQ-DX-513"],
    decisions: ["SD-013"],
    module: "../admission/supply-checks.mjs",
    export: "installHooksCheck",
  },
  {
    id: "plat-214.pm-isolation",
    requirements: ["REQ-PLAT-214"],
    decisions: ["SD-013"],
    module: "../admission/supply-checks.mjs",
    export: "pmIsolationCheck",
  },
  // T16: licence classification, notices and the copied-source ledger (SD-014), and the project
  // licence and package convention (SD-015), over the composed build's packed artifacts (ADR-090 to
  // ADR-092). The closure check is not-run while a build-only artifact awaits a scoped licence review.
  {
    id: "arch-1110.licence-admission",
    requirements: ["REQ-ARCH-1110", "REQ-PLAT-200", "REQ-PLAT-201", "REQ-PLAT-202"],
    decisions: ["SD-014"],
    module: "../admission/licence-checks.mjs",
    export: "licenceAdmissionCheck",
  },
  {
    id: "plat-203.notices",
    requirements: ["REQ-PLAT-203"],
    decisions: ["SD-014"],
    module: "../admission/licence-checks.mjs",
    export: "noticesCheck",
  },
  {
    id: "plat-204.copied-source",
    requirements: ["REQ-PLAT-204"],
    decisions: ["SD-014"],
    module: "../admission/licence-checks.mjs",
    export: "copiedSourceCheck",
  },
  {
    id: "pos-100.incumbent-code",
    requirements: ["REQ-POS-100"],
    decisions: ["SD-015"],
    module: "../admission/licence-checks.mjs",
    export: "incumbentCodeCheck",
  },
  {
    id: "pos-101.one-licence",
    requirements: ["REQ-POS-101"],
    decisions: ["SD-015"],
    module: "../admission/licence-checks.mjs",
    export: "oneLicenceCheck",
  },
  {
    id: "plat-600.project-licence",
    requirements: ["REQ-PLAT-600"],
    decisions: ["SD-015"],
    module: "../admission/licence-checks.mjs",
    export: "projectLicenceCheck",
  },
  // T17: the evidence model in testkit (ADR-095 to ADR-098): the requirement-to-cell coverage join over
  // the spec's Appendix A, held to a2-c0-paths.txt's counts, and the evidence rules over the built testkit.
  {
    id: "plat-401.coverage-join",
    requirements: ["REQ-PLAT-401"],
    decisions: ["SD-044"],
    module: "../kits/evidence.mjs",
    export: "coverageJoinCheck",
  },
  {
    id: "plat-402.evidence-rules",
    requirements: ["REQ-ARCH-225", "REQ-PLAT-402", "REQ-PLAT-416", "REQ-PLAT-424", "REQ-PLAT-426"],
    decisions: ["SD-043"],
    module: "../kits/evidence.mjs",
    export: "evidenceRulesCheck",
  },
  // T19: CI-11a, every landed part's conformance kit through testkit's stage runner, and the
  // standalone-required set's kits and smallest adopters (ADR-101). A part with no kit yet is not-run.
  {
    id: "krn-221.conformance-kits",
    requirements: ["REQ-KRN-221", "REQ-KRN-222", "REQ-KRN-227", "REQ-PLAT-407", "REQ-POS-1305"],
    decisions: ["SD-048"],
    module: "../kits/standalone.mjs",
    export: "conformanceKitsCheck",
  },
  {
    id: "arch-901.standalone-set",
    requirements: ["REQ-ARCH-901", "REQ-ARCH-111", "REQ-KRN-226", "REQ-ARCH-110"],
    decisions: ["SD-048"],
    module: "../kits/standalone.mjs",
    export: "standaloneSetCheck",
  },
  // T26: the composition census over every published composition, its missing-binder mutants and the
  // production call site of every registered entry (ADR-123). Not-run until a composition lands.
  {
    id: "krn-224.composition-census",
    requirements: ["REQ-KRN-224", "REQ-ARCH-917", "REQ-PLAT-408", "REQ-SCOPE-301"],
    decisions: ["SD-046"],
    module: "../kits/census.mjs",
    export: "compositionCensusCheck",
  },
  // T29: the exec parser's production admission (ADR-130): its recorded differential, adversarial and
  // forbid-through-opacity sets, run as the authority kit's cases. Not-run until the authority part lands.
  {
    id: "plat-229.parser-admission",
    requirements: ["REQ-PLAT-228", "REQ-PLAT-229"],
    decisions: ["SD-105"],
    module: "../kits/parser-admission.mjs",
    export: "parserAdmissionCheck",
  },
  // T38: the deterministic shell's components read only recorded inputs: no wall clock, unseeded
  // randomness, unrecorded file or network (ADR-157). T106 reports it over the composed build.
  {
    id: "run-446.deterministic-shell",
    requirements: ["REQ-RUN-446"],
    decisions: ["SD-070"],
    module: "../scan/shell.mjs",
    export: "deterministicShellCheck",
  },
  // T64a: REQ-POS-221's property over the committed API reports: a capability is obtainable only from the
  // authority broker, and testkit's stand-ins only through dev edges (ADR-221). T106 re-reads it on LV-11.
  {
    id: "pos-221.capability-broker",
    requirements: ["REQ-POS-221"],
    module: "../api/capabilities.mjs",
    export: "capabilityBrokerCheck",
  },
  // T77: every surface is a client of the one Engine interface, and `createEngine` is kernel's alone
  // (ADR-256). T106 re-reads it on LV-11 over the composed build.
  {
    id: "dx-200.surface-clients",
    requirements: ["REQ-DX-200", "REQ-SCOPE-110", "REQ-SCOPE-313", "REQ-ARCH-230"],
    decisions: ["SD-141"],
    module: "../engine/surfaces.mjs",
    export: "surfaceClientsCheck",
  },
  // T77: the engine registry's six generated artifacts equal a regeneration, and every method has its
  // action, recorded transcript exchange and reference entry, every frame type and error code its entry.
  {
    id: "dx-251.engine-artifacts",
    requirements: ["REQ-DX-250", "REQ-DX-251", "REQ-DX-253"],
    decisions: ["SD-141"],
    module: "../engine/generate.mjs",
    export: "engineArtifactsCheck",
  },
  // T90b: C0 ships no vector index over code: no listed package in a C0 package's shipped dependencies or
  // lock closure, and no vector-index module in its product source, with no allow list (ADR-289). T106
  // re-reads it on LV-11 over the composed build.
  {
    id: "pos-1308.no-code-vector-index",
    requirements: ["REQ-POS-1308"],
    module: "../scan/vector-index.mjs",
    export: "vectorIndexCheck",
  },
];
