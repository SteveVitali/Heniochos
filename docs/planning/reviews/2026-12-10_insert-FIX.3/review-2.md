REVIEW REVISE

I checked every input hash and the START hash, and all match. `check-build-memory.sh` ran once in tree mode on the f0d85e18 archive copy. I placed the contract, the row after `96b`, the Plan extensions line, the PHASE LOG line, T96's note and the D-T95a.1-2 insert note, each exactly once. The fills were: stamp 2026-12-10T06:29:46Z, `<rounds>` 2, `<base>` f0d85e1, `<chainTip>` stevenvitali/heniochos-spec1-t95c. Result: exit 0, no violations, 118 warnings. That is all 115 accepted lines plus § 6's three `reqindex` lines (REQ-DX-126 at T2, REQ-POS-316 at T77, REQ-PLAT-323 at T85), and nothing else. The PHASE LOG line is 1,486 bytes filled.

**Findings**
1. **Blocking: deliverable 1 states the sweep's record wrongly.** It says the sweep "records the run `refused`". At f0d85e18 the sweeper writes nothing for a refused advance: `step` returns `{ advanced }` and records a stop only for `resumed` with a writer (`ledger/src/sweep.ts:185–190`; header :4–5), and the engine drops the report (`composed-engine.ts:705–710`). No takeover happens, so nothing counts toward a crash-loop park (the count is set at `acquire`, `effects/src/resume.ts:925–933`). The run stays suspended, actionable and listed, and a later restart's sweep, or a `runs/resume` with the input the build needs, can still resume it. That is right under REQ-PLAT-315 (skip, never end), REQ-PLAT-316 and REQ-RUN-610: the sweep leaves the run as it stands. One liveness change is unnamed: the refused run now holds back only its own children (`sweep.ts:232–234`), and the sweep goes on to its later runs, where today the throw ends the sweep (:708). Replacement 1.
2. **Blocking: M4 cannot be relied on to fail AC6 as written.** The store's lease expiry runs on the composition's stepped clock (`composed-support.ts:475`; 1 s per read, `testkit/src/fakes.ts:122–125`; `ledger/src/sqlite.ts:877`, :948), and every commit reads that clock (`ledger.ts:977`). `acquire` takes over an unreleased lease `lease_expired` once 30 s have passed on that clock (`ledger.ts:1577–1583`; `lease.ts:16`). Renewal is a real-time 10 s timer (`lease.ts:51–56`). AC6 runs a whole coding run between the throw and the second cancel, so under M4 that cancel will very likely succeed `lease_expired`, and M4 survives. AC6 should assert the takeover's `reason: "released"`, as `engine-held-answer.test.ts:998` reads a reason. Replacements 2, 3 and 11.
3. **Advisory: F7's and the parked cancel's answers are right; one consequence is unnamed.**
   - The parked cancel answers `refused-before-mutation` with the code and path, appending nothing, because `resumedBuild` refuses before any `acquire`.
   - F7 answers `unavailable` with the code only (`kernel/src/approvals.ts:158–161`), as for every refused resume.
   - Both are registered: `heniochos/reason@1` takes `code: string` (`contracts/src/generated/types.ts:480–484`), the engine registry lists only `engine/*` errors, and `MUTATION_CLASSES` is unchanged.
   - Unnamed: the parked cancel is the resume's full build (ADR-339 decision 7). So if a host's run binding lacks `verification`, such a run cannot be cancelled: the cancel is refused at `["fillers","validator"]`, a path the client never sent. I name it for REC.2 in reading (4). Replacements 4 and 9.
4. **Advisory:** the Load describes ADR-340 decision 11 backwards. There `kernel` moved and `sdk`'s peer range followed, with `sdk`'s own version unmoved. Replacement 5.
5. **Advisory:** review 1's replacements did not reach `notes.md`. § 1.3 omits `wake`; § 3's AC2 row omits the resume leg and M1b; § 1.2 and § 1.4 still carry the two anchors already fixed in the contract. Replacements 12 to 15.
6. **Advisory:** three anchors the worker uses are off. `taking`'s `err` release is :630–633; `runAuthority`'s close is `composed-resume.ts:260–264`; `depsOf` is `composed-support.ts:648–720`, with its watched broker at :673–694. Replacements 6 to 8.
7. **Advisory:** T96 has two notes of 2026-12-10 (:92 and :94), and the throw is stated in :94's, T95b's. Replacement 10.

**Checked and clean**
- **Review 1's 23 replacements:** each is right at f0d85e18. Nothing in the contract or the ledger lines still says "twelve", a rejecting `e.k.c.drain`, or the old stop clause.
- **M5c runs and fails without its fix.** `settle`'s first hint calls `wake` after `deps.hold` (`runs.ts:223–226`, :261) and before the tariff throw. Vitest sets no `dangerouslyIgnoreUnhandledErrors`. Under the fix, AC4's file has no other unhandled site.
- **AC2's resume leg runs as written.** The world's `{ verification: undefined }` spreads into the request, the build throws at :1264, and the refusal becomes `resume_refused`. `answerBefore` keeps the path (`runs.ts:101–111`). M1b makes it answer `handler_fault`.
- **The census:**
  - `claim` is called only at :615, :638 and :731.
  - Neither `committing` (`composed-run.ts:1464–1475`) nor `operations.request` (`authority/src/operations.ts:318`) catches, so AC6's throw reaches `answered`.
  - On each path the broker closes before the slot is released, and both happen before the reply. The release is idempotent and `keep` stays outside it, so nothing is released twice or early.
- **Records:** the versions, the `reqindex` lines, the date rule and D-FIX.3-1's seven cells all hold.
- **Size:** the AC2 resume leg and `wake`'s line add about 11 at the earlier prices. The new totals are about 298, 657 and 833, with the checkpoint at about 197 at 2.2 times and the stop past about 603. That is within the estimate's rounding, so I ask no replacement for it.

**Replacements**
```
C: «and the start-up sweep records the run `refused` with that code (`composed-resume.ts:337–339`).» ⇒ «and the start-up sweep's resume answers `{ kind: "refused", code }` (`composed-resume.ts:337–339`), which the sweeper keeps in its report only, appending nothing (`ledger/src/sweep.ts:185–188`), and the engine discards (`composed-engine.ts:705–710`): the run stays suspended and listed, for a later restart's sweep or a `runs/resume` with the input its build needs, its children wait (`sweep.ts:232–234`), and the sweep goes on to its later runs, where the throw ended it (`composed-engine.ts:708`).»
C: «    - answers a second `runs/cancel` of the run `success`, with `ledger.run.cancelled`: its takeover is not refused for a held lease.» ⇒ «    - answers a second `runs/cancel` of the run `success`, with `ledger.run.cancelled`, and that takeover's `ledger.run.resumed` reads `reason: "released"` (`ledger/src/ledger.ts:1583`), as `engine-held-answer.test.ts:998` reads a reason. The answer alone proves nothing: the store's lease expiry runs on the composition's stepped clock (`composed-support.ts:475`; `ledger/src/sqlite.ts:877`, `ledger.ts:977`), so after the coding run's commits an unreleased lease is taken over `lease_expired` (`ledger.ts:1577–1583`; `lease.ts:16`).»
C: «AC6's second `runs/cancel`, refused while the lease is held.» ⇒ «AC6's second `runs/cancel`, refused `held` while the lease is unexpired, or taken over `lease_expired` once the stepped clock passes it, where the fix's takeover reads `released`.»
C: «These are D-FIX.3-1's reading (4).» ⇒ «And a parked cancel, F7's answer or a resume whose build the host's own inputs refuse answers that construction's code and path, so such a run is cancelled only once its host gives the build what it needs (the parked cancel is the resume's build, ADR-339 decision 7). These are D-FIX.3-1's reading (4).»
C: «  - ADR-340 decision 11, a dependent range's move with the depended-on package unmoved;» ⇒ «  - ADR-340 decision 11, a dependent's peer range moved for the depended-on package's minor (`sdk`'s on `kernel`, `^0.12.0` → `^0.13.0`) with the dependent's own version unmoved; a patch inside the range moves no range;»
C: «and `taking` releases the slot (:629–632)» ⇒ «and `taking` releases the slot (:630–633)»
C: «(`composed-resume.ts:217`, :259–263, :307–311)» ⇒ «(`composed-resume.ts:217`, :260–264, :307–311)»
C: «`depsOf` :648–717 (its watched broker :673–692)» ⇒ «`depsOf` :648–720 (its watched broker :673–694)»
L: «is retired only at a kept run's exit;» ⇒ «is retired only at a kept run's exit; and a parked cancel, F7's answer or a resume whose build the host's own inputs refuse answers that construction's code and path, so such a run is cancelled only once its host gives the build what it needs;»
L: «Where this ticket's note of 2026-12-10 says» ⇒ «Where this ticket's note of 2026-12-10 on T95b says»
N: «- **The lease:** a second `runs/cancel` closes the run.» ⇒ «- **The lease:** a second `runs/cancel` closes the run through a takeover whose `ledger.run.resumed` reads `reason: "released"`; an unreleased lease reads `lease_expired` once the stepped clock passes its 30 s, so the answer alone does not tell.»
N: «`done` (:349) and the host's `then` leave unobserved rejections» ⇒ «`done` (:349), the host's `then` and `wake`'s exit hint (:535) leave unobserved rejections»
N: «| AC2 | conversation given `verification`; config outside the schema | M1c; M1a |» ⇒ «| AC2 | conversation given `verification`; config outside the schema; a resume without `verification` | M1c; M1a; M1b |»
N: «`assembly.ts:205–212`» ⇒ «`assembly.ts:207–213`»
N: «`methods.ts:226–265`» ⇒ «`methods.ts:226–271`»
```
I checked that each old string occurs exactly once, applying them in order to copies in my directory. All 15 are text replacements; the drafter does not need to be resumed.

**Operator points:** none.

**Writes:** none outside `/private/tmp/claude-501/s/529820194874/scratchpad/FIX.3-review-2/`, which is now deleted. I ran only `git show`, `ls-tree`, `grep` and the one `archive`, all at f0d85e18. Two `git show` calls failed because zsh's `:t` modifier mangled the revision string; they read nothing.

harness: claude-code/claude-opus-5-5/xhigh