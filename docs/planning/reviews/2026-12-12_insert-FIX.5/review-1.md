REVIEW REVISE

Findings:
1. **BLOCKING. AC4's before-leg is wrong** (contract :153–154; notes :152).
   - **Why:** `secretWorld`'s decider is `createEgressDecider` over `standInPoint(() => "permit")` (`egress/test/secret-cases.ts:169–176`), and its resolver maps `other.example.com` to 203.0.113.10 (:160). A tunnel miss with basis `default_deny` is consulted, permitted and dialed (`broker.ts:760–783`), so the CONNECT reads 200, not 403.
   - **Fix:** target the literal `203.0.113.10:443`. It is refused 403 `host_not_allowed` with no consult (`policy.ts:181–183`; `broker.ts:776–777`) and decided for `pl-1`. Replacements 1, 2 and 4.
2. **BLOCKING. M10 survives AC4.**
   - **Why:** `revoke` sends the broker op first (`client.ts:960`), and that op deletes `byToken`. So the after-leg reads 407 with or without `tokens.delete` (:964). M10 shows only when a re-load reuses `tokens.get(id)` (:741).
   - **Fix:** add a re-place leg and pin M10 to it. Replacements 3, 5 and 6.
3. **BLOCKING. AC6's command 3 ("a POST there, one strict try") breaks ADR-381's form** (contract :167; notes :105).
   - **Why:** the broker answers that request, so it is a positive sandboxed loopback connect. ADR-381 :74 requires `retried` for those, and T97a's probe 3 uses it (`sdk-composed-containment.test.mjs:1373`). One strict try fails the case on ADR-258's intermittent host denial.
   - `retried` repeats only on exit 7, so the predicate keeps its strength. Replacements 7 and 8.
4. **BLOCKING. The census misreads nested calls and MCP servers.**
   - **Nested calls:** a nested dispatch passes `inputs.placement` with `nested = true` (`run-tools.ts:930`, :737–744). It is never `credentialed` (:383–399), so its command gets no credentials and no environment, before and after FIX.5. The comment at :735 and ADR-318 :65 say otherwise.
   - **MCP:** `openPlacement` keeps every destination but only the server's own credentialed routes (`run-broker.ts:604–609`). So a server whose kept destination permits gets `HTTPS_PROXY` with no route.
   - Replacements 9, 10, 11 and 16.
5. **BLOCKING. The census misses `testkit`'s `openJobChildren`** (`packages/testkit/src/children.ts:116–129`, :156–164, :172).
   - **Why:** it merges `credentials.env` from `JobBroker.hold` after the job's allowlist, refuses `env_name_conflict`, and records `credentialNames`. The comment at :37 reads "T100 binds it to the custody and broker sidecar".
   - Notes §1 says "Only three sources". Replacements 12 to 16.
6. **BLOCKING (a liveness figure). The pattern-check odds are wrong** (contract :278; notes :74; D-FIX.5-1 reading (8)).
   - **Why:** I summed T3's patterns that a 43-character base64url token can spell: `AIza`+35 3.0e-7, `gh[pousr]_`+36 3.8e-7, `e2b_`+24 4.5e-7, `npm_`+36 7.6e-8, `xox?-`+10 1.4e-7. The total is about 1.34e-6, about 1 in 750,000, not 1 in 10 million. The `:`, `/` and `@` around the token cannot join a match.
   - Replacements 17 to 19.
7. **BLOCKING (a record). REQ-SEC-424's owner is stated wrongly** (contract :310). The manifest index gives it to T59 (`00_MANIFEST.md:2764`), as it does REQ-SEC-105 (:2645). Replacement 20.
8. **Advisory. AC2's "first two legs fail" is wrong.** Leg 1 holds at ff77e98a, because `routes` is the bound routes (`client.ts:903–912`). So M1 kills AC2's last two legs. Replacements 21 and 22.
9. **Advisory. The clash rule (:100) should count only routes that get a name.** Otherwise a denied or unbound-slot route makes a legal policy fail. No mutant tests the check's order, though AC3's no-record leg can. Replacements 23 and 24.
10. **Advisory. AC6 needs two additions.**
    - `ENV` in `programs`: `egressOf` grants `[SH, CURL, NC, CAT]` (:1474), and the contain-env case adds `ENV` itself (:397).
    - A check on its records: `/usr/bin/env` puts the token and placeholder into captured content and the model's request bodies. S4 :339 admits that, but AC-S4-3 (:560) wants neither in events, so assert it with `scan`.
    - Replacements 25 and 26.
11. **Advisory. `kit.test.ts`'s subject version is at :36, not :35.** Line :61 iterates over `SECRET_CASES`, so it needs no edit. Replacements 27 to 31.
12. **Advisory. D-FIX.5-1 lacks five readings** (folded into replacement 16):
    - nested calls;
    - the clash and length refusals that make a legal policy unmintable;
    - `extend`'s policies never reaching `env` (`policies` is set only at load, `client.ts:773`);
    - `HTTPS_PROXY` newly sending a tool's HTTPS traffic to the broker, where it is decided and counted (`broker.ts:361–374`) or asked;
    - the job children.

The fixes add about 9 raw lines (about 31 at 3.4), which leaves about 5 under 1,050. The named cut still stands.

```
1 C: «to `other.example.com:443`, a host no destination names:» ⇒ «to `203.0.113.10:443`, an address literal no literal grant names (a named host would be consulted, permitted by the world's stand-in decider and dialed: `broker.ts:760–783`):»
2 C: «403 `default_deny`, so the token authenticated» ⇒ «403 `host_not_allowed`, decided for `pl-1` with no consult and no dial (`policy.ts:181–183`), so the token authenticated»
3 C: «and no new `egress.request.decided` names the placement.» ⇒ «and no new `egress.request.decided` names the placement;\n  - **after a fresh `load` and `mint` of `pl-1`** (the world's `place`): the new `HTTPS_PROXY`'s token differs from the revoked one, which still reads 407.»
4 N: «to `other.example.com:443`: 403 `default_deny` before, 407 `proxy_auth_required` after, with no new decision» ⇒ «to `203.0.113.10:443`: 403 `host_not_allowed` before (no consult), 407 `proxy_auth_required` after, with no new decision; re-placed, a new token, the old one still 407»
5 C: «AC4's after-leg, each by its own assertion;» ⇒ «M10 AC4's re-place leg (the re-load reuses the kept token, `client.ts:741`, which the broker then admits), M10b AC4's after-leg;»
6 N: «  - M10 and M10b: the token kept by the client, or by the broker;» ⇒ «  - M10 and M10b: the token kept by the client (AC4's re-place leg), or by the broker (AC4's after-leg);»
7 C: «a POST there, one strict try: 403» ⇒ «a POST there, in `retried`'s form (a positive broker connect: ADR-381 :74; T97a's probe 3, :1373): 403»
8 N: «a POST there, one strict try.» ⇒ «a POST there, in `retried`'s form (the broker answers it; ADR-381 :74).»
9 C: «(`held`: nested calls under the parent's credentials, a skill script none)» ⇒ «(`held`: a nested call and a skill script none), :930 (a nested call's `exec` is `inputs.placement`, never `credentialed`: no credentials, no environment)»
10 N: «| a nested call | no; it runs under its parent's credentials (`run-tools.ts:735–736`) | the parent's | the parent's, environment included |» ⇒ «| a nested call | no (`run-tools.ts:737–743`, `nested`) | nothing: its `exec` is `inputs.placement`, never `credentialed` (:930), whatever :735's comment and ADR-318 :65 say | nothing (D-FIX.5-1 reading (10)) |»
11 N: «when its bound policy holds a route, `HTTPS_PROXY` and each bound route's `_BASE_URL` and `_KEY`;» ⇒ «when its bound policy permits or asks (a kept route, or a destination, every one of which `openPlacement` keeps: `run-broker.ts:604–609`), `HTTPS_PROXY`, and each kept route's `_BASE_URL` and `_KEY` (a credential-less route is never kept);»
12 N: «Only three sources read `credentials.env`: those two and `tools-mcp`'s `placementIssue` (`tools-mcp/src/client.ts:184`).» ⇒ «Four sources read `credentials.env`: those two, `tools-mcp`'s `placementIssue` (`tools-mcp/src/client.ts:184`) and `testkit`'s `openJobChildren` (`testkit/src/children.ts:116–129`, its `credentialNames` at :172), whose `JobBroker` (:37–41) T100 binds to the sidecar.»
13 N: «| `sdk`'s fixture MCP stub (`test/mcp-support.ts:133`) | its own world | spawned with the allowlist only | unchanged: it never reads `credentials.env` |» ⇒ «| `sdk`'s fixture MCP stub (`test/mcp-support.ts:133`) | its own world | spawned with the allowlist only | unchanged: it never reads `credentials.env` |\n| a live job's children (`testkit`'s `openJobChildren`, T98) | through `JobBroker.hold` (`children.ts:37–41`), which T100 binds | no job is bound | once bound and the job's placement permits or asks: the names, merged after the allowlist; a plan's `childEnvNames` naming one is refused `env_name_conflict` (:116–129) |»
14 C: «:311–318 (the start's allowlist and credentials);» ⇒ «:311–318 (the start's allowlist and credentials);\n    - `packages/testkit/src/children.ts:37–41` (`JobBroker`, T100's to bind), :116–129 and :172 (`openJobChildren` merges `credentials.env` after the allowlist: `env_name_conflict`, `credentialNames`);»
15 L: «AC6's dry run, with egress denied, binds no egress rule, so its placements get no environment. Nothing else here changes.» ⇒ «AC6's dry run, with egress denied, binds no egress rule, so its placements get no environment. Once this ticket binds `testkit`'s `JobBroker` (`packages/testkit/src/children.ts:37–41`) to the sidecar, `openJobChildren` merges the minted names after the job's allowlist: a plan whose `childEnvNames` names one is refused `env_name_conflict` (:116–129), and the names are recorded as `credentialNames` (:172). Nothing else here changes.»
16 L: «(9) an asked route or destination counts as networked and gets its URL, so a command can raise the ask |» ⇒ «(9) an asked route or destination counts as networked and gets its URL, so a command can raise the ask; (10) a nested call's command gets no credentials and so no environment (`packages/sdk/src/defaults/run-tools.ts:930`); (11) a named route's id over 103 characters, or two named routes whose `<N>` coincide, makes a legal policy unmintable (`config_invalid`); (12) what `extend` adds never reaches the environment, which `mint` builds from the loaded policy; (13) `HTTPS_PROXY` sends a proxy-honouring tool's HTTPS traffic to the broker, where each unlisted host is decided, recorded and counted (the third same-basis refusal in a turn interrupts it) or, under `unmatched: "ask"`, asked; (14) a live job's children get the names once T100 binds `testkit`'s `JobBroker` to the sidecar |»
17 C: «is about 1 in 10 million per mint, and» ⇒ «is about 1 in 750,000 per mint (about 1.3 × 10⁻⁶, summed over the `AIza`, `gh?_`, `e2b_`, `npm_` and `xox?-` forms), and»
18 N: «is about 1 in 10 million per mint, for example» ⇒ «is about 1 in 750,000 per mint (1.34 × 10⁻⁶ summed over T3's patterns), for example»
19 L: «(about 1 in 10 million per mint)» ⇒ «(about 1 in 750,000 per mint)»
20 C: «REQ-SEC-105 and REQ-SEC-424 (T59's and T60's;» ⇒ «REQ-SEC-105 and REQ-SEC-424 (both T59's;»
21 C: «At ff77e98a the first two legs fail: no name holds the route.» ⇒ «At ff77e98a the first leg holds (`routes` is the bound routes) and the other two fail: no name holds the route.»
22 C: «AC1, AC2's first two legs, AC4» ⇒ «AC1, AC2's last two legs, AC4»
23 C: «two routes whose `<N>` coincide, and a name longer than 128 characters.» ⇒ «two routes that each get a name and whose `<N>` coincide, and a name longer than 128 characters; a route that gets none (denied, or an unbound slot) is never checked.»
24 C: «  - **M11, a case-side mutant: AC6's expected names given one wrong name:**» ⇒ «  - **M10c, the clash and length checks run after `secrets.placement.minted` commits:** AC3's no-record leg;\n  - **M11, a case-side mutant: AC6's expected names given one wrong name:**»
25 C: «and `allow: { FIXTURE_ALLOWED: "1" }`. Its commands, in order:» ⇒ «and `allow: { FIXTURE_ALLOWED: "1" }`, with `ENV` added to `egressOf`'s `programs` (the contain-env case's form, :397). Its commands, in order:»
26 C: «reads `secret-census: clean`, the control (`FIXTURE_ALLOWED`) found;» ⇒ «reads `secret-census: clean`, the control (`FIXTURE_ALLOWED`) found; the file's `scan` finds neither the route token nor the placeholder in `records` (S4 :560, AC-S4-3), their copies in the captured content and the model's bodies being S4 :339's run capabilities, revoked at settle;»
27 C: «`test/kit.test.ts:35` (the kit's subject version)» ⇒ «`test/kit.test.ts:36` (the kit's subject version)»
28 C: «with `kit.test.ts:35`'s subject version» ⇒ «with `kit.test.ts:36`'s subject version»
29 C: «and `kit.test.ts:35` its subject.» ⇒ «and `kit.test.ts:36` its subject.»
30 N: «(`kit.test.ts:35`) moves to 0.6.2» ⇒ «(`kit.test.ts:36`) moves to 0.6.2»
31 C: «so `kit.test.ts:61` names each» ⇒ «and `kit.test.ts:61` iterates over `SECRET_CASES`, so it needs no edit»
```

The six review points:
1. **Agree.** `compile.ts:200–210` gives `net` none when nothing permits or asks, so names there would be unusable. The narrowing residual at `layers.ts:217` is real and correctly recorded as reading (2).
2. **The names are sound.**
   - `<N>` is total over the route-id grammar but not collision-free: case folds, and `.`, `~`, `:` and `-` all fold to `_`.
   - A `_KEY` name can never equal a `_BASE_URL` name, because their last characters differ. So a clash means two equal `<N>`.
   - `config_invalid` before the record is right, narrowed as in finding 9.
   - The proxy user `heniochos` is sound: the broker reads the token after the first `:` (`broker.ts:720–726`).
3. **Right.** `decide` treats an asked route as it does a permitted one (`policy.ts:174`, :202), and `networkMode` counts ask. The side effects go in reading (13).
4. **One case is right.** It means fewer real runs under the watched SIGABRT, and the three legs share one setup. Findings 3 and 10 apply to it.
5. **The port-reuse analysis is right.**
   - A killed listener leaves no TIME_WAIT; reuse needs a new bind of that exact port within the window.
   - The death leg runs curl with `-v` (:1560), so a `* Connected to` line appears only on reuse.
   - The assertion only adds: exit 7 alone still fails `toContain(refused)` (:1604), and an EPERM line still fails :1605.
   - It is not strictly the smallest change, since the printed message at :1604 already shows a reuse. Its named diagnosis is worth its 4 raw lines; keep it.
6. **The readings are plausible, and no predicate should move.** The printed lines tell them apart: an EPERM line means ADR-258's host denial; `* Connected to` means a reused port or a listener that outlived the killed pid; anything else is other wording.

The rest of the hunt list:
- **Secret boundary:** I found no path for a secret value to reach an environment, record or log. The values are placeholders, URLs and the token, and the masking is by value, which also covers curl's `Uses proxy env variable` line.
- **Form:** the environment is built before the record, refused whole, with no fallback. The version is a patch (`semver.mjs:184–185`, `doc-changed`), and `sdk`'s `^0.6.0` (:41) holds 0.6.2.
- **Real cases:** 24 becomes 25. Host safety is unchanged.
- **Records:** the PHASE LOG line is 1,697 bytes filled with "1 round", under 2,048. The CLOSED line matches the form of earlier CLOSED lines.
- **Size:** 319 / 1,014 / 870 / 645–868 and the stop at 594 all check.

Validator: run once in tree mode on a fresh `git archive` of ff77e98a.
- **Placed, each once (checked):**
  - the chain row (manifest :256, after FIX.4's 99a);
  - the contract;
  - the Plan extensions line after FIX.4's;
  - the PHASE LOG line at the log's end;
  - CURRENT STATE `nextTicket: FIX.5` with `updatedAt: 2026-12-12T09:38:12Z`.
  - No DEFERRALS change at the insert.
- **Result:** exit 0, 0 violations, 135 warnings. They are the 132 accepted lines, the two `reqindex` lines (REQ-SEC-400, REQ-SEC-428), and the one `ledger` line (nextTicket 'FIX.5' is not the lowest unlanded row, 'FIX.4'). There were no others.
- The drafter's own run (notes §9) used chain tip t98a and left out the CURRENT STATE edit. Mine follows the START.

Operator points: none.

Writes: only `/private/tmp/claude-501/s/529820194874/scratchpad/FIX.5-review-1/`, which held commit-file copies, the archive copy, the `mktemp` shim and the report. It is deleted, and `test ! -e` confirmed it. I wrote nothing anywhere else.