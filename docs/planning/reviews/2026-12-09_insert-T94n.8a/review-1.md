REVIEW REVISE
1. Blocking, security (Hunt 1). C:87 says `admitCredentialHandle(direct.handle, …)` "decides the mode". But that call returns `ok("brokered")` for any brokered handle without checking `operatorDirect` (`egress/src/secrets.ts:445–463`). A member cast to `kind: "brokered"` would pass (a) unnamed. The client then dials that handle's own `baseUrl` (`model/src/client.ts:510–511`), which bypasses (c), and the run records `brokered`. C:85 compares the mode with `"brokered"` but never says what follows. Fix: refuse it, and add an AC1 leg and mutant A4.
2. Advisory (records). C:91 says "no `exec` grant leaves empty". A server's bindings join the one `bind` (T94n.5b contract :90), so the condition also needs "no MCP server's binding".
3. Advisory. The guard's `beforeModelCall` runs `guard.ts:980–1108`, with the reservation at :1053–1107. The drafts cite :980–1060 at C:65, C:268 and N:63.
4. Advisory (Hunt 5). AC4's rows skip `AUTHORITY_PLACEMENTS`' spawner row (`placement.ts:58–60`, "none at C0", orchestrator).
5. Advisory (scope, Hunt 5). T94n.8's notes § 11.4 includes the eval verifier's run or probed profile (`eval-scorer.ts:252`; T94n.5's case). C:148–157 drop it, and the departures list (C:272–278) doesn't record that. Add it below (re-price it at revision), or record the departure.
6. Advisory (host safety). C:97 has AC4 load `./no-network.js`. If its world reuses T94n.5b's server binding, which connects to the broker's listener, it needs `./loopback.js`, as `composed-exec-credential.test.ts:1` does.
7. Advisory (records). ADR-360's header (C:210) also needs to name:
   - ADR-297 decision 10's "For T94e" consumer, the composed REQ-SEC-521 check;
   - the decisions it amends: ADR-299 decision 11 (:92, "No `direct` handle is built"), ADR-305 decision 11 (:43) and decision 14 (:46).
8. Advisory (records). The T94e amendment (L:53) leaves T94e :256's "once for each run … Its answer is the run's credential mode" standing. The draft calls `admitCredentialHandle` only for a member.
9. Advisory. C:118 says "refused as the ADR names". Name the form instead.
10. Advisory. AC7's 0.17.0 reason (C:195) omits the new `DirectModelRoute` export.
11. Advisory. Under (c) (C:89), a `baseUrl` that does not parse should be refused, not throw inside `admit`.

The other hunts hold: (a)'s record read, (b), (d), (e), (f), relaxations 1 to 5, `RunBroker.base()`, design point 7, and the versions (no `contracts`/egress move). The census needs no entry, because `tooling/kits/census.mjs:200–205` checks only that each registered entry has a call site. The size arithmetic reconciles (501 / 1,403; stop past about 210).
```
C: «`beforeModelCall` :980–1060;» ⇒ «`beforeModelCall` :980–1108;»
C: «The host's `AuthorityConfig.operator` is never read here.» ⇒ «The host's `AuthorityConfig.operator` is never read here. A member whose handle's `kind` answers `brokered` at run time (a cast past the `Exclude`) is refused `credential_mode_refused` at `["credentials"]`: `admitCredentialHandle` admits any brokered handle with no `operatorDirect` check (`egress/src/secrets.ts:445–463`), and the client would dial that handle's own `baseUrl` (`model/src/client.ts:510–511`). So a member's admitted route always records `direct`.»
C: «is refused `destination_mismatch`. The orchestrator then dials only that origin» ⇒ «is refused `destination_mismatch`, as is a `baseUrl` that does not parse as a URL, so `admit` never throws on it. The orchestrator then dials only that origin»
C: «which a `direct` run with no `exec` grant leaves empty» ⇒ «which a `direct` run with no `exec` grant and no MCP server's binding leaves empty [T94n.5b]»
C: «loading `./no-network.js` first. `sdk` gains no checking code.» ⇒ «loading `./no-network.js` first, or `./loopback.js` if its world connects to the broker's listener (as `composed-exec-credential.test.ts:1` does for T94n.5b's server binding). `sdk` gains no checking code.»
C: «and the run is refused as the ADR names.» ⇒ «and the start is refused `credential_mode_refused` at `["credentials"]` after its header.»
C: «  - **Three source mutants** each fail a leg: always `operatorDirect: true` (A1) and `adopter: "standalone"` (A2) fail the start's leg; the host's `AuthorityConfig.operator.direct` read in place of the record (A3) fails the resume's.» ⇒ «  - **A brokered-kind member.** A member under a named handle whose handle is cast to `kind: "brokered"`, with a `baseUrl` at another origin, is refused `credential_mode_refused` before any model call, with nothing sent.\n  - **Four source mutants** each fail a leg: always `operatorDirect: true` (A1) and `adopter: "standalone"` (A2) fail the start's leg; the host's `AuthorityConfig.operator.direct` read in place of the record (A3) fails the resume's; the brokered-kind refusal dropped (A4) fails the brokered-kind leg.»
C: «  - the model's placement.» ⇒ «  - the model's placement;\n  - an eval verifier's run, or its probed profile as T94n.5's case reads it (`eval-scorer.ts:252`; T94n.8's notes § 11.4).»
C: «No sandbox admission is made for the model's placement.» ⇒ «The spawner's row is none at C0 (`placement.ts:58–60`): the run records no spawn.\n    - No sandbox admission is made for the model's placement.»
C: «the oracle's, the server's with its bound preset's network)» ⇒ «the oracle's, the verifier's, the server's with its bound preset's network)»
C: «`ModelRouteRequest` gains a member and `ModelRoute.credentials` widens)» ⇒ «`ModelRouteRequest` gains a member, `ModelRoute.credentials` widens and `DirectModelRoute` is exported)»
C: «ADR-354's [T94n.5b] and ADR-339's interim» ⇒ «ADR-354's [T94n.5b], ADR-297 decision 10's "For T94e" consumer (the composed REQ-SEC-521 check) and ADR-339's interim»
C: «None of those ADRs takes a note (BM-ADR-01).» ⇒ «None of those ADRs takes a note (BM-ADR-01). It also names the decisions it amends: ADR-299 decision 11 (`model(...)` built only `brokeredHandle`; it now builds on a given `direct` member), ADR-305 decision 11 (the proxy's fields read the route's handle, not only a brokered one) and decision 14 (`operatorDirect` read from the run's bound record, not `AuthorityConfig.operator.direct`).»
C: «AC1 with A1 to A3.» ⇒ «AC1 with A1 to A4.»
C: «(`guard.ts:980–1060`)» ⇒ «(`guard.ts:980–1108`)»
C: «The source mutants (A1 to A3,» ⇒ «The source mutants (A1 to A4,»
L: «none is built (:261). Nothing else here changes.» ⇒ «none is built (:261). `admitCredentialHandle` is called only for a route that carries that member, not once for each run (:256); a brokered route's mode is its handle's kind, recorded `brokered` (:265). Nothing else here changes.»
N: «`guard.ts:980–1060`» ⇒ «`guard.ts:980–1108`»
```
Validator: one foreground tree-mode run on the 2aebc8e7 archive copy, with the `mktemp` shim and TMPDIR inside my directory and `--json` to a path there (fill stamp 2026-12-08T03:22:49Z). Every block was placed exactly once: the six chain rows sit at manifest lines 225–230, before row 96 at 231.
- Result: exit 0, no violations, 93 warnings.
- `accepted-warnings.txt` has 87 lines, not 86 as the START says. Its 87th is T94n.6's `reqindex` line, already one of the expected stub lines. All 87 were seen.
- The other 6 are all expected: `reqindex` for T94n.6a, T94n.7 (renamed slug), T94n.7a, T94n.8 and T94n.8a, and the `ledger` line that `nextTicket` 'T94n.8a' is not 'T94n.5b'. No other warning appeared.
- The filled PHASE LOG line is 1,683 bytes (1,660 as written), under 2,048.

Operator points: none. Finding 5 is the coordinator's call (add the verifier or record the departure).

Writes: only inside `/private/tmp/claude-501/s/415467495153/scratchpad/T94n.8a-review-1/`, now deleted. Before the compaction the harness saved two large tool outputs under `~/.claude-episteme-2/projects/-Users-stevenvitali-Heniochos/…/tool-results/`. That was the harness's doing, not a write of mine.