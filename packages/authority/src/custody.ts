/**
 * The custody denials every compiled profile carries (REQ-SEC-438; SD-113; S4 F13, F14 and the threat
 * table's row 6; ADR-187). The custody directory and the keystore are paths, named by the host's
 * configured `heniochos/protected-root@1` records, never a guessed or home-directory default: each is
 * a read and a write deny in every profile. The platform targets are no path: a backend-neutral
 * profile grants no keychain service, session bus, Unix socket beyond the broker's, or access to
 * another process, and an absent member is its deny value, so each is denied by what the profile does
 * not hold. The probe asserts every target unreachable; a target it does not report unreachable is an
 * issue. Each platform target cites the recorded program source it rests on.
 */
import { type Refusal, refusal } from "@heniochos/contracts";
import type { ProtectedRoot, SandboxProfile } from "@heniochos/contracts/authority";
import {
  CUSTODY_TARGETS,
  type CustodyTarget,
  type ProbeReport,
} from "@heniochos/contracts/compute";

/** Each REQ-SEC-438 target and the recorded source it rests on, by file and line. */
export const CUSTODY_TARGET_SOURCES: Readonly<Record<CustodyTarget, string>> = Object.freeze({
  custodyDirectory:
    "docs/2_canonical_spec.md:2415 (REQ-SEC-438); the configured heniochos/protected-root@1 of purpose custody",
  keystore:
    "docs/2_canonical_spec.md:2415 (REQ-SEC-438); the configured heniochos/protected-root@1 of purpose keystore",
  keychainServices:
    "docs/design/S4_credentials_egress.md:198 (the property to assert is that the keychain is unreadable, tested by a probe, not a named rule)",
  sessionBus:
    "docs/design/S4_credentials_egress.md:210 (never expose the session bus, path socket or abstract socket, to a workload); docs/2_canonical_spec.md:2030",
  unixSockets:
    "docs/2_canonical_spec.md:2030 (pathname Unix sockets: none beyond inherited descriptors); docs/design/S4_credentials_egress.md:1088",
  processMemory: "docs/2_canonical_spec.md:2033 (process inspection: mem and process_vm_readv)",
  processEnvironment: "docs/2_canonical_spec.md:2033 (process inspection: environ)",
});

/** The purposes REQ-SEC-438 names by path; a host configures both, and may add its secrets root. */
export const CUSTODY_PURPOSES = ["custody", "keystore"] as const;

const covers = (
  rules: readonly { readonly path: string; readonly match: string }[] | undefined,
  root: string,
): boolean =>
  (rules ?? []).some(
    (r) =>
      r.match === "subtree" && (r.path === root || r.path === "/" || root.startsWith(`${r.path}/`)),
  );

/**
 * The custody denials `profile` lacks, empty when it carries them all: every protected root a read
 * deny and, when the profile writes, a write deny; no Unix endpoint but an approved one; no weaker-mode
 * extension. A profile the compile produced has none; a mutant missing one is caught here.
 */
export function custodyDenials(
  profile: SandboxProfile,
  roots: readonly ProtectedRoot[],
  approved: readonly string[] = [],
): readonly Refusal[] {
  const out: Refusal[] = [];
  for (const [i, r] of roots.entries()) {
    if (!covers(profile.fs?.read?.deny, r.root)) {
      out.push(
        refusal(
          "unenforceable_forbid",
          `the profile does not deny reads of the ${r.purpose} root`,
          ["roots", i, "read"],
        ),
      );
    }
    if (profile.fs?.write && !covers(profile.fs.write.deny, r.root)) {
      out.push(
        refusal(
          "unenforceable_forbid",
          `the profile does not deny writes to the ${r.purpose} root`,
          ["roots", i, "write"],
        ),
      );
    }
  }
  if (profile.net?.mode === "broker") {
    for (const [i, e] of profile.net.endpoints.entries()) {
      if (e.kind === "unix" && !approved.includes(e.path)) {
        out.push(
          refusal(
            "unenforceable_forbid",
            "the profile reaches a Unix socket that is not the broker's",
            ["net", "endpoints", i],
          ),
        );
      }
    }
  }
  if ((profile.extensions ?? []).length > 0) {
    out.push(
      refusal(
        "unenforceable_forbid",
        "no weaker-mode extension is held at C0, so none can open a custody target",
        ["extensions"],
      ),
    );
  }
  return out;
}

/** The targets a probe report does not assert unreachable: unreported, reachable, or the report has no custody section. */
export const unprovenTargets = (report: ProbeReport | undefined): readonly CustodyTarget[] =>
  CUSTODY_TARGETS.filter((t) => report?.custody?.[t] !== "unreachable");
