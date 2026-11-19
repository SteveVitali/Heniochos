// REQ-SCOPE-103: the confidentiality sweep is never a hosted-CI job; it runs locally and on LV-11, which
// runs on the operator's local runner (spec §3.4; live-legs.csv:12). This check fails when a hosted-CI
// configuration invokes the sweep, the overlap scan, the digest check, the interim sweep, LV-11 or the
// term-list and corpus variables, directly or through a root package.json script that does.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { escapeRegExp, finding } from "../lib/common.mjs";
import { candidatePaths, readCandidate } from "../lib/git.mjs";

export const HOSTED_CI = [
  /^\.github\/workflows\/[^/]+\.ya?ml$/,
  /^\.gitlab-ci\.ya?ml$/,
  /^\.gitlab\/.+\.ya?ml$/,
  /^\.circleci\/.+\.ya?ml$/,
  /^azure-pipelines\.ya?ml$/,
  /^\.azure-pipelines\/.+\.ya?ml$/,
  /^bitbucket-pipelines\.ya?ml$/,
  /^\.travis\.ya?ml$/,
  /^\.buildkite\/.+\.ya?ml$/,
];
export const SWEEP_REFERENCES = [
  "tooling/sweeps/confidentiality",
  "tooling/sweeps/overlap",
  "tooling/sweeps/term-digest",
  "tooling/sweeps/terms",
  "confidentiality-sweep.sh",
  "tooling/lv11/run",
  "CONF_TERMS",
  "CONF_CORPUS",
  "confidentiality-terms",
  "local-only-docs",
];
const RUNNER = /\b(?:pnpm|npm|yarn|bun|turbo)\b/;

/** The root package.json scripts that run the sweep, directly or through another such script. */
export function sweepScripts(root) {
  const file = join(root, "package.json");
  const scripts = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")).scripts ?? {}) : {};
  const names = new Set(
    Object.entries(scripts)
      .filter(([name, cmd]) => name === "lv11" || SWEEP_REFERENCES.some((r) => cmd.includes(r)))
      .map(([n]) => n),
  );
  for (let grew = true; grew;) {
    grew = false;
    for (const [name, cmd] of Object.entries(scripts)) {
      if (
        !names.has(name) &&
        [...names].some((n) => new RegExp(`(?<![\\w:.-])${escapeRegExp(n)}(?![\\w:.-])`).test(cmd))
      ) {
        names.add(name);
        grew = true;
      }
    }
  }
  return [...names];
}

export function checkHostedCi(root, paths = candidatePaths(root)) {
  const aliases = sweepScripts(root).map(
    (n) => new RegExp(`(?<![\\w:.-])${escapeRegExp(n)}(?![\\w:.-])`),
  );
  const out = [];
  for (const path of paths.filter((p) => HOSTED_CI.some((re) => re.test(p)))) {
    const lines = (readCandidate(root, path) ?? Buffer.alloc(0)).toString("utf8").split("\n");
    lines.forEach((l, i) => {
      if (
        SWEEP_REFERENCES.some((r) => l.includes(r)) ||
        (RUNNER.test(l) && aliases.some((a) => a.test(l)))
      ) {
        out.push(finding("REQ-SCOPE-103", "hosted-ci-invokes-sweep", path, i + 1));
      }
    });
  }
  return out;
}

/** LV-11 `scope-103.not-hosted`. */
export const notHostedCheck = { run: ({ root }) => ({ findings: checkHostedCi(root) }) };
