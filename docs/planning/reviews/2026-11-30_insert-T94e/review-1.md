REVIEW REVISE: 4 blocking and 6 advisory findings, read at e8b5a63. The START file and every pinned input matched its SHA256. I applied ruling 0 throughout. Following your update, T94b's broker-sourced fingerprint case is treated as staying in T94b.
1. **BLOCKING: the T94j order fails twice.** D-T70-8 (DEFERRALS.md:355, T94h's) calls `checkSecretUse` "from the egress decider's path", and the decider is T94j's. D-T82-4 (:420, T94g's) binds "the secret broker's `PlacementCredentials`", which only `mint` returns (`client.ts:205–211, :616–680`). Both rows land before T94j. T94f is clear: its "lease" is the run's ledger lease (D-T78-4) and its broker restart needs only `appended`. T94i is clear: the census's budget call is T94e's meter. No LV leg comes before T95. Text for ledger-lines § 8, T94j: "**Also routed here:** D-T70-8's decider-path `checkSecretUse` clause, and D-T82-4's `PlacementCredentials` clause unless T94g calls T94e's handle at an MCP server's start. Each row takes a dated note, and T94g's and T94h's drafters are told." The coordinator rules on this.
2. **BLOCKING: nobody owns the model placement's `mint`.** L146 puts "the model route's `mint`" in T94e's admission order. But L147, § 5.5, § 6.1 and § 6.2 give `mint` to T94j unqualified, and L431 moves it with deliverable 6. `brokeredHandle` needs `mint`'s credentials (`secrets.ts:428–443`), and T94f's restart repeats it.
   - Add to L139–143: "- the model placement's `load` and `mint` at admission, which `brokeredHandle` takes; T94f's restart repeats them."
   - In L147, § 5.5, § 6.1 and § 6.2, change "`mint` and `revoke`" to "`mint` at a tool placement's dispatch and `revoke` at its settle".
   - Drop L431's ", with the model route's placements' `mint`".
3. **BLOCKING: START item 5, the admission order.**
   - **The records can be ordered without a `kernel` change.** `opened` is synchronous (`assembly.ts:50`). But the composition's own `KernelDeps.ledger.createRun` is awaited before the loop (`kernel.ts:1025–1055`). Inside it the composition can commit the held lifecycle drafts, then `load`, `bind` and the model `mint`. `fingerprints` commits nothing (`client.ts:601–615`).
   - **The handle cannot reach the kernel as written.** `createKernelFromAssembly` copies `KernelDeps.credentials` into the run's kernel (`assembly.ts:93–104`) before the header. The handle's `baseUrl` and placeholders exist only after `load` and `mint` commit (`client.ts:475–509, :636–668`). Also, a `bind` refusal after `ledger.run.started` can no longer refuse the run.
   - **Replace L146's last two sentences with:** "`append` never resolves before its group commits, so `load` and `mint` still record before they push. The broker connects before the compile. Its records wait in `append`, and the composition's `ledger.createRun` commits them after the header group and before the kernel's loop, with `load`, `bind` and the model `mint`. The ADR states how the run's handle reaches `KernelDeps.credentials`, which `createKernelFromAssembly` copies before the header, and the run's outcome when `bind` refuses after the header."
   - **Add a stop item at L223:** "the run's handle, or a `bind` refusal after the header, needs a `kernel` change (a per-run `credentials` or an awaited seam after the header)".
4. **BLOCKING: no composed run is shown with `bindings: []`.** notes.md § 2.4 says the reference agent binds nothing. But a brokered handle needs the model route's binding: `mint` skips unbound routes (`client.ts:625–634`; L144). So every brokered run binds at least one.
   - L164: change "the reference agent's included, whose plan binds no secret" to "the reference agent's, with the model route's one binding".
   - L169: "a run with no binding (deliverable 6's operator-named `direct` run) commits `bindings: []`".
   - L170: add "with the run's bound record withheld, a decided record naming its binding yields one finding". Without it the census check is vacuous, because records of unmatched targets carry no binding (`secrets.ts:517`). The alternative is to route that half to T94j.
5. **Advisory: T94b took no cut, so delete these.** L49's "and the Notes' second cut… (:526)"; L196; L307; L420's "plus about 70…"; L427; and § 6.1's "with T94b's AC5 fingerprint case if T94b cut it". L202 becomes "No test spawns real `sandbox-exec`."
6. **Advisory: lines ruling 0 changes.**
   - L16: "the coordinator's ruling 0 for T94e cut".
   - L42 and L240: cite `2026-11-29-T94e-ruling-0.txt` with its SHA256 (86864443…0498).
   - L105: cite point 2, and delete "If the coordinator rules the clause otherwise, the worker stops".
   - L126: cite point 3, and delete L131.
   - L220–221: delete both stop items; ruling 0 settled them.
   - L230: add "the row does not flip on this reading alone".
   - L235: add "its close and REQ-DX-110's move to T94j".
   - L236: change "the tariff as input" to "the price-to-tariff mapping owed".
   - L147, L232, L250, L344 and L389: "the proposed T94j" becomes "T94j", citing ruling 0, point 1.
   - L175: cite ruling 0, point 4.
   - AC12: add "the gates' move against ADR-297 decision 9" and "`operatorDirect`'s path, `AuthorityConfig.operator.direct`".
   - L432–440: replace the destination options with the ruling's outcome.
   - ledger-lines: L7; § 2's ruling citation; the "(under point 1(a) only)" in §§ 5.4–5.6 and 6.2; § 6.1's parenthesis; § 8's "If the coordinator keeps…".
7. **Advisory: two wrong citations.** At L44 and L208, T94a's deliverable 7 lists are at :367, :369 and :371, not :179, :181 and :183 (those lines are in its Load list). Also cite `budget/src/admission.ts:85`: `tariff_bound_missing` is an existing snake_case code that budget already lists and exports, so T94e adds no code. Item 4 otherwise holds: the meter and guard over SQLite, the 0.8 warning and D-T36-6's reading all match ruling 0.
8. **Advisory: three routing gaps.**
   - ADR-297 decision 9 gives T94e "every credential handle but the model route's". Add: "The ADR lists every other model client the composed run holds, and admits each one the same way, or records that there is none at C0."
   - Add to deliverable 3: "Until T94j binds `leases` and `estimate`, a model request that crosses the broker fails closed `budget_unavailable` (ADR-297 decision 9). No placement is loaded `unmetered`, and the tests run the model on `replayExchanges`."
   - § 5.5 (T94a's note): add "REQ-DX-110's close and its leg row (:394) move to T94j". § 6.1: add "REQ-DX-330 still closes whole at T94i".
9. **Advisory: the size is low.** The rows in notes.md § 3 sum to about 1,365, not 1,315: the custody record is 410 there and 330 in § 7. Finding 3's ordering work and the model `mint` add about 60, so the centre is near 1,400, with about 25% headroom under 1,750. That is credible only with both plan-check cuts ready. Both are sound, since each is a leaf check over parts already bound.
10. **Advisory: collisions in T94c's draft, for its round 2.** L501: "T94e's decider" becomes "T94j's decider". L141 should read "T94e (admission deps and credential admission) and T94j (run-time gates)". Make the same change in its ledger-lines § 8, L144 and L148.

**The records.** The chain row, Plan extensions line, PHASE LOG line (1,663 bytes filled) and two-line CURRENT STATE edit hold, with one fix: § 1's "before row 95f" should read "before row 96", since 95f is not committed then. I ran the validator on e8b5a63 with stub rows 95c and 95d and the insert applied. It gave 0 violations and 54 warnings: the baseline's 50 plus 4. Three are expected because rows have not landed: reqindex on 95c and 95d (stubs), and nextTicket T94e being "not the lowest unlanded row (T94b)". The fourth, reqindex on 95e, is the expected accepted-warning line. History mode `--staged` on the same diff gave 0 violations and 0 warnings.

**Operator-only points:** none.

**What I wrote:** only inside one `mktemp -d` directory under the scratchpad: the archive copies, a `git init` for the staged run, and its TMPDIR and JSON. I deleted it afterwards.