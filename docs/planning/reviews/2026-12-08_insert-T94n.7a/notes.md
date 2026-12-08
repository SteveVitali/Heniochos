# T94n.7a: the drafter's notes (revision at T94n.7's close)

Revised under ruling 3 for T94n.7a and the original START, from `r1-applied/` (ruling 2's applied text). Code read at cc094cfa (T94n.7's close) through `git show`, `ls-tree` and `grep` only, one file at a time.

## 1. Inputs, each re-hashed equal before reading

- **The START,** `_coordinator/2026-12-07-T94n.7a-drafter-start.txt`, `ad7c9db7cbaf7a932f4e34e34a686b3f6f109a74854cd4d4c4417bdc68d81b19`.
- **Ruling 3 for T94n.7a,** `_coordinator/2026-12-08-T94n.7a-ruling-3.txt`, `8b8526afafb11326140e501094ca58d544b451eae25f87e1edd1ef839ccc55fc`; **ruling 2,** `_coordinator/2026-12-07-T94n.7a-ruling-2.txt`, `79fc26e1f7a09a7b72ded856ac4eec5cc84092523b7cdfd9675d0e0f688f1ca2`; **ruling 1** (which ruling 2 cites; no hash was given to check against), `_coordinator/2026-12-07-T94n.7a-ruling-1.txt`, `d61e2fb9485c48b66e3f6e1d4e148b63c80c1467db9d12694535b24fa3e741cb`.
- **Review 1,** `BUILD/inserts/T94n.7a/review-1.md`, `1b2f2241796646994a34c0a625aa07016d8aceed00c3b65125fa111b30096d9b`, as ruling 2 cites it.
- **The working drafts** equal `r1-applied/` before this revision: contract `166f50bb961b7f3d371ca4c77596410622907a59dbde857f35cc304a24135e1d`, ledger lines `01a5f9fc28e85ca89f1ef01634b4350a05729c98b493096596635e5161726f0b`, notes `1198b8a65278e489180c9fe9f455b7f8dd05a3dfb05673aa6c6fe00e0e32e1dc`. `round-1/` and `r1-applied/` are left as they are.
- **The chain notes at cc094cfa,** `_coordinator/2026-12-08-chain-notes-at-cc094cfa.md`, `ce279329377b7b9b8475756e65f9fed95a7862e16907d347d8c0c45ac51faa68`: the sections T94n.5a to T94n.7 (:3316–3509).
- **`BUILD/tools/accepted-warnings.txt`:** 90 lines, `6f7225f600b64e9e92f1ee0a6ad6b969bf1dcdbf770ea1835553db6b9a054842`.
- The first draft's inputs (T94n.7's rulings and drafts, the split's plan, worker ruling 1 for T94n.4a) are as its notes gave them and were not re-read.

## 2. The re-anchor at cc094cfa

### 2.1 What moved

Files unchanged between 68f48f9a and cc094cfa (each compared by content hash), whose anchors stand: `effects` (`drafts.ts`, `gate.ts`, `fold.ts`, `index.ts`, `api/policy.json`, `package.json`, its tests), `kernel` (`resume.ts`, `kernel.ts`, `state.ts`), `authority` (`admit.ts`, `kinds.ts`, `continuation.ts`, `stage.ts`, `reopen.test.ts`, `default-ask.test.ts`), `ledger`'s `append.ts`, `content.ts`, `memory.ts`, `sqlite.ts`, `projection.ts` and `search.ts`, `tools/src/intake.ts`, `contracts`' `sources/effects.ts` and `sources/model.ts`, `sdk`'s `run-takeover.ts`, `run-egress.ts`, `run-parts.ts`, `run-use.ts`, and its tests `composed-restored-calls`, `composed-tools`, `engine-held-answer`, `broker-support`, `recovery-support` and `census`; `tooling/api/semver.mjs` and `report.mjs`.

| anchor | at 68f48f9a | at cc094cfa |
|---|---|---|
| `run-tools.ts`: the maps; `proposalOf`; `reject`; `refsOf` (its preview) | :425–433; :435–452; :453–460; :461–473 (:470) | :461–469; :471–488; :489–496; :497–509 (:506) |
| `run-tools.ts`: the adapter's ticket, `begin`, nested `gate.begin`, `ordinals.set` | :485, :488–497, :491, — | :521, :524–533, :527, :532 |
| `run-tools.ts`: the plane's `rejected` (`{ name }`); the decide path's `begin` (its `gate().begin`); `nested` (`prepared.set`) | :790–812 (:810); :830–847 (:836); :849–874 (:869) | :837–859 (:857); :877–894 (:883); :896–921 (:916) |
| `run-tools.ts`: the intent reader | :932–955 | :979–1002 |
| `composed-run.ts`: `startCensusRun`; the test command's proposal (`preview: args`); `createEffectGate`; the plane's `gate` | :475–483; :1042–1052 (:1047); :1379; :1516 | :485–493; :1062–1072 (:1067); :1399; :1536 |
| `composed-run.ts`: the binding's `proposed` and its comment; `buildRun`'s return | :1985–1986; :2260 | :2010–2011; :2295 |
| `composed-resume.ts`: the reopens | :165–170, :180–182, :257–262 | :165–174, :184–189, :261–266 |
| `composed-engine.ts`: its intent read | :296 | :304 |
| `contracts`: `schemas.ts` `SchemaSources`, `schemaSources` | :157–225, :227–296 | :158–227, :229–299 (`runCreatedRevisionSources` :36, :227, :298) |
| `contracts`: `run/index.ts` `EffectIntendedBody`; `admissions.json` | :134; :135 | :134 (`RunCreatedBodyV2` :185); :135 (`RunCreatedBodyV2` :377) |
| `ledger.ts`: the own-content check; the group cap | :1056–1080; :1081–1094 | :1066–1090; :1091–1104 |
| `sdk/api/index.api.json`: the `effects` namespace | :980–987 | :996–1002 |
| `live-safety.test.ts`: `TESTS` | :182–253 | :182–271 (last entry :270) |
| `approval-support.ts`: `answerPending` | :266–281 | :268–283 |
| `composed-default-ask.test.ts`: the approve-and-retry case, its wait and answer, its journal read | :156–171, :185–191 | :157–172 (:169, :170), :186–192 |

New anchors: `bodies.ts:906` (`runCreatedRevisionSources`), `run-seams.test.ts:184–197` (:194, the id pattern), `append.ts:106–111` and :285–338 (the provider-id check, its join-key refusal :326–336), `append.test.ts:594–616` (the `surface: { toolCallId }` form), `drafts.ts:74` (`effectSlot`), `composed-run.ts:724` (the `capabilities` getter), :2160–2178 (the kernel's decide hook), `run-tools.ts:358` (`nested`'s signature), :749 (the seams' `effect()`), `intake.ts:48–56` (`CallOrigin`), `scan-support.ts:73` (`scanWorld`).

### 2.2 Tags dropped

Every [T94n.5a], [T94n.5b], [T94n.6], [T94n.6a] and [T94n.7] tag is dropped: the landed code confirms each claim it marked (the registration order, `TESTS`' last entry, `sdk` 0.16.1 with `^0.18.0`, `contracts` 0.35.7, the `skill.script` intent on the decide hook, T94n.6a's scan support, ADR-357's number). One claim did not hold and is removed: T94n.5b's contingent resume legs do not come here, since T94n.5b landed them (ADR-354 decision 2: both call sites pass the presets, and R21 refuses a resume whose presets differ).

## 3. The design points, with their evidence

### 3.1 The form

- **`heniochos/effect-intended@2`** (`schemas/effect-intended.2.json`): revision 1's members (`effects.ts:155–167`) plus `preview: Type.Optional(contentRef())` and `surface: Type.Optional(object({ toolCallId: <the label form> }))`, closed. The label form is `Type.String({ minLength: 1, maxLength: 256, pattern: "^\\S+$" })`, which `model.ts:43` and `bodies.ts:71` each declare locally; the `tool_call` part's `call` is that form (`model.ts:488–493`), so every id the decide path holds (`entry.p.call`) already passed it.
- **Why `surface`** (ruling 2 for T94n.7a, point 4). REQ-RUN-200 (spec :1486; index T21) records provider and participant identifiers as `surface` fields, never join keys, and ADR-104 (:40) allows them "only inside a `surface` object". `ledger`'s `checkJoinKeys` (`append.ts:285–338`, run at append, :551) refuses a `PROVIDER_ID_FIELDS` name (:106–111, `toolCallId` first) outside `surface` and a `surface` value reused as the body's `correlationId` or `callId`; its case shows both (`append.test.ts:594–616`). `model-aisdk` names the same id `toolCallId` (`model-aisdk/src/index.ts:133`). No landed `contracts` source declares a `surface` object yet; `tools.call.rejected`'s `surface` is a digest string, another kind's member.
- **The slot rule.** The intent's `correlationId` is `effectSlot(effect)`, `e<n>` (`drafts.ts:74`, :83). A tool-call id equal to it would make the decide group refuse `provider_id_as_join_key`, so the call would never run; `previewIntendedDraft` leaves `surface` out then, and that batch resumes as the interim (fail-closed). No landed world uses an `e<n>` id.
- **Registration** (ADR-304 decision 9; ADR-357). `intendedRevisionSources` (`{ EffectIntendedBodyV2 }`, in `sources/effects.ts` beside `settleRevisionSources`) is imported into `schemas.ts` and appended to `SchemaSources` and `schemaSources` directly after `runCreatedRevisionSources` (`schemas.ts:36`, :227, :298; `bodies.ts:906`), which registers last after `requestDecisionSources`. No earlier type's printed form changes.
- **Export and reachability.** `EffectIntendedBodyV2` from `@heniochos/contracts/run` beside `EffectIntendedBody` (`run/index.ts:134`). `run.api.json` exports `EffectIntendedBody` and `EffectDelivery` and holds `ContentRef` internal, so no declaration becomes newly reachable (`semver.mjs:193–197`). `run-seams.test.ts:184–197` holds each exported record type to a source keyed by its name with an id matching :194's pattern and a committed file: the source key `EffectIntendedBodyV2`, id `heniochos/effect-intended@2` (one segment) and `schemas/effect-intended.2.json` meet it. The other cases that read generated reports read their own subpaths by name, and `effects`' `surface.test.ts:172–200` reads `run.api.json` for `DispatchPermit` uses, which the new type has none of.
- **`kind-fields.json:39`:** `"versions": [1, 2]`, `"contentSlots": ["args", "preview"]` (append refuses a content reference outside the kind's declared slots, `append.ts:247–251`; the registry's generator checks only the list's form, `tooling/registry/generate.mjs:220–226`), and the basis appended with: "; revision 2 adds the call's stored preview, content by reference in the preview slot, and the provider's tool-call id in `surface` (`toolCallId`, REQ-RUN-200), written only on the composed run's decide path for a model-proposed call (D-T68-5, D-T94n.2a-1; T94n.7a, ADR-358)", in :41's form.
- **What `pnpm api` and `pnpm semver` size** (`semver.mjs`):
  - **`contracts`:** one `schema-added` (:266–270), one `payload-version-added` (:234–236) and one `export-added` (:188–192), each minor-sized (`bumpSize` :38–58), so a patch in 0.x: 0.35.7 → 0.35.8.
  - **`effects`:** three `export-added` (`EFFECT_INTENT_REVISION`; `previewIntendedDraft`, `intendedDraft`'s parameters plus `toolCallId?: string`; `beginWithPreview`, `EffectGate.begin`'s parameters and result, `contracts/src/run/effects.ts:172–176`, plus `gate` and `toolCallId`), each naming only declarations the report reaches: 0.6.0 → 0.6.1. `beginWithPreview` joins `api/policy.json`'s `asyncExports` (`report.mjs:520`).
  - **`sdk`:** its report reaches `effects` only through the namespace (`index.api.json:996–1002`); `run-tools.ts` and `run-takeover.ts` are internal and `ComposedToolPlane`'s signature does not change (`sdk/src/index.ts:104`; `nested` already answers `CallRecord | Refusal`, `run-tools.ts:358`). Expected unmoved at 0.16.1; its `^0.6.0` (`package.json:40`) holds 0.6.1, and `sdk` is the only package depending on `effects`.
  - **No other move:** `kernel` 0.13.0, `ledger` 0.18.0, `tools` 0.4.2, `authority` (test only); the lockfile records workspace links.

### 3.2 Every reader of `effects.effect.intended` (at cc094cfa)

Every reader selects by kind and reads revision 1's members, which revision 2 keeps; no reader was added by T94n.5a to T94n.7 (`git grep` over every `src`). `authority`'s `currentRevision` judges its own kinds only (`kinds.ts:118–138`).

| reader | anchor | reads | revision 2 |
|---|---|---|---|
| the effects fold, and through it the gate's load, recovery, `inspect` and T94n.6a's `inspectComposedRun` | `effects/src/fold.ts:109–110`; `gate.ts:1184`, :1310 | `tool`, `args`, `delivery`, `repeatOf` | kept |
| the gate's view | `fold.ts:158–168` | no intent member | unchanged |
| the kernel's state and the restore's answers | `kernel/src/state.ts:194`; `resume.ts:166`, :199–209 | kind | passes by |
| `authority`'s run folds | `continuation.ts:93`; `stage.ts:77` | kind and scope | passes by |
| `context` | `state.ts:87` | kind, effect | passes by |
| the projection and search | `ledger/src/projection.ts:363`; `search.ts:37`, :86 | `delivery.recovery`, kind | kept |
| `verify` | `attempts.ts:121–122` | `tool.id` | kept |
| `sdk`'s readers | `composed-engine.ts:304`; `run-egress.ts:357–363`; `run-parts.ts:406–417`; `run-takeover.ts:208–225`, :238–245; `run-tools.ts:979–1002`; `run-use.ts:34` | kind, effect, `tool`, `args`, `delivery`, `repeatOf` | kept |
| the resume binding | `run-takeover.ts:140–194` (`proposedCalls`) | becomes the reader of `surface` and `parent` | reads them (deliverable 3) |
| the census | `sdk/test/census.ts:101–124` | kinds, the settle's outcome | passes by |
| tooling tests | `completion-gate`, `sdk-composed-containment`, `sdk-composed-macos`, `tools-acceptance`, `scoring-runs`, `verifier-sandbox`, `verify-integrity`, `verify-protected` | kind, `tool`, `delivery`, scope | kept |
| stand-ins writing revision 1 | `authority/test/continuation-support.ts`, `revalidate-support.ts`, `stage-support.ts`; `kernel/test/resume-support.ts`; `ledger/test/erase-cases.ts`; `tooling/test/binders.test.mjs`, `kernel-run.mjs` | — | unchanged |

No test asserts a composed intent's schema id (`git grep effect-intended` at cc094cfa finds the stand-ins, the reports and the sources only).

### 3.3 The answered ids

- **The kernel's contract** (`resume.ts:178–242`) is unchanged: it counts an answer after the last close (:199–209) and throws, so the resume suspends, if the answered set names a call the completion lacks, repeats an id, or is empty exactly when an answer follows (:221–231); where every call is answered it restores nothing (:232–234).
- **The landed helper** (`run-takeover.ts:140–194`) reads answers after the completion (:147–150), answers nothing if any follows (:151–155), and throws on an unreadable response (:156–160).
- **The `parent` marks.** A tool-initiated call's intent is begun by the adapter at revision 1 (`run-tools.ts:524–533`) with `parent` (`proposalOf`, :471–488) and no `surface`, so it is passed by. Its rejection, recorded by `nested`'s `reject` (:906), now stores its `parent` (`CallOrigin.parent`, `intake.ts:48–56`; point 6), so it is passed by too. A model call's rejection (`propose` :795; `rejected` :837–859) has no `parent`.
- **The no-id rule.** If every answer read is passed by, an empty set while an answer follows would make the kernel throw (`resume.ts:228`); the helper answers nothing then.
- **What stays the interim:** a top-level intent with no `surface` (a run recorded before this ticket; a kernel-origin intent; an id the slot rule left out), or a rejection whose content is not `ok`, not JSON or holds no string `call` (`{ name }` alone, :857).
- **Repeated ids** are passed as found, so the kernel suspends the run rather than the helper hiding an inconsistent record.
- **The landed resumes, case by case:** no answer after the close (the crash and host-stop cases, T94n.2b's and T94n.4a's asks killed outside the window) answers as before; every call answered (the asks' waits with one call per asking step, the asymmetry and egress resumes) restores nothing, as before; a partly answered batch is only the interim case, which is turned. AC7 has the worker list each.
- **The turned case follows from the revision alone** (ruling 1 for T94n.7, point 3). Its world, steps and kill are unchanged, and it passed unchanged at T94n.7's gate. Call 1's intent names `toolu_1`, so the binding answers `{ calls: [toolu_1, toolu_2], answered: ["toolu_1"] }`; the crash leaves the turn open, so the restore keeps it (`resume.ts:240`) and `tool-loop` dispatches call 2 alone (ADR-340 decision 3). The `after` and `all` slices (`split`, `composed-restored-calls.test.ts:41–52`) bound the new assertions, as review 1 asked.

### 3.4 The nested seam (ruling 2 for T94n.7a, point 5), confirmed at cc094cfa

- **The defect stands, its anchors moved:** the adapter's `let ticket = tickets.get(p.call)` is `run-tools.ts:521` (68f48f9a :485), its `ordinals.set(p.call, …)` :532, and `nested`'s `prepared.set(q.call, …)` :916 (:869). A nested call's id is the tool's (`intake.ts:393–401`). With an id equal to a prepared call's, the nested call skips `gate.begin` (:525–533) and runs under that call's ticket, and its `prepared.set` also repoints the other call's own seams (`effect()`, :749, which feeds its proposal, context and refs). The way in is `run.tools().nested(…)`, whose one landed use is `composed-tools.test.ts:273` with the fresh id `toolu_n`.
- **The fix** (the first of ruling 2's two forms): after the parent check (:897–900) and before intake, `if (prepared.has(call.call)) return refusal("duplicate_call", "a nested call's id repeats a call this run prepared")`. Every `tickets` and `ordinals` key is a prepared call's id (`tickets.set` :887 and `ordinals.set` :888 after `prepared.set` :799; the adapter's `ordinals.set` :532 for a call prepared at :799 or :916), so no nested call then reads another call's ticket or overwrites its entries. The refusal records nothing, as `unknown_parent` does (:899), and its code is unregistered as that one is (`refusal` takes any snake_case code, `contracts/src/errors.ts:25–32`).
- **The second form, not taken:** reading `tickets` only for a model-origin call and keying the maps by origin changes four maps and every read of them for the same guarantee.
- **REC.2 reading 3 of the first draft closes** (§ 5 of the ledger lines): with the intent's and the rejection's `parent` marks and the repeated-id refusal, no record of a tool-initiated call answers a batch call. A rejection recorded before this ticket has no mark, but in such a run its parent's intent has no id, so the binding answers nothing.

### 3.5 The not-reloaded case

As the first draft gave it, with its anchors unchanged at cc094cfa (`engine-held-answer.test.ts`, `broker-support.ts`, `admit.ts`, `reopen.test.ts` unchanged) except `answerPending` (`approval-support.ts:268–283`) and `composed-resume.ts`' reopens (:165–174, :184–189, :261–266). Its first run starts through `startRun` with no submission, so its header is revision 1, which T94n.7's journal skips.

## 4. Ruling 3's point 2, fact by fact

| fact | checked at cc094cfa | how the forms meet it |
|---|---|---|
| versions: `contracts` 0.35.7, `ledger` 0.18.0, `sdk` 0.16.1 with `^0.18.0`, `kernel` 0.13.0, `effects` 0.6.0, `tools` 0.4.2; lockfile unmoved | `package.json` :3 each; `sdk/package.json:46` | `contracts` → 0.35.8, `effects` → 0.6.1; `sdk` expected unmoved; `kernel`, `ledger`, `tools` unmoved; no lockfile move |
| registration order | `bodies.ts:906`; `schemas.ts:36`, :227, :298 | `intendedRevisionSources` directly after; no earlier printed type changes; the contract (deliverable 1) and ADR-358 (AC12) say so |
| `TESTS`' last entry | `live-safety.test.ts:270`, `test/composed-scan.test.ts`, under T94n.6a's comment (:262) | no new file planned; any goes after :270 under a T94n.7a comment |
| the defect's anchors | `run-tools.ts:521`, :532, :916 | the defect stands as ruled; deliverable 4 and AC5 |
| T94n.7's composition | `composed-engine.ts:856` (`call.request` kept), :868 (the journal); `composed-run.ts:367–378` (`submission`), :2056–2066 (the fifth argument) | the comment ruling 2 named is `composed-run.ts:2010`; no form here reads or writes `ledger.run.created`, its kind line (:76), `RunCreatedBodyV2` or the journal (ADR-357 decision 7); AC6's first run has a revision-1 header |
| `run-seams.test.ts:194` | the pattern admits an optional owner segment | `EffectIntendedBodyV2`'s one-segment id meets it with its source and file (§ 3.1); T94n.7's lesson is in AC10 and the hints |
| ADR-357 decision 8's lines | ADR-352 :73, ADR-353 :64, ADR-354 :55 and :62, ADR-355 :62, ADR-356 :9 | met: ADR-352 (the mount's intent stays revision 1, its `root` in its arguments, decision 6), ADR-353 (the `skill.script` intent at revision 2 through the decide hook, `composed-run.ts:2160–2178`), ADR-355 (reuse met by T94n.6's resumed case; no request form here), ADR-356 (the resume's `buildRun` binds `capabilities`, `composed-run.ts:724`); passed on: ADR-354 reading 3 to T94n.8, else REC.2 (no MCP server in these resumes; about 55 here, 154 at 2.8 times) |
| the rows | D-T77-4 and D-T94h-1 DONE (2026-12-08T10:34:57Z); D-T94n.7-1 (five readings), D-T94n.6a-1 (seven); the 2026-12-08 pointers on D-T94n.2a-1 and D-T94n.4a-1; T95's note of 2026-12-08 | neither DONE row is cited; D-T94n.7a-1 repeats no reading; D-T94n.2a-1 takes its insert note as the pointer says; D-T94n.4a-1 takes its note at the close only; T95's new note names the intent, not the receipt |
| ADR numbers | ADR-357 the last | ADR-358 |
| the census | 45.3 and 35.7 s at T94n.7's gate, at revision 1 | § 8 |

## 5. Ruling 2's points 4 to 7

- **Point 4,** `surface: { toolCallId }` throughout: the source, `kind-fields.json`'s basis, the draft and export (`previewIntendedDraft`'s and `beginWithPreview`'s `toolCallId`), the answered-id rules, AC1 to AC4, the ledger lines and ADR-358 (AC12). Review 1's C5 text is rewritten to state the ruled form. The slot rule is new here (§ 3.1).
- **Point 5,** deliverable 4 and AC5, priced (about 63; 176 at 2.8 times), in the checkpoint. No landed assertion changes (deliverable 6's last bullet).
- **Point 6,** deliverable 3's second bullet and AC4's nested rejection's case with its mutant; reading 3 closes (§ 3.4).
- **Point 7,** REQ-SEC-203 left out (the contract's bound ids).

## 6. The security checks, each with the case that fails without it

| check | case | fails without it |
|---|---|---|
| a revision-2 intent names its own call, in its decision's group (REQ-RUN-300) | AC3: `surface: { toolCallId: "toolu_1" }` on the edit's intent, committed with its decision | the decide path at `gate.begin` |
| the id is a `surface` field, never a join key (REQ-RUN-200) | AC1's schema cases; AC2's slot case | a top-level id (the schema refuses it, `ledger` refuses it `provider_id_outside_surface`); the mutant keeping an `e<n>` id (refused `provider_id_as_join_key`) |
| no answer is read as another call's | AC4's second-call case | the positional mutant |
| a tool-initiated call's intent answers no model call and hides no batch id | AC4's nested intent's case, beside an intent naming `toolu_1` | the mutant without the intent's `parent` rule (the batch falls back to the interim) |
| a tool-initiated call's rejection answers no model call | AC4's nested rejection's case (its stored call names `toolu_2`, with `parent`) | the mutant without the rejection's `parent` rule (it answers `toolu_2`) |
| a nested call never continues or overwrites another call's effect | AC5: its parent's id and an earlier step's id refused `duplicate_call`, nothing recorded; the edit's one intent and settle its own | the landed lookup |
| an answered call is never dispatched again; an unanswered one is restored once (REQ-KRN-415) | AC4's turned case | the interim mutant: `[1, 0]` |
| an id that cannot be read fails closed to the interim | AC4's unreadable cases | a helper that passes them by answers a guessed set |
| no intent passes as decided after a resume that did not reload its grant (REQ-SEC-220, REQ-RUN-400) | AC6: the re-ask, the journal holding the pre-kill grant only | the `authority` reload mutant |
| revision 2 only through the gate `effects` built | AC2: the foreign gate refused `gate_unknown` | the mutant falling back to `gate.begin` |
| the preview is content by reference, keyed (REQ-SEC-223, REQ-RUN-208) | AC9: `hmac-sha256:`, `keyed-content@1`, a verified read; T94n.6a's scan with the case's argument canary | a preview inline (the schema refuses it) or plaintext in a record (the scan's passes, each with its positive control) |

## 7. The rows, and the binding rules

### 7.1 The rows

| row | at cc094cfa | at this insert | at this close |
|---|---|---|---|
| D-T68-5 | OPEN; last note 2026-11-30 (T94e: "Stays OPEN for T94n") | note | flips DONE under the date rule (AC3) |
| D-T94n.2a-1 | OPEN; T94n.7's insert note (2026-12-08) names T94n.7a its owner, giving it its note at its insert | note | flips DONE under the date rule (AC4) |
| D-T94n.4a-1 | OPEN; T94n.7's insert pointer (2026-12-08) | none (ruling 1 for T94n.7a, point 6) | dated note; stays OPEN for REC.2 (AC6) |
| D-T94-1 | OPEN; last note 2026-12-08T10:34:57Z (T94n.7) | note | dated note; closes stay T94o's |
| D-T94n.7a-1 (new) | — | — | opened, kind D, REC.2, four readings (ledger lines § 5.2) |

- **The date rule.** A flip needs a UTC date the row does not carry, or a full `date -u +%FT%TZ` stamp it does not carry. D-T94n.2a-1 already carries 2026-12-08, and each flipped row will carry this insert's `<date>`, so the close flips with its full close stamp.
- **The requirement index:** form A. REQ-DX-110 stays indexed to T94 and is stamped as a part (one reqindex warning). Bound without stamping: REQ-RUN-300 (T37), REQ-KRN-415 (T68), REQ-RUN-200 (T21), REQ-SEC-223 (T30), REQ-RUN-208 (T33), REQ-RUN-400 (T41) and REQ-SEC-220 (T58), each as the manifest's index at cc094cfa assigns it.

### 7.2 The binding rules for each resumed or killed case

| case | probe before the kill (ADR-337 d6) | kernel window (ADR-340 d10) | one call per asking step | no test-only `modelPolicy` | scripted exchanges only | broker record before the answer and the kill |
|---|---|---|---|---|---|---|
| AC3's read-back, AC5's nested seam | no kill | — | no ask | none | yes | — |
| AC4's turned case | call 1's CHECK dispatched first | a stop inside the batch, by design (D-T94n.2a-1's exit; ADR-340 decision 10) | no ask | none | yes, on the resumed run | — |
| AC6's not-reloaded case | `toolu_1` dispatched on `exec`, its probe recorded | outside it (the second `model.call.completed` group) | yes | none | yes, on the resumed run | yes |

No resume is stopped or killed. A child is stopped only by its own test (`crashedAt`, `writersWith`). No case reaches real `/usr/bin/sandbox-exec`.

## 8. The census

- Census runs start through `startCensusRun` (`composed-run.ts:485–493`), never `runs/start`, so their headers stay at revision 1 (T94n.7's gate measured them there).
- Their model-proposed calls begin on the decide path over the run's own gate (`composed-run.ts:1399`, :1536), so their intents move to revision 2, each with a preview stored through the run's writer, which resolves under the own-content check (`ledger.ts:1066–1090`), and an id in `surface`. No census world uses an `e<n>` id.
- The oracles (`census.ts:101–124`) read kinds and the settle's outcome; none reads an intent's or a header's schema. `census-world.ts` names no effect gate or intent (`grep`; its one match is the census gate's child), and nothing here adds a seam or a member (ADR-323 decision 8). The nested seam's check runs only on `nested`, which no census world calls.
- So the census passes with no world or expectation change, and this ticket adds no entry. Its only added cost is one more blob in each model-proposed call's decide group. T94n.7's gate measured the composition census at 45.3 and 35.7 s against its 180 s child bound: the worker records its runs' times, and a run past the bound is a stop.

## 9. The PHASE LOG line, and the size by file

- **The PHASE LOG `inserted` line** (ledger lines § 3.2) is 1,653 bytes as written (UTF-8, newline excluded, placeholders as written) and 1,676 filled, as placed in the validator copy (a 10-character date, `<base>` cc094cf, `<chainTip>` `stevenvitali/heniochos-spec1-t94n-7`, `<rounds>` 2): under 2 KiB.
- **The size by file:**

| file or group | earlier prices | at 2.1 times | at 2.8 times |
|---|---|---|---|
| `contracts` `src` and admissions: the source 17, registration 2, the row 1 | 20 | 42 | 56 |
| `kind-fields.json` | 2 | 4 | 6 |
| `contracts`' schema cases | 11 | 23 | 31 |
| `effects` `src`: the revision and draft with the slot rule 28, the export 25 | 53 | 111 | 148 |
| `effects/api/policy.json` | 1 | 2 | 3 |
| `effects`' cases (`test/intent-revision.test.ts`), the slot case among them | 66 | 139 | 185 |
| `sdk` `src`: the decide site 8, `proposedCalls` 42, `reject`'s `parent` 3, the nested check 8 | 61 | 128 | 171 |
| `composed-tools.test.ts`: the read-back 45, its mutant 12, the scan call 3, the nested seam's case 40 and mutant 15 | 115 | 242 | 322 |
| `composed-restored-calls.test.ts`: the turned case 45, its mutant 15, the helper's cases 40, the nested rejection's case 10 and mutant 10, the scan call 3 | 123 | 258 | 344 |
| `engine-held-answer.test.ts`: the not-reloaded case | 110 | 231 | 308 |
| `authority`'s test: the case and the reload mutant | 25 | 53 | 70 |
| shared: comments and assertions 5, versions 4 | 9 | 19 | 25 |
| **T94n.7a** | **596** | **1,252** | **1,669** |

The rounded rows sum to 1,252 at 2.1 times and 1,669 at 2.8 times; by deliverable (the contract's table) they sum to 1,252 and 1,668.

- **The checkpoint:** deliverables 1 and 2 with their cases, deliverable 3's site and deliverable 4, 224 (627 at 2.8 times); the stop-past figure 1,750 × 224 / 596 ≈ 658.
- **Review 2's claim** (deliverable 4) adds about 20 (the check 2, the case 8, a second mutant 10): about 616, 1,294 and 1,725, the checkpoint 244 (683 at 2.8 times), stop past about 693, (a) leaving 481 (1,347) and (b) 451 (1,263); the figures above are this revision's.
- **Past about 1,500 at 2.8 times;** the candidate moves are (a) the not-reloaded case, 135 (378), leaving 461 (1,291), or (b) D-T94n.2a-1's binding with point 6's hardening, 165 (462), leaving 431 (1,207). The nested seam's fix stays.

## 10. The validator's dry run

- **Run once,** in tree mode and in the foreground, with `--now` 2026-12-08T10:53:15Z from the clock (finished by 10:53:59Z), on a fresh `git archive cc094cfa6fff34b7ec430bdc999ae23e5d83bd1a` copy in the scratch directory, `TMPDIR` in scratch, a `mktemp` shim first on `PATH`, `--json` into scratch.
- **Placed once each, with no stubs:** the chain row after T94n.7's, the contract, the Plan extensions line (lead stamp 2026-12-08T10:53:15Z), the PHASE LOG line, `nextTicket` T94n.7a with `updatedAt`, T95's amendment note, and the three DEFERRALS notes; `<rounds>` 2, `<base>` cc094cf, `<chainTip>` `stevenvitali/heniochos-spec1-t94n-7`, every other `<date>` 2026-12-08.
- **Result:** exit 0, no violations, 91 warnings: the 90 accepted lines, every one seen, and this draft's `reqindex` line (ledger lines § 6). No `ledger` line, since `nextTicket` T94n.7a is then the lowest unlanded row; no other line.
- The copy was deleted after the run; nothing the check reads was edited after it.

## 11. Points for the coordinator

1. **The size passes about 1,500 at 2.8 times** (about 1,669; 596 at the earlier prices), under 1,750, so the draft is READY. At the last ten inserts' ratios (1.30 to 2.85) it would land at about 775 to 1,699. The candidate moves are in § 9; (a) the not-reloaded case shares no file or form with the rest, which makes it the cleaner cut.
2. **The `duplicate_call` code** is new and unregistered, as `unknown_parent` is; a different code, or registering both, is the coordinator's to rule.
3. **The slot rule** (`surface` left out for an `e<n>` id) is new here, from reading `checkJoinKeys` against `intendedDraft`'s `correlationId`; review 2 should weigh it.
4. **ADR-354 reading 3** stays D-T94n.5b-1's reading (3) for REC.2, unchanged, and is passed to neither T94n.8 nor T94n.8a (ruling 4 for T94n.7a, point 5); the ledger lines' § 5.1 and § 7 say so.
5. **Ruling 1 for T94n.7a** had no hash in any later ruling; its hash above is the file's at this revision.
