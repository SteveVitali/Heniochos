// T60a (ADR-214, amending ADR-197): the one load-tolerant bound of tooling's whole-tree checks, and the
// closed list of the cases and hooks that take it. whole-tree.test.mjs holds every bound to this list.
// An entry joins only when it does whole-tree work and was measured over 30 s, in a ticket's runs or a
// recorded gate log; its `measured` field cites that record. Every other case and hook keeps its own
// bound, at or below TEST_TIMEOUT_MS.

/** The bound of every listed case and hook: the worst whole-tree duration on record, 354,340 ms (runs/T56a.md:81), with headroom. */
export const WHOLE_TREE_TIMEOUT_MS = 600_000;
/** krn-221's own bound (ADR-267, on the operator's answer of 2026-11-26T03:13:15.210Z): 498,757 ms measured (runs/T81.md, gate 2), with headroom. */
export const KRN_221_TIMEOUT_MS = 900_000;
/** The real-tree composition-census cases' own bound (ADR-327, on the operator's answer of 2026-12-02T20:20:28.301Z): 103,217 ms measured (runs/T94l.1.md, gate run 2), with headroom. */
export const COMPOSITION_CENSUS_TIMEOUT_MS = 240_000;
/** The named bounds a listed entry takes: `WHOLE_TREE_TIMEOUT_MS` unless its `bound` names another. */
export const BOUNDS = Object.freeze({
  WHOLE_TREE_TIMEOUT_MS,
  KRN_221_TIMEOUT_MS,
  COMPOSITION_CENSUS_TIMEOUT_MS,
});

/** The whole-tree work an entry's reason names, its first word. */
export const REASONS = ["builds", "packs", "regenerates", "derives", "scans", "runs", "starts"];

const SP = "schema-pipeline.test.mjs";
const SP_TOP = "schema pipeline and drift gate (REQ-DX-122)";
const SN = "schema-naming.test.mjs";
const SN_TOP = "generated types name the registered sources they contain (ADR-056)";
const SN_REAL = [SN_TOP, "over the real contracts"];
const SN_COPY = [SN_TOP, "AC2: on a copy of contracts, a mutant generated type"];

/** Each entry: its file under tooling/test, its describe path, the case's exact title or the hook's kind, its whole-tree work, and the measurement that admits it. */
export const WHOLE_TREE = Object.freeze([
  {
    file: SP,
    path: [SP_TOP],
    title: "has no drift on the real tree, through the registered check",
    reason: "regenerates the real tree's schemas and types in memory and compares them",
    measured: "181,411 ms (runs/T52.md:122)",
  },
  {
    file: SP,
    path: [SP_TOP, "on a built copy of contracts"],
    hook: "beforeAll",
    reason: "builds a copy of contracts with tsc",
    measured: "seeded; 14,809 ms, its file over its cases (runs/T60a.md, the baseline run)",
  },
  {
    file: SP,
    path: [SP_TOP, "on a built copy of contracts"],
    title:
      "starts clean, then fails on a definition edited without regenerating, and clears on regeneration",
    reason: "builds the copy of contracts again and starts four gate processes over it",
    measured: "354,340 ms (runs/T56a.md:81)",
  },
  {
    file: SP,
    path: [SP_TOP, "on a built copy of contracts"],
    title: "fails on a hand-edited generated schema or type, a missing file and an orphan",
    reason: "starts two gate processes that regenerate the copy of contracts",
    measured: "123,755 ms (runs/T52.md:122)",
  },
  {
    file: SP,
    path: [SP_TOP, "on a built copy of contracts"],
    title: "fails on a TypeBox definition that is not registered",
    reason: "builds the copy of contracts again and starts a gate process over it",
    measured: "127,327 ms (runs/T57.md:103)",
  },
  {
    file: SP,
    path: ["namespaced pairs (REQ-ARCH-218)"],
    title:
      "passes two registered schemas in distinct namespaces, and the real tree through the registered check",
    reason: "regenerates the real tree's schemas and checks its namespaced pairs",
    measured: "117,740 ms (runs/T52.md:122)",
  },
  {
    file: SN,
    path: [SN_TOP, "AC1(a): a fixture registry"],
    hook: "beforeAll",
    reason: "builds a fixture package with tsc over the real tree's TypeScript",
    measured:
      "about 55,000 ms for the file's three hooks, 502,902 ms over 448 s of cases (review-2.md:18, T60's gate log)",
  },
  {
    file: SN,
    path: SN_REAL,
    hook: "beforeAll",
    reason: "derives the real contracts' generated types",
    measured: "about 55,000 ms for the file's three hooks (review-2.md:18)",
  },
  {
    file: SN,
    path: SN_REAL,
    title:
      "AC1(b): re-expanding every name reproduces the expanded derivation byte for byte, and no other subtree prints as a candidate",
    reason: "scans the real tree's derivation",
    measured: "33,052 ms (runs/T52.md:122)",
  },
  {
    file: SN,
    path: SN_REAL,
    title: "AC1(b): the check fails on a module with no names, and on one named innermost-first",
    reason: "scans the real tree's derivation, expanded and renamed",
    measured: "128,903 ms (runs/T52.md:122)",
  },
  {
    file: SN,
    path: SN_REAL,
    title: "AC2: every generated alias is identical to DeepReadonly<Static<source>>",
    reason: "builds a type-checking program over the real contracts",
    measured: "37,401 ms (runs/T52.md:122)",
  },
  {
    file: SN,
    path: SN_REAL,
    title: "AC3: UsageRecord and CostRecord name, and inline none of, the shared references",
    reason: "scans the real tree's derivation",
    measured: "40,076 ms (runs/T52.md:122)",
  },
  {
    file: SN,
    path: SN_REAL,
    title:
      "AC4: the references do not depend on the registry order, and a regeneration is byte-identical",
    reason: "derives the real contracts' generated types three times",
    measured: "234,322 ms (runs/T52.md:122)",
  },
  {
    file: SN,
    path: SN_COPY,
    hook: "beforeAll",
    reason:
      "builds a copy of contracts' sources, without compiling it, and loads the real registry",
    measured: "about 55,000 ms for the file's three hooks (review-2.md:18)",
  },
  {
    file: SN,
    path: SN_COPY,
    title: "starts clean, then fails the identity probe when it drops a member",
    reason: "builds a type-checking program over the copy of contracts, twice",
    measured: "92,387 ms (runs/T52.md:122)",
  },
  {
    file: SN,
    path: SN_COPY,
    title:
      "fails the identity probe when it drops a readonly, which mutual assignability would admit",
    reason: "builds a type-checking program over the copy of contracts",
    measured: "50,590 ms (runs/T52.md:122)",
  },
  {
    file: "api-report.test.mjs",
    path: ["API reports (REQ-DX-167, REQ-DX-113)"],
    title:
      "the real tree: every entry point is reported, packed, leak-free and synchronous outside the declared waits",
    reason: "regenerates and packs every package's API reports",
    measured: "153,844 ms (runs/T59.md:61)",
  },
  {
    file: "release-gates.test.mjs",
    path: ["generated-artifact drift (REQ-PLAT-411)"],
    title: "passes over the real tree, with each generator's state",
    reason: "regenerates the real tree's schemas, registry and API reports",
    measured: "141,562 ms (runs/T57.md:103)",
  },
  {
    file: "census.test.mjs",
    path: ["the declaration census (REQ-DX-123)"],
    title: "passes over the real tree",
    reason: "derives contracts' API surface and scans every package's source for its type names",
    measured: "120,897 ms (runs/T52.md:122)",
  },
  {
    file: "census.test.mjs",
    path: ["the contracts entry rule (REQ-DX-113)"],
    title: "passes over the real tree, whose baseline is the pinned one",
    reason: "derives contracts' API surface and checks the real tree's entry admissions",
    measured: "100,359 ms (runs/T52.md:122)",
  },
  {
    file: "deprecations.test.mjs",
    path: ["the deprecation record and its lint (REQ-DX-163)"],
    title:
      "collects tags from product source, generates the registry byte-identically, and lints the real tree",
    reason: "scans the real tree's product source for deprecations",
    measured: "140,546 ms (runs/T57.md:103)",
  },
  {
    file: "standalone.test.mjs",
    path: ["testkit's own kit through its own runner (AC9) and CI-11a over the tree"],
    title:
      "krn-221.conformance-kits: no landed part's kit fails, contracts records its S0, and the check passes only when every part's report passed",
    reason: "runs every landed part's kit",
    measured: "167,750 ms (runs/T52.md:122)",
    bound: "KRN_221_TIMEOUT_MS",
  },
  {
    file: "composition-census.test.mjs",
    path: ["the composition-census gate (krn-224.composition-census)"],
    title: "is not-run while no composition has landed, with a classified reason",
    reason: "runs every census the real tree carries when one has landed",
    measured: "99,668 ms (runs/T94l.1.md, gate run 2)",
    bound: "COMPOSITION_CENSUS_TIMEOUT_MS",
  },
  {
    file: "composition-census.test.mjs",
    path: ["the composition-census gate (krn-224.composition-census)"],
    title:
      "runs the kernel's census on the real tree: it passes, every missing-binder mutant fails, and every registered entry has a production call site (T90; D-T51-5)",
    reason: "runs the kernel's census over the real tree in a child",
    measured: "32,085 ms (runs/T94l.1.md, gate run 1)",
    bound: "COMPOSITION_CENSUS_TIMEOUT_MS",
  },
  {
    file: "composition-census.test.mjs",
    path: ["the composition-census gate (krn-224.composition-census)"],
    title:
      "runs every census the real tree carries: each passes, every missing-binder mutant fails, and every registered entry has a production call site (T94k.3; BM-TEST-01)",
    reason: "runs each real-tree census in a child and parses the reachable sources",
    measured: "94,218 ms (runs/T94l.1.md, gate run 2)",
    bound: "COMPOSITION_CENSUS_TIMEOUT_MS",
  },
  {
    file: "composition-census.test.mjs",
    path: ["the composition-census gate (krn-224.composition-census)"],
    title:
      "lists each unpublished composition with no census as pending on the real tree, never run or passed (D-T51-5's note; T93)",
    reason: "runs every census the real tree carries in a child",
    measured: "103,217 ms (runs/T94l.1.md, gate run 2)",
    bound: "COMPOSITION_CENSUS_TIMEOUT_MS",
  },
  {
    file: "standalone.test.mjs",
    path: ["the standalone-set check (AC6)"],
    title:
      "is not-run, never a pass, while a C0 standalone-required part has not landed; the real tree has none failing",
    reason: "runs every landed standalone part's example",
    measured: "41,948 ms (runs/T57.md:101)",
  },
  {
    file: "examples.test.mjs",
    path: ["rule R9: the example index (REQ-DX-150)"],
    title:
      "passes the tree's index: no example fails, a part whose example has not landed is not-run, and the check passes only when every part's example passed",
    reason: "runs every landed example on the bare loop",
    measured: "67,490 ms (runs/T59.md:60)",
  },
  {
    file: "examples.test.mjs",
    path: ["the bare-loop example runner (D-T8-3; ADR-100)"],
    title: "a landed example whose run fails fails R9 (r9.example-run-failed)",
    reason: "runs every landed example on the bare loop, twice",
    measured: "65,531 ms (runs/T59.md:58)",
  },
  {
    file: "adoption-graph.test.mjs",
    path: ["the AdoptionGraph gate over the workspace"],
    title: "passes on the tree, with contracts and testkit as its realized edges' endpoints",
    reason:
      "scans the real tree's packages, built entries and lockfile, and runs contracts' S0 probe",
    measured: "50,882 ms (runs/T52.md:122)",
  },
]);
