DRAFT-READY FIX.15
Files are in docs/planning/work/BUILD/inserts/FIX.15/ (the coordinator's working directory):
- `101m_FIX.15__sandbox-runtime-abort-retry.md` 01a70da91806a5f0f0ae40946239e5b2b5187d7b1160d75635f7c94b908bd86d
- `ledger-lines.md` 1987e538a9efbb5caa8b891512f661e61c22e5e5fc0920e3bb42a843787b7576
- `notes.md` df3df397a3640b6f002f09518692e75358f09d4465425501702b65e584795bed

Harnesses that start real `sandbox-exec`, and their first command after the probe's `/usr/bin/true` (notes.md § 1 has every case):
- **Containment file:** e.g. `nc -v -z -w 5 127.0.0.1 <port>`, `cat`, `/usr/bin/env`, `touch .git/hooks/pre-commit`; counterpart case: curl under `retried`.
- **sdk-composed-macos:** `/bin/echo composed`. **sdk-macos:** `/bin/sh -c 'echo x > …'`, `/usr/bin/true`, `cat`.
- **verifier-sandbox:** `/bin/sh tests/run.sh`. **verify-protected:** the subject's `/bin/sh -c "printf … > test/protected.sh"`.
- **sandbox's `support.ts` `backend()`:** `LOCAL_CASES` (ac9's read is where the first abort fell), environment, generation, fence, case-variants, handle-opens, kit S2 and S6.
- **Left out:** the probe's no-op (it reports only `level: none` / `noop-failed`), interactive starts (mcp-sandbox, sessions), NFT-5's timed samples.

**Classification.** Only a `completed` result with exit signal SIGABRT, empty stdout, stderr exactly the intern.c:63 line (one trailing `\n` allowed), no write listed, and no stop requested. That rules out refusals, `killed` (backend kill), SIGKILL (fence kill), a program's own abort (other text), exit 134, and any run that wrote. The harness cannot see which process aborted or any effect outside a diffed workspace.

**Retry.** Once, immediately, same request, beneath the core's single-use guard: a retry above the guard would be refused `unauthorized`/`reused`. The provider's `setup`/`resume` are patched in place (test-only). Each attempt is printed (`sandbox runtime abort (ADR-408): … attempt 1 of 2`) and kept. A second abort is returned unchanged, so the case fails as today. The containment file leaves exactly one retried attempt's fence rows out of its counts (none if ambiguous); teardown still reads every row.

**Cases.** A new `runtime-abort.test.ts` over a scripted fake child (no process), AC1–AC6:
- one retry recorded; a second abort fails; ten not-retried rows (own abort, no text, SIGSEGV/SIGKILL, stdout, extra line, killed, code 134, refusal, write, stop);
- beneath the guard; fence-row exclusion; in-place patch.
- Mutants M1–M11 each have a failing case; reach checks R1–R6 run one real case per covered file.
- AC7 lists every landed assertion reading the changed paths (exact counts at containment :357…:2156, the signal-death throws, teardown, the sandbox files); all stay unchanged.

**Addendum 9 after FIX.15.** A classified first abort whose retry answers needs no gate rerun; its line goes into the run ledger as a retained attempt. Everything else keeps the whole-gate rerun: a second abort ("attempt 2 of 2", read as a signal death even if its case passed), an unclassified abort, an abort on a left-out path, any other signal death.

**Size.** 241 raw: 819 at 3.4, 699 at 2.9, 501–667 at the measured rates. Checkpoint at 195 raw (663); stop past about 850; named cut AC4 (about 75). No split.

**Points for you:**
1. sandbox's `support.ts` is in scope; without it the 2026-11-29 line can't close.
2. A composition's provider is patched in place, test-only.
3. The fake child is a scripted fake, not a real SIGABRT process. My reason, from reading only: macOS's crash reporter would write under your real home on every run.
4. The classifier matches the exact line, not a pattern.
5. I drafted a CLOSED line for the 2026-11-29 finding and its 2026-12-12 recurrence; a note is the alternative. D-T94n.3-1 reading 3 is left to REC.2.
6. In sdk-macos's `sh()` and sandbox's `outcome()` denial checks, a second abort can still pass silently, as any abort can today.
7. The 2026-12-14 and the 2026-12-12 FIX.4 lines are untouched: both are answered commands, not signal deaths.
8. No later contract names the abort. I drafted optional notes for T102 and T106.
9. Versions: none. Stamps no requirement id; binds REQ-PLAT-416, which the design is consistent with. ADR-408 refines ADR-345 decision 1 in its own text.

**Validator.** Run once on the archive copy with the `nextTicket` → FIX.15 edit: exit 0, no violations, 147 warnings. That is all 146 accepted lines plus the expected nextTicket line ("…'FIX.15' is not the lowest … ('FIX.13'…)"); none names FIX.15. Copy and scratch deleted (`test ! -e`). PHASE LOG line: 1,633 bytes with placeholders, 1,665 filled.

harness: claude-code/claude-opus-5-5/xhigh