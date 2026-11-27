/**
 * The `contracts` subpath list and the home of every cross-plane seam type (REQ-ARCH-113; gap
 * MAP-MS G5; ADR-022). §2.2 names five plane subpaths (`run`, `engine`, `compute`, `compose`,
 * `authority`); U1 §3.5, a normative anchor of §4.1, adds `model`, `harness`, `coordination` and
 * `measurement`. A subpath enters the export map, built from `src/<name>/index.ts`, with the first
 * type its owning ticket lands there; the export map may name no other subpath. Every seam type is
 * declared in `contracts`, at its home subpath, and nowhere else (the LV-11 check
 * `arch-113.contracts-boundary`). `contracts` performs no I/O: it imports only TypeBox and
 * `node:crypto`'s hash functions.
 */

export const contractsSubpaths = [
  ".",
  "./run",
  "./engine",
  "./compute",
  "./compose",
  "./authority",
  "./model",
  "./harness",
  "./coordination",
  "./measurement",
] as const;

export type ContractsSubpath = (typeof contractsSubpaths)[number];

/** Each cross-plane seam type and the subpath that declares it (spec §4.1, §2.2 and §2.9; U1 §3.5 and §5.5). */
export const seamTypeHomes: Readonly<Record<string, ContractsSubpath>> = Object.freeze({
  EventSink: "./run",
  RunWriter: "./run",
  Ledger: "./run",
  LedgerReader: "./run",
  RunLease: "./run",
  StoreProfile: "./run",
  EffectGate: "./run",
  Projection: "./run",
  BudgetMeter: "./run",
  ResumeGate: "./run",
  Redactor: "./run",
  ModelClient: "./model",
  ExecHandle: "./compute",
  SandboxLauncher: "./compute",
  ComputeFence: "./compute",
  DecisionPoint: "./authority",
  Keystore: "./authority",
  Revalidator: "./authority",
  Participant: "./harness",
  ContextControl: "./harness",
  ControlStrategy: "./harness",
  CompletionGate: "./harness",
  Assembly: "./compose",
  YamlParser: "./compose",
  Spawner: "./coordination",
  Scorer: "./measurement",
  StorageConnection: ".",
  Engine: "./engine",
});
