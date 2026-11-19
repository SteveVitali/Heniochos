/**
 * The parts of `monitorVersion` this slice owns (REQ-SEC-214; SD-105; S3 §4.6 rule 6; ADR-130): the
 * capability vocabulary, the containment rules and the exec parser, each by its version. A change to
 * any of them changes decisions, so it changes the monitor's version. The `monitorVersion` record a
 * decision carries is T55's, and it includes these parts.
 */
import { type Digest, type Refusal, type Result, digest, err, refusal } from "@heniochos/contracts";
import { EXEC_PARSER_VERSION } from "./exec.js";
import { CONTAINMENT_VERSION } from "./scopes.js";
import { CAPABILITY_VOCABULARY } from "./vocabulary.js";

export interface MonitorVersionParts {
  readonly vocabulary: string;
  readonly containment: string;
  readonly parser: string;
  readonly [part: string]: string;
}
export const MONITOR_VERSION_PARTS: MonitorVersionParts = Object.freeze({
  vocabulary: CAPABILITY_VOCABULARY,
  containment: CONTAINMENT_VERSION,
  parser: EXEC_PARSER_VERSION,
});

/** The digest of the monitor-version parts as canonical JSON; it changes when any part's version does. */
export function monitorVersionDigest(
  parts: MonitorVersionParts = MONITOR_VERSION_PARTS,
): Result<Digest, Refusal> {
  for (const key of ["vocabulary", "containment", "parser"] as const) {
    if (typeof parts?.[key] !== "string" || parts[key] === "") {
      return err(
        refusal(
          "monitor_part_missing",
          "monitorVersion names the vocabulary, containment and parser versions",
          [key],
        ),
      );
    }
  }
  return digest(parts);
}
