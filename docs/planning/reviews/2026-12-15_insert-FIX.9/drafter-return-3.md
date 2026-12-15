DRAFT-READY FIX.9, FIX.10, FIX.11, FIX.11a

All four hashes matched: rulings 2 and 3 and reviews A and B. I started from the frozen rev-1 (byte-identical to my directory) and did ruling 2, then ruling 3.

Files (docs/planning/work/BUILD/inserts/FIX.9/):
- `101g_FIX.9__operator-include-route.md`: c5ed006d4b72a95f7880433ead540b476e2ba9b12472342c545bac90f7dd4a39
- `101h_FIX.10__plan-artifact-and-store-roots.md`: 60dec9b4df9116ecb24c71e5adef6f4b36d39512e38a1167cc9175be051a5a4e
- `101i_FIX.11__seeded-dry-runs-and-production-bindings.md`: 06498f263821bad1ea9f846810e80fc9e70e5e7e7c0a36d77c97a804dad21cc0
- `101j_FIX.11a__production-configuration-and-bin-start.md` (new): cff52691b9958e94b70cdb1f8846ed31dfbb3c0c60b4a3bcdd437dc16d36fac4
- `ledger-lines.md`: 631c9dfaae3e121f2f5f1400dc094b94f50ad6f051f144e7d7b2291237afffc0
- `notes.md`: 5c0b3a0dac0a57c59f55bf5b3083bb1125498d3a58cf80abe791d1e5dd8b83de (§ 4 unchanged; addendum 2, §§ J to N, is new)

Review A (ruling 2):
- **Replacements.**
  - C9: 13, 19 to 22 applied as given. 3 rewritten (point 2). 23's stop clause replaced by the document design (point 4).
  - C11: rewritten by hand, carrying 4 to 12 and 14. 1 became FIX.11a's configuration check. 15 to 18 were superseded by the installation record. 24 to 31 were re-priced.
  - N: 32 and 33 applied. L: 2, 18, 30 and 31 rewritten.
- **F1, unattended include.** FIX.11a refuses `config_invalid` at `["config","runs","admission","mode"]` when a non-empty include meets mode `unattended`. The check runs in the `bin` before any binding and in `createReferenceEngine`, with AC2 as its case and M4 as its mutant. FIX.9's insert adds OPEN FINDINGS § 6.5, owner "the coordinator (routing): REC.2". After the split that line names FIX.11a, not FIX.11.
- **F7 and F13, installation record (in FIX.11).**
  - **The record:** `trust/installation.json`, holding a version, a 32-byte nonce from `crypto.getRandomValues`, and four ids from `contracts.randomIds` (factory.ts:38).
  - **Write:** at 0600 through a temporary file opened `O_CREAT|O_EXCL` (keystore's `writeKek` form), then linked to the name, so it appears whole or not at all.
  - **Read:** on one handle, owner-only (`(mode & 0o077)===0`), bounded, then `validateConfig`.
  - **Identity:** `installation` is the SHA-256 of the nonce. The ids are read back in the bootstrap's call order, and ADR-403 records the departure from identity.ts:74.
  - **Refusal code:** `config_invalid`, which identity.ts:56 documents for a host's malformed configuration. It is used at `["installation",…]` (malformed), `["installation","mode"]` (loosened) and `["installation","created"]` (lost race). keystore's `custody_root_unprotected` and `custody_state_conflict` are the alternative, which you can choose instead.
  - **Cases:** reuse, malformed, loosened and concurrent, with M1 to M4, all in per-test roots.
- **F11, configuration document (in FIX.11a).**
  - **The file:** `trust/reference-agent.json`, beside `policy.json` (host.ts:123), named for its reader so it can't be taken for a policy layer. It is read once, capped at 65,536 bytes, owner-only, then `JSON.parse` with no reviver and `validateConfig` with `CONFIG_SCHEMA`. When it is absent, T100e's refusal stands as a case.
  - **Reader:** no landed one fits, because `readPolicyFiles` runs `parsePolicy`. It is written in that reader's bounded form, with no new dependency.
  - **Your premise doesn't hold.** No layout or sdk owner-only check exists to reuse. `readPolicyFiles` checks only for a regular file and its size, and `prepare` makes `trust/` 0700 only when it is absent. So FIX.11 writes the check once in the reference agent, from `node:fs` in keystore's form, and FIX.11a reuses it. The stop clause kept covers only a check that needs another package. Please rule on this.
- **F5, INJ-03g's denial:** text kept, world-shaping ban kept, and T102's note added.
- **Advisories:** 8 adds 1 raw to FIX.9, and 9, 10 and 12 were applied.

Split (point 6): one part would be about 460 raw, about 1,564 at 3.4 times, so I split at your expected seam.
- FIX.11 (101i, ADR-403) takes the dry runs and the identity, with `operator.designation`.
- FIX.11a (101j, ADR-404, branch `stevenvitali/heniochos-spec1-fix-11a`, deadline T105) takes the document, `runs`, the check, the `run` and the `bin`'s start.
- "Owed to FIX.11" reads as both, and both contracts record it. FIX.9's AC4 cut goes to FIX.11.

Sizes (raw / at 3.4 / at 2.9 / at measured rates; checkpoint; stop past; named cut):
- FIX.9: 307 / 1,044 / 890 / 702–885; checkpoint 108 raw (367); stop past about 369; AC4 to FIX.11.
- FIX.10: 339 / 1,153 / 983 / 733–954; checkpoint 161 raw (547); stop past about 498; the cut is about 99, leaving about 1,054.
- FIX.11: 228 / 775 / 661 / 496–643, or 254 / 864 with FIX.9's AC4; checkpoint 162 raw (551); stop past about 747 (about 670 with AC4); AC4, if it came here, goes on to FIX.11a.
- FIX.11a: 232 / 789 / 673 / 485–643; checkpoint 150 raw (510); stop past about 679; its process case goes to T105.

Review B (ruling 3):
- **Replacements.** All 42 C10 replacements were applied by script from the review's block. I amended 42: the cut is taken only at the checkpoint. L 43 to 48 and 50 fall in § 9. L 49 falls in the REC.2 note in § 7, the one line shared across the inserts, and it edits only FIX.10's clause there, so I didn't stop. Tell me if you read that line as FIX.9's.
- **Findings.** F1 `plan-resolves` adopted, with M7. F2 to F5 adopted: the builder in `identity.ts`, the conformance header, the c0 transcript, and `dry-run-scan`. F6 re-priced. Advisories 7 to 10 applied.
- **Point 4, discard rule:** AC2 (a), priced at +4 raw. Your figures (1,139, 157, 492) predate it, and with the cut FIX.10 now sits at about 1,054.
- **Points 5 to 7:** `<day>` on all OPEN FINDINGS, PHASE LOG and `Amended` lines. Both rulings recorded in ADR-402's decisions, with review points 1 and 5 marked ruled. Cap wording with no figures in all four contracts.
- **Extra edit:** FIX.10's ledger lines no longer say a committed claim report is regenerated (B finding 5).

PHASE LOG lines filled (a real day and base, "2 rounds"): FIX.9 1,761 bytes, FIX.10 1,790, FIX.11 1,501, FIX.11a 1,470.

Validator: one tree-mode run on a fresh archive of 944c5674, with all four rows directly after 101e. It exited 0 with no violations and 145 warnings:
- the 140 accepted lines;
- `nextTicket 'FIX.9'` vs 'T100e', which comes from simulating on 944c5674;
- four reqindex lines: FIX.9 REQ-SEC-518 (T48), and FIX.10 REQ-KRN-207 (T26), REQ-RUN-224 (T33) and REQ-SEC-518 (T48).

No other line. The copy and scratch are deleted (`test ! -e` confirms), and the outputs contain no home or tmp paths.

harness: claude-code/claude-opus-5-5/xhigh