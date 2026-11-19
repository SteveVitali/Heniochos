/**
 * The C0 support statement and platform dispatch (SD-091; ADR-177; REQ-ARCH-1203, REQ-ARCH-1005; spec
 * §3.7, §7.1). The statement claims only platforms whose live legs passed: macOS 14.4 arm64 on LV-03,
 * and Linux, in the measured mode on a recorded image, only once LV-12 passes; until then Linux, and
 * macOS 15, 26 and 27, are declared unverified tiers. Windows refuses sandboxed execution with a typed
 * reason, because no C0 backend ships a helper or MXC; its refusal is verified only by a passing LV-14,
 * and an engine start failure on the Windows runner is "refusal unverified" (OQ-22). The claimed
 * entries fill `RoundOneExit.platformsClaimed` (T17). Dispatch sends macOS to the macOS backend and
 * Linux to the Linux satellite, and refuses every other platform; no remote backend is dispatched.
 */
import type { EvidenceOutcome, Refusal } from "@heniochos/contracts";
import type { SandboxProvider } from "./provider.js";
import { deepFreeze, refuse } from "./refusals.js";

/** The host as the composition reports it: Node's platform and architecture names, and the OS product version when known. */
export interface PlatformFacts {
  readonly os: string;
  readonly arch: string;
  readonly version?: string;
}
/** The live-leg outcomes the statement is built from; a leg not given has not passed. */
export interface LegEvidence {
  readonly "LV-03"?: EvidenceOutcome;
  readonly "LV-12"?: {
    readonly outcome: EvidenceOutcome;
    readonly image: string;
    readonly mode: "full" | "partial";
  };
  readonly "LV-14"?: EvidenceOutcome | "engine-start-failed";
}
type Leg = { readonly leg: string; readonly outcome: EvidenceOutcome };
export type PlatformSupport =
  | {
      readonly platform: "macos-14.4-arm64";
      readonly status: "claimed" | "pending";
      readonly legs: readonly Leg[];
    }
  | {
      readonly platform: "macos-15" | "macos-26" | "macos-27";
      readonly status: "declared-unverified";
    }
  | { readonly platform: "linux"; readonly status: "declared-unverified"; readonly until: "LV-12" }
  | {
      readonly platform: `linux-${string}`;
      readonly status: "claimed";
      readonly mode: "full" | "partial";
      readonly legs: readonly Leg[];
    }
  | {
      readonly platform: "windows";
      readonly status: "refusing";
      readonly refusal: "os_unsupported";
      readonly verification: "refusal-verified" | "refusal-unverified";
    };
/** The C0 statement: each platform's status, and C0 extension admission (the tree digest and no install scripts only). */
export interface SupportStatement {
  readonly tier: "C0";
  readonly platforms: readonly PlatformSupport[];
  readonly extensions: "digest-only";
}

const IMAGE = /^[a-z0-9][a-z0-9._-]*$/u;

/** The statement over the legs' outcomes. */
export function supportStatement(evidence: LegEvidence = {}): SupportStatement {
  const mac = evidence["LV-03"];
  const linux = evidence["LV-12"];
  const win = evidence["LV-14"];
  const linuxEntry: PlatformSupport =
    linux?.outcome === "passed" && IMAGE.test(linux.image)
      ? {
          platform: `linux-${linux.image}`,
          status: "claimed",
          mode: linux.mode,
          legs: [{ leg: "LV-12", outcome: "passed" }],
        }
      : { platform: "linux", status: "declared-unverified", until: "LV-12" };
  return deepFreeze({
    tier: "C0",
    platforms: [
      {
        platform: "macos-14.4-arm64",
        status: mac === "passed" ? "claimed" : "pending",
        legs: mac ? [{ leg: "LV-03", outcome: mac }] : [],
      },
      ...(["macos-15", "macos-26", "macos-27"] as const).map((platform) => ({
        platform,
        status: "declared-unverified" as const,
      })),
      linuxEntry,
      {
        platform: "windows",
        status: "refusing",
        refusal: "os_unsupported",
        verification: win === "passed" ? "refusal-verified" : "refusal-unverified",
      },
    ],
    extensions: "digest-only",
  } satisfies SupportStatement);
}

/** The claimed platforms with their legs: the input `roundOneExit` turns into `platformsClaimed`. */
export function platformsClaimed(
  statement: SupportStatement,
): readonly { readonly platform: string; readonly legs: readonly Leg[] }[] {
  return statement.platforms.flatMap((p) =>
    p.status === "claimed" ? [{ platform: p.platform, legs: p.legs }] : [],
  );
}

/** The backend for this host: macOS and Linux each to their injected provider, and every other platform refused, Windows included. */
export function dispatchPlatform(
  facts: PlatformFacts,
  providers: { readonly macos?: SandboxProvider; readonly linux?: SandboxProvider },
): { readonly backend: "macos" | "linux"; readonly provider: SandboxProvider } | Refusal {
  const backend = facts.os === "darwin" ? "macos" : facts.os === "linux" ? "linux" : null;
  if (!backend) {
    return refuse(
      "os_unsupported",
      facts.os === "win32"
        ? "Windows has no C0 sandbox backend, so sandboxed execution is refused"
        : "no C0 sandbox backend serves this platform",
      ["platform", "os"],
    );
  }
  const provider = providers[backend];
  return provider
    ? { backend, provider }
    : refuse("backend_missing", `no ${backend} backend was given`, ["deps", backend]);
}
