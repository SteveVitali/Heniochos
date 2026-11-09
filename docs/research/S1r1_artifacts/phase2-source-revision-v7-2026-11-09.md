# S1r1 phase-2 source revision v7

Recorded: 2026-11-09T17:22:22Z. READY FOR INDEPENDENT SOURCE REVIEW ONLY; not execution ready.

- The independent v6 review (verbatim SHA256 `9de87d06f7b324e8bd784b6e0b79acf1438f2e3a21c90004f5a297bfcdce71d9`) found 6 PASS / 3 PARTIAL / 0 FAIL.
- The v6 checkpoint `5a10f354dff5e4820ffa8662c7017b9587bc96edde1073c7e2187e64b288c05e`, its 243-entry coordinator snapshot and every earlier artifact are immutable and unchanged.
- The worker (a fresh Devin `subagent_general` context, runtime verified by the coordinator) changed only the live note (append only), spike source, v7 WIP and new v7-named artifacts.
- Nothing was executed, imported, acquired, installed or compiled. Both authorization flags stay false and STOP-PAID is unchanged.

## Review dispositions

| v6 group | v7 disposition | Evidence boundary |
|---|---|---|
| 1 PARTIAL provider identity | Weekly rotation confirmed from primary metadata. Effects on T1/T3/T5 and options A/A2/B/C are in `phase2-decision-options-v7.md`; no option implemented | Needs an operator ruling on how provider-preinstalled components are qualified; no source change can resolve it |
| 2 PARTIAL supply closure | **xz decode defect corrected** (below). xz filter flags added to the Node-only inspection proposal. Authentication inconsistency documented with a GET-only OpenPGP route for Node. T5/T6 basis stated; T6 scoped applicability recorded by evidence class | Real archive bytes, filter flags, tar format, `bin/node` digest and ELF data unread; no signature verified; no verifier found locally |
| 3 PASS workflow | Unchanged; the v6 workflow draft remains current | Placeholders stay placeholders |
| 4 PASS matrix | Unchanged: 447 outer, 0 nested, 16 discarded warmups | Every omission and observation remains open |
| 5 PASS validity | Unchanged | No probe or oracle executed |
| 6 PASS mechanisms | Unchanged | — |
| 7 PASS broker/stop | Unchanged; only the stage-wrapper receipt-shape check changed (below) | Control-only |
| 8 PASS finalization | Unchanged | Worst case 9,854 s exceeds the 1,200 s session cap; missingness is retained and nothing reruns |
| 9 PARTIAL history/admission | Bookkeeping recomputed (below); no proposal fields change, so no v7 register proposal file is needed | Admission readiness stays blocked |
| (i) integrity minor hardening | Done (below) | Integrity is not authority, and not tamper-proof |
| (iv) grant wording | Manifest and README now describe all 20 granted samples | Wording only |

## Source changes, each explained

1. **`acquire.py`: xz decode limit (material).** The fixed `memlimit=67108864` is removed.
   - The new `xz_declared_layout` reads the fixed xz framing before any decoder exists (stream header and footer, Index and every Block Header, each with its CRC32). It refuses unless the file is one single stream whose Blocks each declare exactly one LZMA2 filter with a dictionary ≤ `maxXzDictionaryBytes` (64 MiB, the `-9`/`-9e` dictionary).
   - The decoder then uses `xzDecoderMemlimitBytes` (64 MiB + 4 MiB). The declarations must satisfy `max < memlimit ≤ max + 8 MiB`.
   - Why: any standard preset up to `-9e` must decode, and a larger declared dictionary must refuse before decoding. The derivation shows the minimal limit is dictionary + 66,168 bytes on this host.
   - Nothing was loosened. All tar and decoder safeguards remain, and the layout check also refuses concatenation and stream padding before decoding, which the decoder already refused afterwards.
2. **`acquire.py`: typed refusals.**
   - The top-level handler adds `TypeError`, `AttributeError` and `IndexError` (for example a missing argv or a malformed declaration), so these exit 97 with a refusal record instead of 1.
   - `supply.json` is read through `integrity.bounded_json` (bounded, no-follow, regular file), with a dict-shape check.
   - Semantics are otherwise the same.
3. **`integrity.py`: regular-file and no-follow inputs.**
   - `open_regular` opens every integrity input with `O_NOFOLLOW|O_NONBLOCK` and requires `S_ISREG` on the opened descriptor. This also stops a FIFO from blocking the stage.
   - `exact_path` keeps the existing no-symlink, resolved-path-equality rule. `out/acquisition.json` now gets the same exact-path and regular-file checks as the other inputs, and `supply.json` is read through `exact_path` in `derive_resolution`.
   - Shape checks turn non-dict or non-list declarations and receipts into `ValueError` refusals.
   - Digest equality, the governing set and resolved-admission content are unchanged.
4. **`integrity.py`: member digest binding.** v6 accepted `selected.sha256` of None, which bound `bin/node` only through the archive digest plus extraction.
   - v7 refuses `selected_node_digest_unbound` unless the declaration carries a 64-hex digest equal to the extracted member.
   - Admission now states `executables.node.sha256: null` with an explicit status, so derivation refuses today, and a final candidate must bind the inspected digest.
5. **`prepare.py`: typed refusals.**
   - The integrity, baseline-component, derivation and per-record handlers add `TypeError`, `AttributeError` and `IndexError` where missing.
   - A top-level `refuse_malformed` writes a refused `qualification.json` and exits 97 for any remaining malformed-structure path, so a refusal is always on record and nothing exits 1.
   - The failure-list semantics are unchanged.
6. **`session.py`: typed refusals and receipt shape.**
   - The handler adds the same three classes (exit 97).
   - A parseable but non-object supervisor receipt is now recorded as `supervisor_protocol_failure` (stage invalid, 98) rather than raising.
   - The validity predicate requires `confirmed is True` on both stop records. The reviewed supervisor always emits booleans, so this is identical for every value it can produce.
7. **`supply.json`.** Four bounded xz declarations and an `xzFormat` description; schema label v7. `authorized` stays false.
8. **`manifest.json`.** `processIdentityReadGrant` is now an exact record:
   - `--ro /proc/<owned-victim-pid>/stat` only;
   - 10 inspect samples (landlock-deny and landlock-net; 30 dimension attempts), guarded at `run.mjs:76`;
   - 10 signal samples (landlock-net and landlock-scope), whose argv is built directly at `run.mjs:246` with the same pre-existing grant and without the line-76 guard;
   - 20 samples in total; control placements get no grant.

   Schema and status labels are v7. Every count is unchanged.
9. **`README.md`.** The v6 sentence about the grant is corrected in place (the v6 bytes are preserved in the coordinator snapshot), and a dated v7 section is appended.
10. **`admission.json`.**
    - Schema label v7.
    - The explicit null member digest and its status.
    - Two appended `unresolved` items (unobserved xz flags; image rotation and the pending ruling). The first nine are unchanged.
    - All 25 `sourceHashes` recomputed; 7 changed (README, acquire, integrity, manifest, prepare, session, supply).
    - `authorized` false and `providerBaseline.qualified` false.
    - The `GOVERNING_FILES` tuple is unchanged at 25 entries and equals the key set.

`run.mjs`, `finalize.py`, every `inputs/` file, `inventory.py`, `package.json`, `.gitignore`, `provider-baseline-v6.json` and `provider-observed-v5.json` are byte-identical to v6.

## Counts, cost and preservation

- Census: 447 outer samples, 0 nested srt commands, 16 discarded warmups and 36 unexecuted oracle specifications, all unchanged.
- The workflow is unchanged, so the cost envelope is unchanged: USD 0.217384448 modelled, USD 0.25 planning ceiling, USD 0.9939976585 remaining, USD 0.7439976585 after the reservation, and USD 0.2560023415 cumulative.
- No spend, reservation or resource row is proposed.
- All 10 findings and 5 obligations stay as in `current-register-proposals-v6.md`, which remains the current-only proposal artifact. No disposition, status or owner changes, no observation is satisfied, and no REQ is emitted.
- As in the note's §Proposed register entries, no new sources.csv row is proposed at preparation. The v7 pins read here (xz `49053c0a…`, runner-images `add4380b…`, release-keys `481637f8…`) are preparation receipts in the v7 read log, not adopted artifacts.

Remaining technical blockers:
- T1/T3/T5, blocked on the rotation ruling;
- T2, blocked on the authentication-standard ruling;
- T4, blocked on the Node-only content inspection, the parser review and member-digest binding;
- T6, which rests on judgment and needs a disposition;
- T7, implemented and awaiting the final C/W.
