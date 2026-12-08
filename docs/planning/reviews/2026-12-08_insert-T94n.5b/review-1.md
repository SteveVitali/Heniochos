REVIEW REVISE

1. **BLOCKING: the push leaves out a server that has network (deliverable 4, contract :93; reading 7, :272; ledger-lines § 4.4 T94m.2 note, :70).**
   - The draft pushes only a server "whose loaded policy holds a route". Under design point 1, a server with a bound preset and no grant, or one whose grant the tiers give to the model or `exec`, still compiles credentialed routes. So `profileFor` gives it the broker's network (`compile.ts:180–190` at 848e39a5), but its loaded policy holds no route and it is never pushed.
   - Its refusals are then keyed on `p.turn ?? ""` and never reset by turn. The third posts `turn: null` (`egress/src/broker.ts:366`, :372), and the interrupt binding drops a null turn (`run-broker.ts:246`).
   - So the server can be refused without limit and nothing interrupts it. That breaks ADR-331 decision 4 ("where one gains egress") and the per-turn refusal count.
   - Fix: push on compiled egress, not on the loaded policy, plus an AC5 leg and mutant. Size grows by about 23 lines at the middle (about 64 at 2.8 times; whole about 1,268, under 1,750). Block lines 5, 9, 12, 14, 17.
2. **Advisory: AC4 names the wrong world (:148, :152; Load :64).**
   - `composed-secret-use.test.ts`' `credentialed` world uses an asking preset with `net.connect` grants, so it takes T94l.1's miss path, not the credential mode.
   - The credential mode's world is `composed-exec-credential.test.ts`: `posting` :32–77; first case :81–96, which reads `[[1,"permit",["secret.use"]]]`; revoked case :98–119. Lines 2, 7, 8.
3. **Advisory: "It amends nothing landed" (:244) is wrong (AC8 :187–193; ledger-lines :92).**
   - ADR-318 decision 6 gives grants "the model placement's, else the run's `exec` placement's" only.
   - ADR-321 decision 8 says an `mcp-stdio` placement "compiles no egress, so its network is `none`", and decision 14 says "no `secret.use` grant binds over it".
   - ADR-321's Revisit trigger is met: "`authority` compiles an `mcp-stdio` placement's egress".
   - Under BM-ADR-01 the new ADR states these in its own header. Lines 10, 11, 16.
4. **Advisory: ledger-lines :91 contradicts ruling 1, point 5.** T94n.5a's contract already names T94n.5b (:17, :143, :272). Lines 15, 18.
5. **Advisory: T94n.5a's exclusion is never stated.** T94n.5a :108 says a script call mints nothing (`run-tools.ts:691–693`), so no server binding reaches a script. Deliverable 3 (:92) should keep it. Line 4.
6. **Advisory: compile precision (deliverable 1 :73; AC1 :130).**
   - `add` (:204–231) also pushes the grant's destination and can push an `unenforceable_bound` issue for this placement. Literals should come from `IP` (:130) alone, not through `add`.
   - The `net.connect` literal mutant can only fail if that grant's IP is not also a `net.fetch` grant's IP. Lines 3, 6.
7. **Advisory: anchors (Load :51, anchors :305).** T94n.5 changes `authority/src/compile.ts` (`PlacementInput`, `profileFor`; its contract :103, :108). T94n.5a changes `composed-run.ts` and `run-tools.ts` (its :363). Lines 1, 13.

**Verified correct, no change needed:**
- the compile's form; the `compile.test.ts:204–209` change, and that no other landed assertion moves;
- the versions: `authority` 0.11.1 patch (T94n.4a's 0.9.1 precedent); `sdk` 0.16.0 `signature-changed` on `mcp.presets` alone; the `^0.11.0` range;
- `presets` at the start, the resume and R21, and the unknown key's refusal; the tiers;
- the loads with an origin; T94n.4c's check answers only consults with no origin (`run-egress.ts:221–249` at 92d070a5);
- the census (`census.test.ts:77`, `census-world.ts:294`);
- every amendment note's citation, including T94n.4c :312 at 92d070a5 (matches its `final/` stub); the chain row, the 37th Plan extensions line naming T94n.6, and `nextTicket` T94n.5b;
- no repeated notes against DEFERRALS at 848e39a5, T94n.5's final or T94n.5a's applied ledger lines;
- the size arithmetic. 2.8 times is credible next to T94n.4b's 2.85, and is conservative against T94n.4c's about 1.93. The checkpoint at 159 (about 445) and the stop past about 647 are right. Smallest move if the whole passed 1,750: AC2's resume legs to T94n.7 (about 73).
- The PHASE LOG line is 1,608 bytes as written and 1,632 filled, under 2,048.

**Validator (run once, tree mode, d689ffb0 archive):**
- Stubs and drafts each placed once, in order after DOC.0's row. Exit 0, "no violations (87 warning(s))".
- `accepted-warnings.txt` now has 84 lines (SHA256 `5e2f49e2…8fecc8`; its last line is T94n.5's reqindex line), and all 84 were seen.
- 3 lines are not on the list: `~ ledger: LEDGER nextTicket 'T94n.5b' is not the lowest chain row that has not landed ('DOC.0'; …)`, and the reqindex lines for `095n_T94n.5a__skill-script-execution.md` and `095n_T94n.5b__credentialed-mcp-egress.md`. Nothing else.

All 18 replacements were applied in order to scratch copies; each old string occurred exactly once.
```
C: «T94n.5 changes `composed-run.ts` and `composed-resume.ts` [T94n.5]; so their lines move):» ⇒ «T94n.5 changes `authority/src/compile.ts` (`PlacementInput.readOnly`, `profileFor`), `composed-run.ts` and `composed-resume.ts` [T94n.5]; T94n.5a changes `composed-run.ts` and `run-tools.ts` [T94n.5a]; so their lines move):»
C: «`composed-exec-turn.test.ts` (:1–58),» ⇒ «`composed-exec-credential.test.ts` (`posting` :32–77, the first case :81–96, the revoked case :98–119), `composed-exec-turn.test.ts` (:1–58),»
C: «the IP literals of the version's `net.fetch` grants, as `add` collects them (:221–223), never a `net.connect` grant's.» ⇒ «the IP literals of the version's `net.fetch` grants, tested by `IP` (:130) as `add` tests them (:221–223) but never through `add`, which also pushes the grant's destination and can push its `unenforceable_bound` issue for this placement (:204–231); never a `net.connect` grant's.»
C: «`egress`' and `tools-mcp`'s `src` do not change.» ⇒ «`egress`' and `tools-mcp`'s `src` do not change. A skill script's call mints nothing, since `seams`' credential condition excludes it (`run-tools.ts:691–693` at 848e39a5; T94n.5a deliverable 3 [T94n.5a]), so no server's binding reaches a script's command, and this ticket keeps that exclusion.»
C: «A networked server's placement, one whose loaded policy holds a route, joins the turn's push:» ⇒ «A networked server's placement, one whose compiled egress holds a route (so `profileFor` gives it the broker's network, `compile.ts:180–190`), joins the turn's push, whether or not design point 1 leaves its loaded policy a route:»
C: «A `net.connect` grant (decision 1's shape) and a `net.fetch` grant compile no destination on it.» ⇒ «A `net.connect` grant (decision 1's shape), on an IP literal no `net.fetch` grant names, and a `net.fetch` grant compile no destination on it.»
C: «in `composed-secret-use.test.ts`' world (`credentialed`, from :90; its first case, :155–172).» ⇒ «in the credential mode's world, `composed-exec-credential.test.ts` (`posting`, :32–77; its first case, :81–96, one `secret.use`-only permit before the injection), not `composed-secret-use.test.ts`' `credentialed` world, whose asking preset takes T94l.1's miss path.»
C: «(`authority.revoke(id, "operator")`, as :175–198)» ⇒ «(`authority.revoke(id, "operator")`, as `composed-secret-use.test.ts:175–198` and `composed-exec-credential.test.ts:98–119` revoke it)»
C: «  - Two mutants each fail: no push for a server's placement, and a push at its open only.» ⇒ «  - AC4's no-grant server is pushed at its open and at the second opening, as the granted server is.\n  - Three mutants each fail: no push for a server's placement, a push at its open only, and a push only for a server whose loaded policy holds a route.»
C: «  - the version moves, and the readings for REC.2.» ⇒ «  - the version moves, and the readings for REC.2;\n  - in its own header, that it amends ADR-318 decision 6 and ADR-321 decisions 8 and 14, and meets ADR-321's Revisit trigger.»
C: «It amends nothing landed. Its consumers are:» ⇒ «It amends ADR-318 decision 6 (a third tier: the first configured `mcp-stdio` placement that declares the grant's destination) and ADR-321 decisions 8 and 14 (an `mcp-stdio` placement may compile routes, take the broker's network and hold a binding), and meets ADR-321's Revisit trigger ("`authority` compiles an `mcp-stdio` placement's egress"). It says so in its own header, and neither takes a note (BM-ADR-01). Its consumers are:»
C: «  7. **The push for a networked server's placement,** at its open» ⇒ «  7. **The push for a networked server's placement** (one whose compiled egress holds a route, whether or not its loaded policy keeps one), at its open»
C: «where `run-broker.ts`, `composed-run.ts` and `composed-resume.ts` have moved [T94n.4c] [T94n.5];» ⇒ «where `run-broker.ts`, `composed-run.ts`, `composed-resume.ts`, `run-tools.ts` and `authority/src/compile.ts` have moved [T94n.4c] [T94n.5] [T94n.5a];»
L: «a server's placement whose loaded policy holds a route is pushed at its open» ⇒ «a server's placement whose compiled egress holds a route, whether or not its loaded policy keeps one, is pushed at its open»
L: «- **T94n.5a's** is not read by this drafter [T94n.5a]; if it names the MCP egress, the coordinator re-points it here.» ⇒ «- **T94n.5a's** needs none: it already gives this ticket the credentialed MCP egress and keeps a script's call from minting (:17, :108, :143, :272), by ruling 1 for T94n.5b, point 5.»
L: «- **ADR-331, ADR-348 and ADR-351** take no note (BM-ADR-01); T94n.5b's ADR records what each gave T94n.5.» ⇒ «- **ADR-318, ADR-321, ADR-331, ADR-348 and ADR-351** take no note (BM-ADR-01); T94n.5b's ADR records what each gave T94n.5, and its header states that it amends ADR-318 decision 6 and ADR-321 decisions 8 and 14.»
N: «  - `openPlacement` of a networked server pushes the current turn» ⇒ «  - `openPlacement` of a networked server (one whose compiled egress holds a route, whether or not design point 1 leaves its loaded policy one; review 1, finding 1) pushes the current turn»
N: «6. **T94n.5a's contract is unread.** If it names the MCP egress or T94n.5's MCP part, it needs the same re-pointing.» ⇒ «6. **T94n.5a's contract needs no re-pointing** (ruling 1 for T94n.5b, point 5): it already names T94n.5b (:17, :143, :272).»
```
**Operator points:** none. Design point 1 is the coordinator's to rule, and finding 1 holds whichever way it goes.

**Writes:** nothing outside `/private/tmp/claude-501/s/415467495153/scratchpad/T94n.5b-review-1/`, which is now deleted.