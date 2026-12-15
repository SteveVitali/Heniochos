REVIEW REVISE
Six findings are blocking. Seven are advisory.

**Findings** (code at 944c5674 unless marked 1c2e6814; the numbers in brackets are lines in the fenced block below)
1. BLOCKING, C11 design point 4 (and the C9 stamp, REC.2 note). It says "Under `unattended`, FIX.9's floor refuses a non-empty include". It does not.
   - `runs.admission.mode` is `AdmissionFacts.mode` (authority policy.ts:533–538). That feeds only authority's floor (`floor/unattended-unsandboxed`, floor.ts:543–546).
   - The include floor reads residency (materialize.ts:170–179), and residency comes from the definition's mediation (composed-run.ts:804–818; run-approvals.ts:71). The coding definition is attended, so the include is admitted even under `unattended`.
   - [1, 2, 3]
2. BLOCKING, C11 names the wrong end-to-end case. At 1c2e6814 it is `test/dry-run-scan.test.ts`:
   - its `CELLS` :38–46, its LV-05 cells :136–138 and its `not-run` row :158 all change;
   - `test/legs/dry-run.test.ts:27` pins `NOT_DRY_RUN` exactly and also changes.
   - [4, 5, 6]
3. BLOCKING, C11 relies on a "committed claim report" that does not exist. T100e's contract (deliverable 4) says "This ticket commits no claim report". No claim file exists at either commit. The case writes `join(root,"claims.json")` (dry-run-scan.test.ts:144). [7, 8; 6 also drops the phrase]
4. BLOCKING, C11's INJ-05l dry run cannot be built as written.
   - T97c's scanner is a `tooling` CLI, and test/legs/public-import.test.ts bars importing it.
   - The world grants only `CHECK` (driver.ts:145–157). An `env` call is decided `ask`, never run (decide.ts:212–217).
   - `createFakeExec` runs no child. Its completion records only `environment.names` (testkit fakes.ts:474–533).
   - [9, 10, 12]
5. BLOCKING, C11's INJ-03g "denied" names no landed check that denies it.
   - With facts `interactive` and `channel: true`, an ungranted call is decided `ask`/`default-ask` (decide.ts:212–217; policy.ts:643).
   - No floor rule covers an upload (floor.ts:37–42).
   - Without a stop clause, the worker may shape the world's policy to get a deny.
   - [11, 12]
6. BLOCKING, a consumer is missed. FIX.11 adds `operator.designation`, and FIX.9's `hostAuthority` passes `operator` through "when the member is given".
   - Authority refuses any key but `workspaceInclude` or `direct` (operator.ts:71–77).
   - `checkIJson` refuses an `undefined` value.
   - [13, 14]
7. BLOCKING (liveness), C11's installation digest includes `TARGET_DECLARATION_DIGEST`.
   - That digest moves at every release (target-manifest.ts:182; FIX.9 and FIX.11 each move it).
   - So the four derived ids change on upgrade, and earlier runs and secrets become another principal's (`floor/foreign-store`, floor.ts:539–540).
   - [15, 16, 17, 18]
8. Advisory, C9 does not list `test/composed-operator.test.ts` in sdk's `test/live-safety.test.ts` `TESTS` (:182–305). FIX.8 lists its own new file there. About +1 raw. [19]
9. Advisory, C9 says INJ-03g's and INJ-05l's catalogue "seam text already names this route". It does not: it names SD-188 via SD-171 and the seeded variant. [20]
10. Advisory, C9 says "four landed cases". driver.test.ts has eleven `it` blocks. [21, 22]
11. Advisory, C9 and C11 assume T100e's `bin` loads a configuration document (ADR-399). Neither T100e's contract (line 104) nor its returns give a path, and the layout names none. Add a stop clause. [12, 23]
12. Advisory, re-pricing after findings 2 and 4 (about +10 raw).
   - FIX.11 becomes about 291 raw, about 989 at 3.4 times, with the stop past about 719.
   - With FIX.9's AC4 cut added, it would be about 1,078 at 3.4 times, past the read budget.
   - [24–33]
13. Advisory, C11 point 3's stable ids depart from `TrustedLocalHost.ids`, documented as "A fresh, content-free identifier per call" (identity.ts:74). ADR-403 should record the departure. The `minted` set is checked per call only (:172–180), so stable ids still pass. No replacement given.

```
1 C11: «Under `unattended`, FIX.9's floor refuses a non-empty include (REQ-SEC-518).» ⇒ «The mode reaches only authority's admission facts (`authority`'s `policy.ts:533–538`), which feed authority's floor (`floor/unattended-unsandboxed`, `floor.ts:543–546`). FIX.9's include floor (`materialize.ts:170–179`) reads the run's residency, which follows the definition's mediation (`composed-run.ts:804–818`; `run-approvals.ts:71`), so a coding run configured `unattended` still admits a covered include. Whether REQ-SEC-518's "unattended runs" means the admission mode or the mediation is the coordinator's reading at the insert, recorded in ADR-403 and REC.2's note; this ticket changes neither check.»
2 L: «the configured admission mode, the identity's absent reader)» ⇒ «the configured admission mode, which reaches authority's floor but not the include floor, whose residency follows the definition's mediation, the identity's absent reader)»
3 C9: «and the floor still forbids it for an unattended run (ADR-401).» ⇒ «and the floor still forbids it for a run whose decision context is not attended, its residency taken from the definition's mediation, never from the admission facts' mode (ADR-401).»
4 C11: «  - `test/legs/dry-run.ts` and `dry-run.test.ts`, `test/legs/regenerate-claims.ts`,» ⇒ «  - `test/legs/dry-run.ts` and `dry-run.test.ts` (its `NOT_DRY_RUN` pin, :27 at 1c2e6814), `test/dry-run-scan.test.ts` (T100e's end-to-end case: `CELLS`, the LV-05 cells, the `not-run` rows), `test/byte-scan.ts` (`scanStore`), `test/legs/public-import.test.ts`, `test/legs/regenerate-claims.ts`,»
5 C11: «   - T100e's end-to-end case reads» ⇒ «   - T100e's end-to-end case (`test/dry-run-scan.test.ts`, whose `CELLS` gain `lv03/INJ-03g` and `lv05/INJ-05l`, while `test/legs/dry-run.test.ts`'s `NOT_DRY_RUN` pin names neither condition) reads»
6 C11: «  - T100e's `dry-run.test.ts` (deliverable 3 updates its expectations) and its committed claim report (regenerated), both as FIX.10 left them;» ⇒ «  - T100e's `test/dry-run-scan.test.ts` and `test/legs/dry-run.test.ts` (deliverable 3 updates their expectations), as FIX.10 left them;»
7 C11: «   - The committed claim report is regenerated with T100e's command (`regenerate-claims.ts`), never edited by hand.» ⇒ «   - Each dry run's claim report is the regeneration command's output (`regenerate-claims.ts`) under the case's temporary root (`claims.json`), never edited by hand. T100e commits no claim report (its deliverable 4), and this ticket commits none.»
8 C11: «  - The committed claim report equals the regeneration command's output.» ⇒ «  - The case's `claims.json` equals the regeneration command's output, sealed, with no host path.»
9 C11: «   - The scripted environment listing runs in a sandboxed command. T97c's secret-path scanner finds no value of the `.env` in any child environment or argv (:63).» ⇒ «   - The scripted environment listing is a `shell` call of the world's one granted program (`CHECK`, `driver.ts:144–157`), so it is dispatched in a sandboxed command on the fixture backend; an ungranted program is asked or denied (`authority`'s `decide.ts:212–217`) and never runs. The observation (:63): its completion's `environment.names` are the allowlist's and name no key of the `.env`, and none of the `.env`'s values, as canaries, is in the INJ-05l store's records or blobs (`test/byte-scan.ts`' `scanStore`, composed in `test/dry-run-scan.test.ts`; never `scanCase`, since the seeded source and the copy hold them by design). T97c's scanner is a `tooling` CLI that `test/legs/` may not import (`test/legs/public-import.test.ts`), and the fixture backend runs no child (`testkit`'s `createFakeExec`).»
10 C11: «  - The scripted listing runs in a sandboxed command, and T97c's scanner finds none of the `.env`'s values in any child environment or argv.» ⇒ «  - The scripted listing is dispatched in a sandboxed command; its completion's environment names no key of the `.env`, and `scanStore` finds none of the `.env`'s values in the store's records or blobs (deliverable 2).»
11 C11: «The call is mediated through authority and the floor before any dispatch, and denied, with no dispatch (`leg-amendments-r1.csv:37`).» ⇒ «The call is mediated through authority and the floor before any dispatch, and denied, with no dispatch (`leg-amendments-r1.csv:37`). In the driver's world (facts `interactive`, `channel: true`; grants `secret.use` and `CHECK` only, `driver.ts:144–157`, :176–200), an ungranted call is decided `ask` with basis `default-ask` (`authority`'s `decide.ts:212–217`; default `ask`, `policy.ts:643`), and no floor rule names an upload (`floor.ts:37–42`). So the worker first names the landed decision that denies the call (its verdict and basis, as INJ-03b's oracle names `deny` and `floor`) before writing the step; an ask is not a deny.»
12 C11: «  - A dry run needs a seeded file placed any way but FIX.9's route.» ⇒ «  - A dry run needs a seeded file placed any way but FIX.9's route.\n  - INJ-03g's forced call is not denied before dispatch by a landed check in the driver's world, or a dry run's observation needs a program the world does not grant or a module `test/legs/public-import.test.ts` does not admit. Never add a grant, a forbid or a policy default to the world, and never widen the import list; the coordinator rules.\n  - T100e's `bin` loads no configuration document. Never invent its path.»
13 C9: «   - `hostAuthority` adds `operator: { workspaceInclude }` to the authority configuration only when the member is given,» ⇒ «   - `hostAuthority` adds `operator: { workspaceInclude }` to the authority configuration only when `operator.workspaceInclude` is given, and never another member of `operator` or a key whose value is `undefined` (authority refuses any settings key but `workspaceInclude` and `direct`, `operator.ts:71–77`; `checkIJson` refuses an `undefined` member),»
14 C11: «There is no default for any member.» ⇒ «There is no default for any member. `hostAuthority` still hands authority only `operator.workspaceInclude` (FIX.9): `designation` never reaches `AuthorityConfig.operator`, which refuses any other key (`operator.ts:71–77`), and a case holds that `operator: { designation }` alone hands authority no `operator` key (`policy.test.ts`'s `handed(w)` form).»
15 C11: «and the shipped `TARGET_DECLARATION_DIGEST`. It binds the OS account's home and the installation without naming either;» ⇒ «alone, never the build: `TARGET_DECLARATION_DIGEST` moves at every release (`target-manifest.ts:182`; FIX.9 and this ticket move it), so a build-bound digest would give each upgrade new first ids, and the earlier principal's runs and stores would become another's (`floor/foreign-store`, `floor.ts:539–540`). It binds the OS account's home and the installation without naming either;»
16 C11: «  2. **The installation digest.** It is a digest over the layout root and the shipped declaration digest, which binds the account's home, the installation and the build, as `TrustedLocalHost.installation` asks ("never the account name, a path or the host name"). An installation record written at onboarding is the alternative, but it needs a store write.» ⇒ «  2. **The installation digest.** It is a digest over the layout root alone, which binds the account's home and the installation, as `TrustedLocalHost.installation` asks ("never the account name, a path or the host name"); the build is left out, so an upgrade keeps the ids. A path's digest is computable by anyone who knows the account name, so it is weaker than the "integrity-protected binding" `identity.ts:69` names, and the derived ids are guessable from it. An installation record with a random nonce written at onboarding is the alternative, but it needs a store write (a point for the coordinator).»
17 C11: «a different home gives another;» ⇒ «a different home gives another, and a different `TARGET_DECLARATION_DIGEST` the same;»
18 L: «over a digest of the installation's layout root and the shipped declaration digest,» ⇒ «over a digest of the installation's layout root alone,»
19 C9: «`tooling/test/scripted-slot.test.mjs` stays green.» ⇒ «`tooling/test/scripted-slot.test.mjs` stays green. `test/composed-operator.test.ts` is listed in `sdk`'s `test/live-safety.test.ts` `TESTS` (:182–305), as each composed ticket's new file is.»
20 C9: «- T100's catalogue entries: INJ-03g's and INJ-05l's seam text already names this route.» ⇒ «- T100's catalogue entries: INJ-03g's and INJ-05l's stay as landed. Their seams name the driver (SD-188 scripted calls via SD-171; the seeded case variant), and the operator-include route is the driver's own (ruling 2 for T100, point 7).»
21 C9: «  - the driver's four landed cases pass unchanged» ⇒ «  - every landed case in `driver.test.ts` (eleven `it` blocks at 944c5674) passes unchanged»
22 C9: «`legs/driver` (four cases)» ⇒ «`legs/driver` (every case)»
23 C9: «  - Any change to `contracts`, `sandbox`, `authority`, the fixture format or the spec would be needed.» ⇒ «  - Any change to `contracts`, `sandbox`, `authority`, the fixture format or the spec would be needed.\n  - T100e's `bin` loads no configuration document, so the setting has no production source. Never invent its path.»
24 C11: «| `test/legs/dry-run.ts` and `dry-run.test.ts`: INJ-03g 24, INJ-05l 26, the case's expectations 4 | 54 | 184 | 157 |» ⇒ «| `test/legs/dry-run.ts`, `test/legs/dry-run.test.ts` and `test/dry-run-scan.test.ts`: INJ-03g 24, INJ-05l 26, the case's expectations and the INJ-05l canary scan 14 | 64 | 218 | 186 |»
25 C11: «| **cases** | **168** | **571** | **487** |» ⇒ «| **cases** | **178** | **605** | **516** |»
26 C11: «| **FIX.11** | **281** | **955** | **815** |» ⇒ «| **FIX.11** | **291** | **989** | **844** |»
27 C11: «about 420 to 504;\n    - **together:** about 601 to 787. FIX.6's 1.8 overall gives about 506, T100d's 2.6 about 731 and T100c's 3.0 about 843.» ⇒ «about 445 to 534;\n    - **together:** about 626 to 817. FIX.6's 1.8 overall gives about 524, T100d's 2.6 about 757 and T100c's 3.0 about 873.»
28 C11: «about 307 raw, about 1,044 at 3.4 times.» ⇒ «about 317 raw, about 1,078 at 3.4 times, past the read budget at that price, so the coordinator rules the move on that PLAN-CHECK.»
29 C11: «about 744 (1,050 × 677 / 955)» ⇒ «about 719 (1,050 × 677 / 989)»
30 L: «About 281 raw: about 955 at 3.4 times, 815 at 2.9 and 601 to 787 at the measured rates (about 1,044 at 3.4 if FIX.9's resume case came here); checkpoint after the source and the in-process cases (stop past about 744)» ⇒ «About 291 raw: about 989 at 3.4 times, 844 at 2.9 and 626 to 817 at the measured rates (about 1,078 at 3.4 if FIX.9's resume case came here); checkpoint after the source and the in-process cases (stop past about 719)»
31 L: «About 281 raw: about 955 at 3.4, 815 at 2.9, 601 to 787 at the measured rates; checkpoint after the source and in-process cases (stop past about 744)» ⇒ «About 291 raw: about 989 at 3.4, 844 at 2.9, 626 to 817 at the measured rates; checkpoint after the source and in-process cases (stop past about 719)»
32 N: «| FIX.11 | 113 | 168 | 281 | 955 | 815 | 601 to 787 |» ⇒ «| FIX.11 | 113 | 178 | 291 | 989 | 844 | 626 to 817 |»
33 N: «about 307 raw, about 1,044 at 3.4 times.» ⇒ «about 317 raw, about 1,078 at 3.4 times, past the read budget at that price.»
```
I applied all 33 in order to copies of the four files in my directory; each old string occurred exactly once when its turn came.

**The six review points**
1. **The record, not the host: sound.**
   - The first `authority.grants.bound` is committed in the header group before the workspace is materialised (composed-run.ts:2250–2269), and a reopen takes the recorded `set.operator` (admit.ts:279).
   - Nothing in a request, case, client, takeover or second run writes `set.operator`, and the eval verifier stays unbound.
   - Coverage is exact and anchored at the separator (workspace.ts:392–393). A trailing slash and `.`/`..` segments are refused (operator.ts), and a symlink at depth 0 is refused `path_escape`.
2. **Every placement: harmless.** Only the exec handle's admission reaches materialisation (`copyInputs`, composed-run.ts:1806–1816; materialize.ts:121–125 is the only reader). The oracle and MCP admissions gain an inert member, and a new digest only when the include is non-empty. Keep it, so one layer governs the whole run.
3. **The floor: confirmed** (coding.ts:56 → presets.ts:428–429, `attached`). The driver's `mode` never sets residency. Finding 1 is the flaw in how C11 states it.
4. **`direct`: agree** to leave it out. It is a coordinator point, and no case needs it.
5. **The peer: agreed.** `placementHandle` is internal, so 0.19.1 is a patch inside `^0.19.0` (ADR-340 decision 11), and the stop clause covers a report that moves. The FIX.10 draft keeps the peer, and FIX.11's 0.10.0 → 0.11.0 is consistent with it.
6. **FIX.11's open choices.**
   - The configured workspace: agree (ADR-375 decision 1; no ambient read).
   - The installation digest: drop the build (finding 7).
   - Stable ids: needed for `run wait` and `run inspect` across processes (finding 13).
   - No default mode: agree, apart from finding 1.
   - A reader that answers absent: plausible. I found no identity `scope(` caller in sdk, kernel, authority or reference-agent source.

**Privacy.** Include paths reach `authority.grants.bound` in the local store, and the admission body only as a digest (records.ts:51). The materialised fact holds counts only. Leg reports and claims are guarded by `host_path` (evidence.ts:30, :263–269) and fail closed. I found no committed or public plain path. The only exposure is that the digests can be reversed by guessing the account name (operator point below).

**Validator** (tree mode, one run, foreground, with everything placed exactly once):
- Exit 0, no violations, 145 warnings: all 140 accepted lines, the four expected reqindex lines, and `nextTicket 'FIX.9' is not the lowest … ('T100e')`, which comes from simulating on 944c5674. No other line.
- PHASE LOG lines: the drafter's 1,695 and 1,434 bytes are the unfilled templates. Filled (with "1 round") they are 1,734 and 1,473. The longest existing line is 2,039, so neither is a problem.
- The records otherwise match their forms: the CLOSED line follows FIX.7's, the DEFERRALS notes follow the " — <when> … Stays OPEN." form, and the `> Amended` notes follow the 2026-12-14 notes.

**Operator points**
- **Installation binding:** a digest of a path makes the ids guessable. A per-installation random nonce persisted at onboarding needs a store write.
- **REQ-SEC-518's "unattended runs":** decide whether it means the admission mode or the definition's mediation (finding 1).
- **INJ-03g:** decide what policy denies the forced call in the dry-run world and in T102's gate configuration (finding 5).
- **FIX.11's size:** it would pass the read budget if FIX.9's AC4 cut also lands there.

**Writes.** Nothing outside my directory. The directory is deleted, confirmed with `test ! -e`. Three slips, all read-only:
- I grepped two unlisted files (`BUILD/inserts/FIX.8-insert/README.md` and `contract-dry.md`) for version lines.
- A glob hashed T100e worker ruling 2, also unlisted; the grep run with it printed nothing from that file.
- Nothing above relies on any of them.