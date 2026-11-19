/**
 * The `RoundOneExit` record (SD-183; spec §3.2, REQ-ARCH-1502). Each requirement carries one of five
 * statuses, and `platformsClaimed` lists only platforms whose legs all passed. This module only
 * checks and renders the record; the GATE-LIVE-1 run fills it, and nothing here assigns a status.
 */
import type { EvidenceOutcome, Issue, Result } from "@heniochos/contracts";
import { err, ok } from "@heniochos/contracts";

export const EXIT_STATUSES = ["pass", "hold", "not-live", "platform-held", "release-gate"] as const;
export type ExitStatus = (typeof EXIT_STATUSES)[number];
/** The macOS host platform, or a Linux image by its recorded name. */
export type ExitPlatform = "macos-14.4-arm64" | `linux-${string}`;

export interface RoundOneExit {
  readonly gate: "GATE-LIVE-1";
  readonly perRequirement: ReadonlyMap<string, ExitStatus>;
  readonly platformsClaimed: readonly ExitPlatform[];
}

/** A platform offered for the claim, with the outcome of each of its legs. */
export interface PlatformLegs {
  readonly platform: string;
  readonly legs: readonly { readonly leg: string; readonly outcome: EvidenceOutcome }[];
}

const PLATFORM = /^(?:macos-14\.4-arm64|linux-[a-z0-9][a-z0-9._-]*)$/u;

/** Builds the record, refusing a status outside the five, a repeated requirement, and any platform with a leg that did not pass. */
export function roundOneExit(
  statuses: Iterable<readonly [string, string]>,
  platforms: readonly PlatformLegs[],
): Result<RoundOneExit, readonly Issue[]> {
  const issues: Issue[] = [];
  const perRequirement = new Map<string, ExitStatus>();
  for (const [requirement, status] of statuses) {
    if (perRequirement.has(requirement)) {
      issues.push({
        code: "exit_requirement_repeated",
        path: ["perRequirement", requirement],
        message: "a requirement has one exit status",
      });
    } else if (!(EXIT_STATUSES as readonly string[]).includes(status)) {
      issues.push({
        code: "exit_status_unknown",
        path: ["perRequirement", requirement],
        message: "an exit status is pass, hold, not-live, platform-held or release-gate",
      });
    } else {
      perRequirement.set(requirement, status as ExitStatus);
    }
  }
  const platformsClaimed: ExitPlatform[] = [];
  platforms.forEach((p, i) => {
    if (!PLATFORM.test(p.platform)) {
      issues.push({
        code: "platform_unknown",
        path: ["platformsClaimed", i],
        message: "a claimed platform is macos-14.4-arm64 or linux-<recorded image>",
      });
    } else if (!p.legs.length || p.legs.some((l) => l.outcome !== "passed")) {
      issues.push({
        code: "platform_leg_not_passed",
        path: ["platformsClaimed", i],
        message: "a platform is claimed only when every one of its legs passed",
      });
    } else if (platformsClaimed.includes(p.platform as ExitPlatform)) {
      issues.push({
        code: "platform_repeated",
        path: ["platformsClaimed", i],
        message: "a platform is claimed once",
      });
    } else {
      platformsClaimed.push(p.platform as ExitPlatform);
    }
  });
  if (issues.length) {
    return err(issues);
  }
  return ok(
    Object.freeze({
      gate: "GATE-LIVE-1",
      perRequirement: new Map([...perRequirement].sort(([a], [b]) => (a < b ? -1 : 1))),
      platformsClaimed: Object.freeze(platformsClaimed),
    }),
  );
}

/** Plain text: the gate, the claimed platforms, a count per status, then one line per requirement with its own status word. */
export function renderRoundOneExit(exit: RoundOneExit): string {
  const tally = EXIT_STATUSES.map(
    (s) => `${s} ${[...exit.perRequirement.values()].filter((v) => v === s).length}`,
  ).join(", ");
  const lines = [...exit.perRequirement].map(
    ([requirement, status]) => `${requirement}  ${status}`,
  );
  return `${[
    `${exit.gate} round-one exit`,
    `platforms claimed: ${exit.platformsClaimed.join(", ") || "none"}`,
    tally,
    ...lines,
  ].join("\n")}\n`;
}
