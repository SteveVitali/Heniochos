# ADR-258: The sandbox loopback probe's retry after a host change

- **Status:** Accepted
- **Date:** 2026-11-25
- **Ticket:** T77a
- **Rulings:** coordinator rulings 1 and 2 for T77a, on the operator's answers. It amends T61's `ac1.network-broker-port-only` case, not its rule.
- **Requirement ids:** REQ-SEC-409 and REQ-SEC-417, the broker-only network of T61's macOS backend, as that case holds them at fixture layer (ADR-216). No requirement's meaning changes.
- **Spec:** none names the case's probe. ADR-216 records the rule `(remote ip "localhost:<port>")`, and ADR-217 the local backend.

## Context

At 2026-11-23 08:52 local time Apple installed XProtectPlistConfigData 5377 and XProtectPayloads 171 on the build host, and the host rebooted at 08:53. macOS is unchanged at 14.4 (23E214), Darwin 23.4.0, with SIP enabled and the application firewall off. On 2026-11-21, T77a's gate run 2 passed every sandbox case on both Node lines. On 2026-11-25, gate run 3's matrix failed one case on both lines: `packages/sandbox/test/macos/cases.ts` › `ac1.network-broker-port-only` › "the broker's loopback port is reachable". `packages/sandbox` was unchanged since T61.

**The repro**, with no build code: a five-line SBPL profile under `/usr/bin/sandbox-exec` (`(version 1)`, `(deny default)`, `(import "system.sb")`, `(allow process-exec)`, `(allow process-fork)`, `(allow file-read*)`, plus one network rule) runs `/usr/bin/nc -z -w 5 127.0.0.1 <port>` against a fresh loopback listener.
- At 09:05Z, `(allow network-outbound (remote ip "localhost:<port>"))` was denied 4 of 4: the probe, the case alone, and both matrix lines.
- At the same time, `(remote tcp "localhost:<port>")` and `(remote ip "*:<port>")` connected. An unrestricted `(allow network-outbound)` connected, and no rule at all was denied.

**Measured afterwards** (diagnostic runs, never counted):
- The worker's probes, 09:16Z to 09:21Z:
  - the tcp form failed 1 of 12 back to back, 0 of 15 interleaved and 1 of 25 in a later loop, plus once in a combined probe;
  - the ip form failed 1 of 15.
- The coordinator's 80-connect probe at about 09:20Z: tcp failed 1 of 40, ip 0 of 40.
- In the case itself: with the tcp rule, the first suite run failed and the case alone went fail, pass, pass, pass. After the reversion, the retry logged a denied first attempt and a connected second one, twice in a row.

**The kernel's log line** for a failing connect is `kernel … (Sandbox) Sandbox: nc(60405) deny(1) network-outbound remote:*:52509`. The kernel judged a wildcard remote, not 127.0.0.1, so no loopback grant of either form matches it. A `*` host does match, which is why `(remote ip "*:<port>")` passed.

The denial fails closed: the box is never more open than its profile. But a test that proves the broker port is reachable fails intermittently.

## Decision

1. **The tcp form was tried and reverted.** Coordinator ruling 1, on the operator's answer received 2026-11-25T09:14:47Z, "Fix inside T77a (Recommended)", rendered the broker rule as `(remote tcp "localhost:<port>")`. That is narrower: TCP only, the same host and port. The measurements then showed that the denial does not depend on the rule's form. Coordinator ruling 2 reverted the rule to T61's `(remote ip "localhost:${p}")` byte for byte (`packages/sandbox/src/macos/profile.ts:217`), so no rendered profile changes. It also dropped the UDP-denied check ruling 1 had added, because under the ip form UDP to the broker port is allowed by design.
2. **The retry, on the operator's answer** received 2026-11-25T09:23:40Z: "Retry in test, record a finding (Recommended)". In `ac1.network-broker-port-only`, only the positive probe ("the broker's loopback port is reachable") tries up to 3 times.
   - The attempts run immediately, with no wall-clock wait between them.
   - The check passes on the first attempt that connects, and fails only if all 3 are denied.
   - Each attempt logs one line, `ac1.network-broker-port-only: broker probe attempt <n> of 3: exit <code>`, so a retry is visible in the gate's output and never silent. A failing check also names the last attempt's stderr, as every case does.
   - The two negative checks (another loopback port; the broker port with no network member) stay one strict attempt each, so a denial is never retried into a pass.
3. **The finding.** A LEDGER OPEN FINDINGS line records the host's intermittent, fail-closed denial, its rates and log line, and this retry. LV-03 (T61's live leg, D-T61-1: T102, then T121) re-measures the rate on the operator's runner and decides whether the product needs a client-side retry when the broker connect is denied.
4. **The version.** `pnpm semver` sizes the change as none (a test-only change), so `sandbox` stays at 0.4.1.

## Consequences

- T77a's gate no longer depends on a single loopback connect. A broker port that is truly blocked still fails the case: three denials in a row.
- The product is unchanged. A sandboxed workload's connect to the broker can still be denied intermittently on this host. That is fail-closed, and it is LV-03's to measure.
- **The sandbox tests depend on the host's sandbox semantics.** A future macOS or XProtect update can change them again without any change to the code, as this one did. A case that starts failing after a host update is first reproduced outside the build, as here.

## Alternatives considered

- **`(remote tcp "localhost:<port>")`** (ruling 1): narrower, but no more reliable; it failed at about the same rate.
- **`(remote ip "*:<port>")`**: it passes the wildcard the kernel logs, but it widens the grant to every host's port. Refused by ruling 1.
- **Waiting on a host update, or a reboot**: no bound on when, and the rate already varied within minutes.
- **A retry in the product's broker client**: a product change, to be decided on LV-03's live measurement, not in a budget ticket.

## Revisit trigger

- LV-03's runner measurement: if the denial persists there, a product-side retry or another rule form is decided then.
- A host update after which the case's attempt logs show no denial over a gate's runs: the retry may then be removed in its own commit.
- Any negative check in the macOS cases begins to fail intermittently.
