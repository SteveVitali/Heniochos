// The deployment fixtures (kit-ready, data only): the local profile every supervisor case starts from,
// the profiles of the topologies C0 refuses, and L5 §5.1's macOS rows as the layout's expected paths
// under a home (`~` read as that home).
import type { DeploymentProfile } from "@heniochos/deployment";

/** A valid C0 local profile on macOS: every role bound and both C0 limits set. */
export const LOCAL_PROFILE: DeploymentProfile = {
  schema: "heniochos/deployment@1",
  topology: "local",
  target: { platform: "darwin" },
  roles: { custody: { kind: "kek-file" }, store: { kind: "sqlite" }, engine: { kind: "embedded" } },
  limits: { activeRuns: 4, gcBatch: 256 },
  listen: "none",
};

/** The same profile with `edit` applied: a fixture's way to break one thing. */
export const localWith = (edit: (p: Record<string, unknown>) => void): DeploymentProfile => {
  const copy = structuredClone(LOCAL_PROFILE) as unknown as Record<string, unknown>;
  edit(copy);
  return copy as unknown as DeploymentProfile;
};

/** Each topology C0 refuses, with the refusal code it takes. */
export const REFUSED_TOPOLOGIES = [
  ["team-server", "feature_unavailable"],
  ["local-daemon", "feature_unavailable"],
  ["cloud-template", "feature_unavailable"],
  ["hosted", "topology_out_of_scope"],
] as const;

/** L5 §5.1, the macOS user row: each layout member and its path relative to the home. */
export const MACOS_TABLE = {
  root: ".heniochos",
  dataRoot: ".heniochos/data",
  ledger: ".heniochos/data/ledger.db",
  trust: ".heniochos/trust",
  keys: ".heniochos/keys",
  keysDb: ".heniochos/keys/keys.db",
  custodyRoot: ".heniochos/custody/root",
} as const;
