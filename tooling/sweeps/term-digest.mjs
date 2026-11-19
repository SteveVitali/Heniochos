// The REQ-ARCH-1504 check and its exemption list (SD-008): no tracked file other than the exempt
// locations holds the current term list's SHA-256 digest or a prefix of 8 or more hex characters of
// it. The digest is computed in memory from the list the sweep loads (SD-007), is searched for in
// either case (and the full digest in base64), and is never printed, stored or passed on: a finding
// is a location, and its code says only whether the full digest or a prefix was found.
import { finding, positionOf } from "../lib/common.mjs";
import { candidatePaths, readCandidate } from "../lib/git.mjs";
import { loadTerms, pathReporter, termMatcher } from "./terms.mjs";

const RULE = "REQ-ARCH-1504";
export const MIN_PREFIX = 8;

/**
 * The exempt locations, by path and line (spec §13.7 REQ-ARCH-1504; Appendix B.4; hand-off §4.5 item 4).
 * Each holds until the operator's publication-time purge decision (Q-74; HUMAN-H11), and none of these
 * frozen records is ever edited. `upTo` is the longest match the record carries: the historical
 * term-list record holds the full digest, the three pre-Q-60 records a 16-hex prefix.
 */
export const DIGEST_EXEMPTIONS = Object.freeze(
  [
    {
      path: "docs/research/A1_artifacts/local-input-hashes.txt",
      line: 41,
      by: "path",
      upTo: 64,
      basis: "the historical term-list record Q-60 names, superseded by A1's 2026-11-10 addendum",
    },
    {
      path: "docs/planning/DECISIONS.md",
      line: 199,
      by: "location",
      upTo: 16,
      basis: "Appendix B.4, Q-25",
    },
    {
      path: "docs/research/A1_inputs_and_obligations.md",
      line: 81,
      by: "location",
      upTo: 16,
      basis: "Appendix B.4, §1.2",
    },
    {
      path: "docs/planning/registers/observation-obligations.csv",
      line: 25,
      by: "location",
      upTo: 16,
      basis: "Appendix B.4, the OBS-007 row",
    },
  ].map(Object.freeze),
);

const exempt = (path, line, length) =>
  DIGEST_EXEMPTIONS.some((e) => e.path === path && e.line === line && length <= e.upTo);

/**
 * Findings for every location in `paths` holding a digest of `digests` or a prefix of 8+ hex
 * characters of one. `safePath` reports a path (the sweep passes one that hides a term-bearing path).
 */
export function checkTermDigests({
  root,
  digests,
  paths = candidatePaths(root),
  safePath = (p) => p,
}) {
  const out = [];
  for (const path of paths) {
    const body = readCandidate(root, path);
    if (!body) {
      continue;
    }
    const text = body.toString("latin1");
    const lower = text.toLowerCase();
    let at = null;
    const report = (index, length) => {
      at ??= positionOf(text);
      const { line, column } = at(index);
      if (!exempt(path, line, length)) {
        out.push(
          finding(
            RULE,
            length >= 64 ? "term-list-digest" : "term-list-digest-prefix",
            safePath(path),
            line,
            column,
          ),
        );
      }
    };
    for (const digest of digests) {
      const prefix = digest.slice(0, MIN_PREFIX);
      for (let i = lower.indexOf(prefix); i >= 0; i = lower.indexOf(prefix, i + 1)) {
        let n = MIN_PREFIX;
        while (n < digest.length && lower[i + n] === digest[n]) {
          n++;
        }
        report(i, n);
      }
      const b64 = Buffer.from(digest, "hex").toString("base64").replace(/=+$/, "");
      for (const form of [b64, b64.replace(/\+/g, "-").replace(/\//g, "_")]) {
        for (let i = text.indexOf(form); i >= 0; i = text.indexOf(form, i + 1)) {
          report(i, 64);
        }
      }
    }
  }
  return out;
}

/** LV-11 `arch-1504.term-list-digest`: the term lists load under SD-007 (or the check fails closed). */
export const termDigestCheck = {
  run({ root, env = process.env }) {
    const t = loadTerms({ root, env });
    if (!t.ok) {
      return { findings: t.setup };
    }
    const paths = candidatePaths(root);
    return {
      findings: checkTermDigests({
        root,
        digests: t.digests,
        paths,
        safePath: pathReporter(paths, termMatcher(t.terms)),
      }),
    };
  },
};
