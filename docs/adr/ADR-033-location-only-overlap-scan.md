# ADR-033: The location-only overlap scan against the withheld corpus

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T4
- **Requirement ids:** REQ-SCOPE-104 (OQ-16 A; peer n3)
- **Spec:** §13.7 REQ-SCOPE-104 and REQ-SCOPE-112; §13.5; hand-off §4.5 items 1 and 3

## Context

Nothing may be copied or adapted from the withheld corpus. Each round's LV-11 run on the operator's checkout runs a local overlap scan of tracked files against it, for distinctive identifiers, constants and long word sequences. The scan reports locations only and sends nothing anywhere. Its index is built in memory and never written to a tracked or committed path. Build contexts never open the corpus, so the scan's thresholds cannot be tuned on it here.

## Decision

`tooling/sweeps/overlap.mjs` (`pnpm sweep:overlap`; LV-11 `scope-104.overlap-scan`):
- **Input.** `CONF_CORPUS` holds one or more absolute paths, `:` separated, supplied by the operator. It is never printed.
- **Failing closed.** Without it the scan exits 2 with `corpus-not-supplied`. A relative or absent path gives `corpus-unreadable`. A corpus with no readable text file gives `corpus-empty`.
- **The index, in memory.** It is built from the corpus's text files, skipping `.git`, `node_modules`, build outputs, binary files and files over 4 MiB. It holds three kinds:
  - identifiers of 12 or more characters in 3 or more sub-words, unless they also appear in the installed dependencies' declaration files (platform and library APIs);
  - constants: integers of at least 100,000 that are not round, a power of two (or one less) or a whole number of minutes, hours or days; and token-like strings of 16 or more characters mixing letters and digits, not URLs or timestamps;
  - 16-word sequences, hashed to 53-bit values.
- **The scan.** Every tracked file is checked against the index, lockfiles and licence texts aside on both sides.
- **Findings.** `REQ-SCOPE-104 copied-identifier | copied-constant | copied-word-sequence` with path, line and column in the tracked file. That is one finding per kind and line, and one per run of copied words. Nothing about the corpus is reported.
- **Nothing written or sent.** The module imports no network module, directly or transitively. Its only child process is local git with lazy fetching off, and it writes no file.

## Consequences

- A false positive fails the check. The operator reviews it at GATE-LIVE-1, with the release-gate review as backstop. The thresholds are first settings, tuned on that review.
- The scan is GATE-LIVE-1's (T121). It may run at GATE-LIVE-0 too, if the operator supplies the corpus.

## Alternatives considered

- Writing a fingerprint index to disk for reuse: the index is the same class of record as REQ-ARCH-1504's digest (peer n3) and must not exist outside memory.
- Winnowing token fingerprints, as code-clone detectors do: more machinery, and it does not tell the three kinds apart as the requirement names them.
- A committed allow-list of accepted overlaps: none is needed before the first real run, and any such list must be location-only.

## Revisit trigger

The operator's first GATE-LIVE-1 run reports false positives, or the corpus changes form.
