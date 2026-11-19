/**
 * The host the backend runs on (REQ-SEC-110, REQ-ARCH-1104, REQ-POS-613; SD-091; ADR-215): the fixed
 * helper's state, the platform facts a run records, the startup warnings and the macOS support entry.
 * - **The helper.** `/usr/bin/sandbox-exec` counts as present only as a regular, executable file owned
 *   by root and writable by no one else, so a replaced binary is never trusted. Its state is read at
 *   construction (a missing one warns at startup), at every probe and before every command.
 * - **Facts.** The OS product version and build from the system version file, the kernel release and the
 *   architecture. The macOS major is recorded on every run, because OBS-S1-003 re-checks the fixed path
 *   and LV-03 at each one.
 * - **The support entry** is read from T46's `supportStatement` over the live legs' outcomes, never
 *   written by hand: macOS 14.4 on arm64 is the one release the statement names (claimed once LV-03
 *   passes, pending until then), and any other release is a declared, unverified tier.
 */
import { readFileSync, statSync } from "node:fs";
import { arch, platform, release } from "node:os";
import { type LegEvidence, type PlatformFacts, supportStatement } from "../support.js";
import { SANDBOX_EXEC } from "./spawn.js";

export type HelperState =
  | { readonly state: "present" }
  | { readonly state: "missing" | "untrusted"; readonly reason: string };
/** What the probe and a run record about the host: Node's platform and architecture names, the OS product version and build, and the kernel release. */
export interface MacosFacts extends PlatformFacts {
  readonly build?: string;
  readonly kernel: string;
}
export interface StartupWarning {
  readonly code: "helper_missing" | "os_unsupported";
  readonly message: string;
}
export type MacosSupportEntry = {
  readonly platform: string;
  readonly status: "claimed" | "pending" | "declared-unverified";
  readonly version: string | null;
  readonly legs: readonly { readonly leg: string; readonly outcome: string }[];
};

const SYSTEM_VERSION = "/System/Library/CoreServices/SystemVersion.plist";

/** The fixed helper's state: a root-owned regular file, executable, writable by its owner only. */
export function checkHelper(stat: typeof statSync = statSync): HelperState {
  let s;
  try {
    s = stat(SANDBOX_EXEC);
  } catch {
    return { state: "missing", reason: `${SANDBOX_EXEC} is not present` };
  }
  if (!s.isFile() || (s.mode & 0o111) === 0) {
    return { state: "missing", reason: `${SANDBOX_EXEC} is not an executable file` };
  }
  if (s.uid !== 0 || (s.mode & 0o022) !== 0) {
    return {
      state: "untrusted",
      reason: `${SANDBOX_EXEC} is not owned by root or is writable by another user`,
    };
  }
  return { state: "present" };
}

/** The host's facts; the product version and build from the system version file, when it reads. */
export function macosFacts(
  read: (path: string) => string = (p) => readFileSync(p, "utf8"),
): MacosFacts {
  let plist = "";
  try {
    plist = read(SYSTEM_VERSION);
  } catch {
    plist = "";
  }
  const key = (k: string) =>
    new RegExp(`<key>${k}</key>\\s*<string>([0-9A-Za-z.]{1,32})</string>`, "u").exec(plist)?.[1];
  const version = key("ProductVersion");
  const build = key("ProductBuildVersion");
  return {
    os: platform(),
    arch: arch(),
    kernel: release(),
    ...(version ? { version } : {}),
    ...(build ? { build } : {}),
  };
}

/** The startup warnings for a missing dependency (REQ-POS-613): the helper, or a platform this backend does not serve. */
export function startupWarnings(
  facts: PlatformFacts,
  helper: HelperState,
): readonly StartupWarning[] {
  if (facts.os !== "darwin") {
    return [
      {
        code: "os_unsupported",
        message: "the macOS sandbox backend serves only macOS; every restricted command is refused",
      },
    ];
  }
  return helper.state === "present"
    ? []
    : [
        {
          code: "helper_missing",
          message: `${helper.reason}; every restricted command is refused until it is restored`,
        },
      ];
}

/** This host's entry in the C0 support statement: the release the statement names for it, or a declared unverified tier. */
export function supportEntry(facts: PlatformFacts, evidence: LegEvidence = {}): MacosSupportEntry {
  const statement = supportStatement(evidence);
  const version = facts.os === "darwin" && typeof facts.version === "string" ? facts.version : null;
  const name =
    version === "14.4" && facts.arch === "arm64"
      ? "macos-14.4-arm64"
      : `macos-${version?.split(".")[0] ?? "unknown"}`;
  const listed = statement.platforms.find((p) => p.platform === name);
  if (listed && (listed.status === "claimed" || listed.status === "pending")) {
    return {
      platform: name,
      status: listed.status,
      version,
      legs: "legs" in listed ? listed.legs : [],
    };
  }
  return { platform: name, status: "declared-unverified", version, legs: [] };
}
