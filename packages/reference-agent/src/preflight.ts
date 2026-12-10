/**
 * The reference agent's typed preflight (T95c; REQ-DX-328's C0 slice; U2 §8; ADR-373). Before the
 * composition starts, it checks the host against the target manifest, and refuses, typed:
 * - a target manifest whose digest is not its recorded one (`digest_mismatch`), so what is checked is
 *   what was packed;
 * - a Node below the manifest's floor (`unsupported_requirement`);
 * - a platform outside the manifest's targets, Windows among them, with the support statement's own
 *   refusal (`os_unsupported`);
 * - a missing or untrusted sandbox helper (`helper_missing`, REQ-SEC-101's prerequisite);
 * - a custody provider other than the manifest's (`custody_provider_not_admitted`).
 * It reads the host only through the `host` binding, and the Node version is an argument. A refusal is
 * never repaired: nothing is fetched, installed or substituted. The sidecar's entry is not checked
 * here: the supervisor's start checks it, starting custody first, and the entry answers its refusal.
 */
import { type CompositionHost, contracts, type deployment, sandbox } from "@heniochos/sdk";
import {
  TARGET_DECLARATION,
  TARGET_DECLARATION_DIGEST,
  type TargetDeclaration,
} from "./target-manifest.js";

/** What the preflight reads: the running Node's version, the host port and the deployment profile. */
export interface PreflightInput {
  /** `process.versions.node` at the entry. */
  readonly node: string;
  readonly host: Pick<CompositionHost, "facts" | "macosFacts" | "checkHelper">;
  readonly profile: deployment.DeploymentProfile;
}
/** What a passing preflight established: the manifest's digest, and the host's platform facts. */
export interface PreflightReport {
  readonly digest: contracts.Digest;
  readonly platform: string;
  /** The macOS host's facts, read on macOS only. */
  readonly macos?: ReturnType<CompositionHost["macosFacts"]>;
}

const VERSION = /^(\d+)\.(\d+)\.(\d+)$/u;
/** True when `version` is a release at or above `floor`; a version that does not read is below it. */
function atLeast(version: string, floor: string): boolean {
  const [v, f] = [VERSION.exec(version), VERSION.exec(floor)];
  if (v === null || f === null) {
    return false;
  }
  for (let i = 1; i <= 3; i += 1) {
    const d = Number(v[i]) - Number(f[i]);
    if (d !== 0) {
      return d > 0;
    }
  }
  return true;
}

/** Checks the host against `manifest`, which must recompute to `digest`, before anything starts. */
export function preflight(
  input: PreflightInput,
  manifest: TargetDeclaration = TARGET_DECLARATION,
  digest: string = TARGET_DECLARATION_DIGEST,
): contracts.Result<PreflightReport, contracts.Refusal> {
  const refuse = (code: string, reason: string, path: string[]) =>
    contracts.err(contracts.refusal(code, reason, path));
  const computed = contracts.digest(manifest);
  if (!computed.ok || computed.value !== digest) {
    return refuse("digest_mismatch", "the target manifest is not the one packed", ["manifest"]);
  }
  if (!atLeast(input.node, manifest.node.floor)) {
    const why = `Node ${input.node} is below the floor ${manifest.node.floor}`;
    return refuse("unsupported_requirement", why, ["runtime", "node"]);
  }
  const { platform } = input.host.facts();
  const { advertised, declared } = manifest.targets;
  if (![...advertised, ...declared].some((t) => t.os === platform)) {
    // Windows and every platform no target names take the support statement's refusal.
    const refusing = sandbox.supportStatement().platforms.find((p) => p.status === "refusing");
    const code = refusing?.status === "refusing" ? refusing.refusal : "os_unsupported";
    return refuse(code, `no target of the reference agent's serves ${platform}`, [
      "host",
      "platform",
    ]);
  }
  const helper = input.host.checkHelper();
  if (helper.state !== "present") {
    return refuse("helper_missing", `the sandbox helper is ${helper.state}: ${helper.reason}`, [
      "host",
      "helper",
    ]);
  }
  if (input.profile.roles.custody?.kind !== manifest.custody.provider) {
    const why = `custody takes ${manifest.custody.provider} only`;
    return refuse("custody_provider_not_admitted", why, ["profile", "roles", "custody", "kind"]);
  }
  const macos = platform === "darwin" ? { macos: input.host.macosFacts() } : {};
  return contracts.ok(Object.freeze({ digest: computed.value, platform, ...macos }));
}
