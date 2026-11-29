REVIEW REVISE

1. **Blocking. Custody generation (draft :137, :227; AC2 :276).** "its connection's generation is custody's credential generation" can be read as the keystore's master generation. That generation changes only on rotate or restore (`keystore/src/custody.ts:969–982`, :1056–1073), so after a `recover` restart an old token would still match, and AC2's `token_stale` clause would fail. ADR-279:53 says "A custody restart has a new generation" (T85's test, `supervisor.test.ts:197–211`). Replace with: "its connection's generation is new on every custody start, `recover`'s restart included (ADR-279:53), and each token minted through the gate carries it; it is not the keystore's master generation, which only rotation or restore changes (`custody.ts:969–982`)". Add "a generation that is not new per start" to stop item :227.
2. **Blocking. AC9 :331 lets D-T85-3 and D-T61-4 close on evidence that misses their how-to-verify.**
   - D-T85-3 needs the engine's run admission to call `admit` and its token checks to go through the gate. That `launch` is T94f's (D-T79-8, draft :142), and under ruling 0 item 2 `EngineAuthority` is T94f's (D-T77-4).
   - D-T61-4 needs "T94's composed run", and T94c's admission binding is what calls the builder (:173).
   - Replace :331 with: "D-T85-3 and D-T61-4 get dated notes naming the clauses met here and stay OPEN: D-T85-3 for the `admit` call and the engine's token checks through `verify`, owner and trigger T94f (D-T79-8, D-T77-4); D-T61-4 for the composed run's refusals through the admission seam, owner T94c (D-T49-4, D-T64a-1), and for the fence record, owner T94d".
   - Replace :147's last sentence and stop item :228 with: "The engine's `EngineAuthority` is an input until T94f (ruling 0, item 2); the ADR records for T94f that `authorize` is synchronous (`contracts/src/engine/seams.ts:45–50`) and `verify` is not (`supervisor.ts:117–118`). This is not a stop."
3. **Blocking. AC5's fence-record case (:302) breaks the draft's own stand-in rule (:131).** `EffectGate.recover` needs three things: a takeover at the writer's fence, a held lease and a `revalidator` (`effects/src/gate.ts:1586–1611`). Its fence step also reads `previous`/`previousFence` from the resumed body (:1104–1110). All of that is T94d's (D-T78-4, D-T63-3), and none is on the list at :124–129. Move the case to T94d now:
   - delete AC5's "The fence's record" bullet and deliverable 5's read-back clause;
   - keep "`deps.record` binds to the request's part sink";
   - repoint T103's note (ledger-lines :85) to T94d's ADR.
4. **Advisory. Size (:424–445).** The per-file figures add to about 1,585 (675 source, 910 tests), not a centre near 1,450. That leaves about 10% headroom under 1,750, against recent overruns of 17–90%. AC5's 260 lines is light: T89a's single real-sandbox scenario took 406 + 217 lines. After item 3, the cuts read: "First, AC6's replay run, about 60, to T94c with D-T44-8. Second, AC5's broker-sourced fingerprint case, about 70, to T94c with D-T59-5's `fingerprints` binding, keeping a stand-in `RegisteredFingerprints` case here". Centre about 1,475.
5. **Advisory. AC3 (:282) is false through the supervisor.** `inspect` still calls every role port's `check` after a refused layout (`supervisor.ts:374–405`), and the refusal code is `profile_invalid`. Replace with: "`win32` is refused `profile_invalid` with the issue `target_unsupported` at `host/platform`, and a relative home with `home_invalid` at `host/home`; no role port's `start` is called".
6. **Advisory. Directories.** `openSqliteStore` opens the file with `DatabaseSync` and creates no directory (`ledger/src/sqlite.ts:324–329`), and the scan at :207 allows `node:fs` only in the host port.
   - Add to :153: "It also creates, when absent, the layout's `data/` and `trust/`, the backend's `state` root and the temp parent, owner-only; no other `sdk` module touches the file system".
   - Widen AC7's scan to `node:fs/promises`, `node:module`/`createRequire` and bare `fs`/`os`.
7. **Advisory. Platform source (:176, :122, AC1 :263).** `macosFacts` reads `os.platform()` and the real SystemVersion.plist (`sandbox/src/macos/host.ts:61–80`), and the backend calls `facts` and `checkHelper` at construction (`backend.ts:255–260`). So the non-darwin case cannot follow the injected host platform. Add to :176: "taken from the host port: `macosFacts`/`checkHelper` in production, injected in package tests; off darwin the field refuses with the core's `backend_missing` on Linux or `os_unsupported` (`sandbox/src/support.ts:112–130`)".
8. **Advisory. Imported secrets (:181).** `takeImportedSecrets` deletes from the object it is given (`environment.ts:167–181`), and the values can only be handed over once the child exists. Add: "The host port gives the live environment object, never a copy. The take runs before `supervisor.start`, and the custody port hands the values to `env-import` before it answers ready, so a failed hand-over is `custody_unavailable`".
9. **Advisory. Transport and adapter digest.** AC6 bans an ambient `fetch` (:310), but no input supplies the production transport. Add to deliverable 1: "`deps.fetch`, the caller's transport, confined to the placement's route base". Deliverable 4 (:164) also hashes "the model adapter", but `createAiSdkBackend` already sets its own `implDigest` from identity, adoption and wire (`model-aisdk/src/index.ts:226–231`), and the plan checks `bindings.model.adapter.implDigest` (`compose/src/resolve.ts:453`). Add: "The ADR records which digest names the adapter, and how each reads K7:408's 'packed local build', for REC.2".
10. **Advisory. Orphan.** §3.2's `'linux-helper'` kind (spec:877) is left to T108/T109 (:249), but neither skeleton names `sdk` or the composition. Add to AC9: "a kind H row for the `sandbox` field's `linux-helper` binding, owner and trigger T109's round-1b extend".
11. **Advisory. Where the real-`sandbox-exec` test lives (:187, AC5 :294).** Neither line names the location. Add: "under `tooling/test/` (expected `sdk-macos.test.mjs`), loading `dist`; no `packages/sdk/test/` case spawns `sandbox-exec`".
12. **Lines ruling 0 changes:**
    - Load :27–32: add ruling 0 (b5f0aec1…).
    - :15, :121, :264: cite "ruling 0, item 1"; :121 adds "with T94 AC2's `eval` clause".
    - :125: add "(ruling 0, item 2; the tests supply them as fixtures)".
    - :127: "(D-T44-8, T94c; ruling 0, item 4)".
    - :194: "proposed here" becomes "by ruling 0, item 3: the route on a brokered handle only".
    - :196: becomes "A `direct` handle is refused `credential_mode_refused` (`secrets.ts:445–462`); `credentials.direct` stays in D-T59-5's bindings half (T94c)".
    - :242: add D-T44-8 and D-T48-3.
    - :235, :339, :445: cite ruling 0.
    - :332: becomes "for the `sdk` model route's brokered handle (ruling 0, item 3)".
    - ledger-lines :14 adds "D-T46-7, D-T48-3 and D-T44-8, which name T94 only in their notes, go to T94c (T94b ruling 0, item 4)".
    - ledger-lines :22 adds "D-T46-7, D-T48-3, D-T44-8 to T94c (ruling 0);". Filled, that is about 1,925 bytes, under 2 KiB.
13. **Advisory. Records.**
    - Plan extensions (:14): write "and T94a landed at <T94a close> (<T94a PR>)", since the insert commits on T94a's close.
    - AC9: note D-T85-1 and D-T85-2, whose "T94's local composition" and sidecar mean T94b's and T94a's.
    - The chain row, the CURRENT STATE edit and the accepted-warning line are sound.

**Validator.** The baseline at 747d98b gave 0 violations and 48 warnings, all reqindex. With stub row 95a and a stub contract, plus the full insert (row, Plan extensions line, PHASE LOG line, CURRENT STATE edit and the seven notes), it gave 0 violations and 51 warnings. The three new ones:
- the expected `~ reqindex: ticket 095b_T94b__live-core-assembly-and-start-order.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`, which matches ledger-lines §5;
- the stub 095a's reqindex warning, from the stubs only;
- `~ ledger: LEDGER nextTicket 'T94b' is not the lowest chain row that has not landed ('T94'…)`, from the stubs only, because T94 and T94a are unlanded in the scratch copy.

The filled PHASE LOG line is 1,865 bytes.

**Only the operator can decide:** none.

**Writes:** one `mktemp -d` directory inside the scratchpad (the archive copy, an edit script and two reports), now deleted. Nothing else was written.