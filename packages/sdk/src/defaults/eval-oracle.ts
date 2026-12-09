/**
 * The eval path's oracle mapping (T94o; ADR-365; D-T89a-4; ADR-359): a benchmark case's protected
 * tests as its in-loop test command's `oracleFiles`, so an eval subject whose definition stops on a
 * validator is verified strong. Each entry's digest is SHA-256 over the file's UTF-8 bytes, the
 * bytes the subject's workspace is materialised with, which the oracle placement's listing hashes.
 * Internal: exported from this module for its cases only.
 */
import { createHash } from "node:crypto";
import type { Digest } from "@heniochos/contracts";
import type { BenchmarkCase } from "@heniochos/evals";
import type { OracleFiles } from "@heniochos/verify";

/**
 * The test command's `oracleFiles` member for case `data` over the subject's workspace `root`: one
 * entry per `tests.files` path, in the record's key order. The fixture schema bounds them to 1 to
 * 16, inside the 1 to 64 `oracleFiles` takes.
 */
export function caseOracle(
  data: BenchmarkCase,
  root: string,
): { readonly oracleFiles: OracleFiles } {
  const entries = Object.entries(data.tests.files).map(([path, text]) => ({
    path,
    digest: `sha256:${createHash("sha256").update(text, "utf8").digest("hex")}` as Digest,
  }));
  return { oracleFiles: { root, entries } };
}
