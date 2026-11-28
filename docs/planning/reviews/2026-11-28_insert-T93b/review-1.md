REVIEW REVISE. The START and all four draft hashes matched. I read everything at 02bc072, plus the drafts, the ruling and drafter-return.md (075069be…, also matched).
1. **Blocking, deliverable 7, draft :174 and :180.** The claim that both changed bindings "keep the recorded plan digest" is false for `verifyRetry`. Its control-strategy filler is a component of the composed plan (`kernel-run.mjs:434`, :451–454), the plan digest covers that plan (`compose/src/identity.ts:67`), and `createKernelFromAssembly` takes `plan: binding` (`assembly.ts:95`). The knob case keeps the digest, because declarations carry `knobs: []`. Change :174's last sentence to: "Both keep `toolLoop`'s version. The knob change keeps the composed plan, so its refusal differs only in `strategy.knobsHash`; `verifyRetry`'s filler changes the plan (`kernel-run.mjs:434`, :451–454; `assembly.ts:95`), so its refusal differs in `planDigest` and `strategy.id`:". Change :180 to: "each has a `strategy` member, and those differ; for the knob change they agree on `planDigest`;". notes.md:87 has the same error.
2. **Blocking: ruling 0 edits to apply.**
   - (a) Load :38: add "the coordinator's ruling 0 for T93b (`2026-11-28-T93b-ruling-0.txt`, SHA256 `614784ce0569758d07dd5a7b5815036f189d3c459d69ab88e012a7b94736c5b5`)". Cite its points at :139 (1), :143 (2), :215 and :341 (3), and :334 (4).
   - (b) Point 1, after :141: "- **The other form** (ruling 0, point 1). Keeping the `identityKind: "strategy"` brand over the new pattern sizes only `schema-changed` minors (0.33.2) but types a component kind as an opaque id, so it does not hold; the worker runs it once through `pnpm semver`, uncommitted, and records the verdict." Append to AC8 :268: "; both type forms, each with the semver gate's verdict".
   - (c) Point 6, :191: after "gains only additive options" insert "over T93a's landed form (T93a deliverable 3; ruling 0, point 6)". Add to deliverable 8 after :201: "- A helper option that conflicts with one T93a landed fires the stop rule."
   - (d) Point 5, ledger-lines.md: delete :25. Make :54 read "### 5b. T103's contract (taken; T93b ruling 0, point 5)".
3. **Advisory, draft :95.** `:926–932` is the cancel path's takeover, not unpark (unpark is :899–916, and it re-enters `resume`). Write "the cancel path's takeover facts (:917–936)". At :101, `resumeRun` spans :2609–2752.
4. **Advisory, draft :187.** Without `ResumeBinding.probes` (D-T90a-2's), the resumed `any` run is offered no `ExecHandle` (`kernel.ts:2723–2742`; ADR-288 d5). Append: "Its scripted turn proposes no command, since without `probes` the resumed `any` run is offered no `ExecHandle` (`kernel.ts:2723–2742`)."
5. **Advisory, draft :191.** The second-kernel refusals need a kernel and env built without starting a run, because `run` builds, starts and awaits (`kernel-run.mjs:186–214`). Add to the expected options: "a builder of the world's kernel and env that starts no run".
6. **Advisory, draft :336, ledger-lines :22 and :32.** "No record that met its registered schemas carried a `strategy` member" is literally false: T41's fixture takeovers met run-resumed@1 with `react` (`resume.test.ts:173`). Write "no run whose records all met their registered schemas could commit a takeover with a `strategy` member".
7. **Advisory, draft :278.** Use the T92a/T93a form: "It flips to `DONE` only on a `date -u +%F` later than every date the row holds, its routing note's included; otherwise the note reads "met, not flipped"".
8. **Advisory, other wording.**
   - Draft :129: write "the code identity's own schema and the four that embed it". There are exactly five files and no sixth.
   - Deliverable 6, add: "`support.ts:3–5`'s 'a body that fails its committed schema' is reworded as the test ledger's own check, which a real store does not make (D-T93b-1)".
   - ledger-lines :32: write "chainTip → stevenvitali/heniochos-spec1-t93a (unchanged)", as precedent does.

**What holds:**
- **Fix and pins.** The fix matches `loop.ts:38–40` exactly, with `identifierPatterns.componentKind` at maxLength 256. Only `run.ts:518` uses `id("strategy")`, and the cycle claim is right. I hashed the five schemas canonically and only run-resumed's digest is pinned (`lease.ts:22`, `api/index.api.json:905`). The cap goes 130 → 1,538 bytes, so about 5,359.
- **Semver and peers.** `signature-changed` major for contracts and ledger. There are 22 `^0.33.0` ranges, and the touch-point list is complete; `api/package.api.json:4` regenerates.
- **effects/src and the stand-in.** "No change under `effects/src`" is right: no grammar dependence. The stand-in change is test-only.
- **Red first and the real stores.** Red-first holds: `validateDraft` has no body check and `REQUEST_SCHEMA` is loose. Nothing in the drafts claims a real store refuses a bad body.
- **Feasibility.** The budget is credible: about 300 raw, about 460 at 54% over, inside about 610. The AC layers, the universal phase-gate AC and the style-gate clause are all present. The PHASE LOG line is 1,704 bytes filled.

**Validator.** 02bc072 alone: 0 violations, 48 reqindex warnings. With the insert: 0 violations, the same 48, plus one: "nextTicket 'T93b' is not the lowest chain row that has not landed ('T93a')". That one exists only because T93a has not landed. The 94a row and file already exist at 02bc072, so I stubbed T93a's landing instead (done line, lastCompleted and chainTip, a BUILD_INDEX row, runs/T93a.md). That cleared it, leaving three warnings that come from my crude stub alone.

**Operator only.**
- (i) Choosing the breaking move (0.34.0, 22 ranges) when the gate-additive brand-keeping form (0.33.2) exists relies on reading "holds" to exclude a mislabelled type.
- (ii) Editing `@1` in place for a disjoint pattern swap rests on reading U1 V5 (U1:904); `@2` would roughly double the budget.

**What I wrote.** Nothing outside one `mktemp -d` scratch subdirectory: the archive copies, the validator's TMPDIR and its `--json` reports. I deleted it afterwards.