REVIEW REVISE

1. **BLOCKING. AC7 forbids the lockfile change that deliverable 7 allows.** Draft L288 forbids any change to `pnpm-lock.yaml`. But L189 and L193, applying ruling 1 point 4, allow the testkit importer's entry. A worker who adds the testkit devDependency would then fail AC7. In L288, replace "`pnpm-lock.yaml`, or the three bounds;" with "`pnpm-lock.yaml` beyond the testkit importer's entry (deliverable 7), or the three bounds;". In L289, replace "other than `static.test.ts`'s extension;" with "other than `static.test.ts`'s extension and the new session cases and helpers in `cases.ts` and `support.ts`, with no existing case changed;".
2. **ADVISORY. AC8 has no rule for a child that goes past its cap.** krn-221 took 576 s and 598 s at T81's gate 4. Its two-thirds trigger is 600 s, and its bound is 900 s (ADR-267:58–61). This ticket adds a second `tools` kit child, and the bounds are frozen (L194). After "fires ADR-267's revisit trigger, and the run ledger records it.", add: "A kit child or krn-221 past its cap is a timeout, rerun once and load-attributed, as at T81a; no bound is raised here."
3. **ADVISORY. A failed satellite kit may not appear in the whole-tree case's message.** `failedCases` in `tooling/test/standalone.test.mjs:49–55` reads only each part's top-level `failed` and `cause`. Append to D5's second bullet (L155): "The whole-tree case's message (`failedCases`, `standalone.test.mjs:49–55`) names a member kit's failed cases and its cause too."
4. **ADVISORY. Host safety.** Every macOS backend test imports `no-network.js` first (`packages/sandbox/test/macos/no-network.ts`), but D3's tooling test has no such guard for its own process.
   - Add to L140: "The test's own process dials nothing: before its other imports it replaces the connecting entry points as `packages/sandbox/test/macos/no-network.ts` does, keeping `net.createServer` for its listeners."
   - In L121, after "teardown that asserts every process group gone", add: ", signalling only the groups its fence registry recorded".
5. **ADVISORY. The per-id stamp lines do not name T82's part.** Ruling 1 says each ticket stamps the split ids as parts, "naming the part the other holds". L338–340 name only T82a's part. Append before each closing ")":
   - L338: "; T82 holds the in-client refusal when the seam reports a profile it cannot enforce"
   - L339: "; T82 holds the in-client allowlist, no keystore path or key material it sends, and destination-bound `secret.use`"
   - L340: "; T82 holds the in-client allowlist, the header-annotation exclusion and the HTTP+SSE refusal"
6. **ADVISORY. Corrections.**
   - SD-174 is T1's (ADR-010, Ticket T1; `002_T1…md:35`), not T15's. In L103, write "T1 (SD-006, SD-174; ADR-006, ADR-010…)" and "T15 (SD-013; ADR-087, ADR-088…)". In L363, write "SD-001, SD-004, SD-006, SD-174 (T1)" and "SD-013 (T15)".
   - The session spawns under the spawn-environment contract (ADR-055:43), so add "SD-176 (T10)" to L362.
   - `KRN_221_TIMEOUT_MS` is at `whole-tree.mjs:10`, not :9 (L85).
   - D2's check list (L126) leaves out `env_name_conflict` (`sandbox.ts:450–458`). After "no credential in the argv or the environment", add ", no name in both the allowlist and the credential environment".
   - In the T82 note (ledger-lines L43), replace "and its LV-11 closure is T82a's row" with "and § Out of scope's LV-11 closure (T121) is T82a's row".

**Holds** (checked at 3afea01):
- Rulings 0 and 1 are applied: all nine round-1 findings, the three type names, the re-confirm checks, the T106 note dropped, and the operator's REQ-KRN-405 answer quoted verbatim (L146, AC10). Every line cite I checked matches.
- Fidelity to the split: every item in ruling 1's "MOVES TO T82a" list is placed and cited from T82's text. Nothing is orphaned or claimed by both. The seam is named the same way throughout. T82a stays out of `contracts`, `tools` and `tools-mcp` `src`, bodies, schemas and kind tables.
- The spec rows, their Appendix A rows and AC9 agree. INJ-07q and HOST-07r serve only clauses T82 keeps. The composed run is macOS (T94:14).
- The backend session can share `handle()`'s rendered profile, the fence registry and `buildEnvironment`. A second `spawn` in `spawn.ts` stays inside `spawnFindings` (static.test.ts:35–120), and `close()` (:624–626) must gain the group kill, as D1 states.
- krn-221: at 3afea01 only `model` has two members, and only `model-aisdk` has a kit. So only `tools` will have two kits, and no landed part's details or verdict change. arch-901 reads any member's kit (standalone.mjs:490). R9 still reads `tools` as `example-not-landed`.
- The packed install: T1's harness installs from an empty store with `--offline` and has no seed option (harness.mjs:114–151), so the drafter is right. Form (a) is T72's landed form (packed.test.ts:53–57) and is well defined. The stop rule is placed correctly. No package, version or licence is added.
- Feasibility: the budget is credible but sits at the cap, and the backend session's 230 lines is the softest figure. A fallback cut is stated. Every AC carries its layer, and the universal phase-gate AC and the style-gate clause are present.
- The records: the chain row and CURRENT STATE edit are right, and the PHASE LOG line is 1,754 bytes once filled. No later contract, DEFERRALS row or HUMAN or GATE marker names T82 as the source of a moved item. Only the landed T69 does (lines 45 and 89), and AC10 covers that.

**check-build-memory** (scratch copy of `git archive 3afea01` plus the drafts, TMPDIR and `--json` inside it): 0 violations and 29 warnings. They are the 24 accepted lines, exactly the four drafted reqindex lines, and the expected `ledger` warning: "nextTicket 'T82a' is not the lowest chain row that has not landed ('T82' …)", because T82 has not landed at 3afea01.

**Operator only:** nothing new. If the S2 ambient-context stop fires (the client library's closure loads `node:async_hooks` or `node:diagnostics_channel`), whether S2's probe may accept that load is the operator's decision.

**Writes:** only the allowed `mktemp -d` scratch copy, now deleted. The harness also saved the backgrounded validator's output in its own tasks directory.