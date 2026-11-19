// The named release-age exception register (REQ-PLAT-105, REQ-PLAT-112; Q-47). Dependency-free, so
// the toolchain installer runs from a bare checkout.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { readJson } from "../lib/common.mjs";

export const EXCEPTIONS_FILE = "tooling/release-age/exceptions.json";
const REVIEW_FIELDS = [
  "artifact",
  "integrity",
  "advisory",
  "releaseNotes",
  "reviewedBy",
  "reviewedAt",
];

/** A Q-47 exception counts only with every review field filled (spec §13.2; the records are T14's). */
export function recordedException(root, artifact, integrity = null) {
  const path = join(root, EXCEPTIONS_FILE);
  const list = existsSync(path) ? (readJson(path).exceptions ?? []) : [];
  return (
    list.find(
      (e) =>
        e.artifact === artifact &&
        REVIEW_FIELDS.every((k) => typeof e[k] === "string" && e[k].trim()) &&
        (integrity == null || e.integrity === integrity),
    ) ?? null
  );
}
