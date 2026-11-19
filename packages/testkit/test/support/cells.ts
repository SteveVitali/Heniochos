// Synthetic evidence for the tests: complete records with every binding present, built in code.
// Digests are synthetic (`sha256:` and a repeated hex digit), never taken from a real artifact.
import type { Digest } from "@heniochos/contracts";
import type { EvidenceAttempt, EvidenceCell, EvidenceReport } from "../../src/index.js";

export const d = (n: number): Digest => `sha256:${n.toString(16).repeat(64).slice(0, 64)}`;
export const SUBJECT = d(1);

export const attempt = (over: Partial<EvidenceAttempt> = {}): EvidenceAttempt => ({
  attempt: 1,
  outcome: "passed",
  clocks: {
    startedAt: "2026-11-13T00:00:00Z",
    endedAt: "2026-11-13T00:00:01.5Z",
    timeBasis: "monotonic-real",
  },
  commands: [
    {
      executable: "node",
      args: ["--test"],
      envNames: ["HOME"],
      cwdClass: "workspace",
      exitCode: 0,
      outputDigest: d(9),
    },
  ],
  artifacts: [d(10)],
  ...over,
});

export const notRun = (
  notRunClass: "blocked" | "unavailable" | "skipped",
  over: Partial<EvidenceAttempt> = {},
): EvidenceAttempt =>
  attempt({
    outcome: "not-run",
    notRun: notRunClass,
    reason: "synthetic-reason",
    artifacts: [],
    ...over,
  });

export const cell = (id: string, over: Partial<EvidenceCell> = {}): EvidenceCell => ({
  id,
  requirements: ["REQ-PLAT-400"],
  part: "testkit",
  subjectDigest: SUBJECT,
  definitionDigest: d(2),
  runtimeDigest: d(3),
  fixtureDigest: d(4),
  oracleDigest: d(5),
  target: { os: "darwin", arch: "arm64", version: "23.4.0" },
  mode: "real-local",
  layer: "fixture-verified",
  enforcement: ["sandbox-exec"],
  attempts: [attempt()],
  ...over,
});

export const report = (cells: readonly EvidenceCell[]): EvidenceReport => ({
  record: "testkit.evidence-report",
  schemaVersion: 1,
  subjectDigest: SUBJECT,
  observedAt: "2026-11-13T00:00:02Z",
  cells,
});

/** A small deterministic generator, so the property tests are repeatable without a dependency. */
export function* lcg(seed: number): Generator<number> {
  let s = seed >>> 0;
  for (;;) {
    yield (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  }
}
