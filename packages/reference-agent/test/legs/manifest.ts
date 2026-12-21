// T100b's case manifest (SD-170; ADR-395): LV-01's manifest over T100a's case set, reused by every
// leg. It checks the fixture in T86's format, seals it as `evals.fixtureDataset` seals it (T92's
// rule), and gives each case its `heniochos/verifier@1` spec: the case's command followed by
// `REWARD_ARGS` (worker ruling 1 for T100a), the reward files, key and receipt key, and the case's
// starting paths as its artifacts, less any under the result files' directory. Each instrument file's
// digest is `sha256:` over its UTF-8 bytes, as T94o's `oracleFiles` mapping takes it. Nothing here is
// a host fact: the spec's `cwd` (under T94i's eval root) and `environment` (`{ PATH }`) are computed at
// run time from the layout and PATH given, and the eval configuration's principal from the identity
// given, its owner's (FIX.4; D-FIX.4-1), as the evals runner itself checks it.
import { createHash } from "node:crypto";
import { type authority, contracts, type deployment, evals } from "@heniochos/sdk";
import { RECEIPT_KEY, REWARD_ARGS, REWARD_FILES, REWARD_KEY } from "./cases/case-set.js";

/**
 * Each verifier's timeout: under E3's 600 s verifier cap, and at K6's 60 s in-loop cap, since the eval
 * path gives the subject's in-loop test command the same value (worker ruling 1 for T101).
 */
export const VERIFIER_TIMEOUT_MS = 60_000;
/** The eval configuration but its principal: LV-01's runs of the reference coding definition at K 3. */
export const EVAL_CONFIG = {
  runner: "local-task",
  experiment: "lv-01",
  cell: "reference-coding",
  replicates: 3,
  definition: { tag: "coding" },
} as const;
/** The reward-file scorer's declaration: a binary, gating reward (the scorer is `evals` 0.3.0's). */
const DECLARATION: evals.RewardFileConfig["declaration"] = {
  scorer: { id: evals.REWARD_FILE_KIND, version: "0.3.0" },
  scale: { kind: "binary" },
  direction: "higher",
  gating: true,
  threshold: true,
};
/** The directory of the result files: no artifact lies under it (`verifier.ts:456–463`). */
const OUTPUTS = REWARD_FILES.json.slice(0, REWARD_FILES.json.lastIndexOf("/") + 1);

/** One case as the manifest holds it: everything of its verifier but the host's facts. */
export interface ManifestCase {
  readonly id: string;
  /** The case record's digest in the sealed version. */
  readonly digest: contracts.Digest;
  readonly argv: readonly string[];
  readonly artifacts: readonly string[];
  readonly instrument: readonly { readonly file: string; readonly digest: contracts.Digest }[];
}
/** The host facts a verifier spec is computed from at run time; never committed. */
export interface VerifierHost {
  readonly layout: deployment.DeploymentLayout;
  /** The verifier command's PATH: the running Node's bin directory on a real host (FIX.8's facts). */
  readonly path: string;
}
export type Owner = Pick<authority.LocalIdentity, "owner">;
export interface CaseManifest {
  readonly fixture: string;
  readonly version: contracts.Digest;
  readonly dataset: evals.DatasetVersion;
  readonly cases: readonly ManifestCase[];
  /** The eval request's `verifier(record)` for `host`. */
  verifier(host: VerifierHost): (record: evals.CaseRecord) => evals.RewardFileConfig;
  /** The eval configuration, its principal the owner principal of `identity`. */
  config(identity: Owner): contracts.Result<evals.LocalTaskConfig, contracts.Refusal>;
}

/** T94i's eval root for `layout` (`packages/sdk/src/defaults/eval-path.ts:378–379`). */
export const evalRoot = (layout: deployment.DeploymentLayout) => `${layout.root}/evals`;
/** `sha256:` over `text`'s UTF-8 bytes. */
export const sha256 = (text: string) =>
  `sha256:${createHash("sha256").update(text, "utf8").digest("hex")}` as contracts.Digest;
const refused = (code: string, reason: string, path: readonly (string | number)[]) =>
  contracts.err(contracts.refusal(code, reason, path));

/** Refuses a scoring principal other than `identity`'s owner's (FIX.4), or one the runner refuses. */
export function checkPrincipal(
  config: evals.LocalTaskConfig,
  identity: Owner,
): contracts.Result<evals.LocalTaskConfig, contracts.Refusal> {
  if (config.principal !== identity.owner.principal) {
    return refused("invalid_params", "the scoring runs carry the owner principal", ["principal"]);
  }
  try {
    // The runner checks its configuration before it binds anything; these seams are never called.
    const seam = () => undefined;
    const seams = { engine: {}, credential: seam, reader: {}, wake: seam, datasets: {} };
    const deps = { ...seams, open: seam, verifier: seam, seams: seam };
    evals.createLocalTaskRunner(config, deps as unknown as evals.LocalTaskDeps);
  } catch (e) {
    if (e instanceof contracts.RefusedError) {
      return contracts.err(e.refusal);
    }
    throw e;
  }
  return contracts.ok(config);
}

/** The manifest over `fixture`, or the fixture's refusal. */
export function caseManifest(
  fixture: evals.BenchmarkFixture,
): contracts.Result<CaseManifest, contracts.Refusal> {
  const checked = evals.checkBenchmarkFixture(fixture);
  const sealed = checked.ok ? evals.fixtureDataset(checked.value) : checked;
  if (!sealed.ok) {
    return sealed;
  }
  const dataset = sealed.value;
  const cases: ManifestCase[] = [];
  for (const [i, c] of fixture.cases.entries()) {
    if (c.tests.receiptKey !== RECEIPT_KEY) {
      return refused("invalid_params", "each case counts its assertions under the receipt key", [
        "cases",
        i,
        "tests",
        "receiptKey",
      ]);
    }
    cases.push({
      id: c.id,
      digest: (dataset.cases[i] as evals.CaseRecord).digest,
      argv: [...c.tests.command, ...REWARD_ARGS],
      artifacts: Object.keys(c.files).filter((f) => !f.startsWith(OUTPUTS)),
      instrument: Object.entries(c.tests.files).map(([file, text]) => ({
        file,
        digest: sha256(text),
      })),
    });
  }
  const byId = new Map(cases.map((c) => [c.id, c]));
  return contracts.ok({
    fixture: fixture.fixture,
    version: dataset.version,
    dataset,
    cases,
    verifier: (host) => (record) => {
      const c = byId.get(record.case);
      if (c === undefined) {
        const why = `no case ${record.case} is in the manifest`;
        throw new contracts.RefusedError("reference-agent", contracts.refusal("not_found", why));
      }
      const spec: evals.RewardFileSpec = {
        contract: "heniochos/verifier@1",
        kind: "reward-file",
        argv: c.argv,
        cwd: `${evalRoot(host.layout)}/verifier/${c.id}`,
        outputs: REWARD_FILES,
        keys: [REWARD_KEY],
        receiptKey: RECEIPT_KEY,
        artifacts: c.artifacts,
        instrument: c.instrument,
        environment: { PATH: host.path },
        timeoutMs: VERIFIER_TIMEOUT_MS,
      };
      const tuple = contracts.unwrap(evals.instrumentDigest(spec), "reference-agent");
      return { spec, instrument: tuple, declaration: DECLARATION };
    },
    config: (identity) =>
      checkPrincipal({ ...EVAL_CONFIG, principal: identity.owner.principal }, identity),
  });
}
