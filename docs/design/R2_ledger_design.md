# R2 — Ledger design: schema, identity, storage tiers and projections

**Stream:** R · **Kind:** design
**Researched:** 2026-10-22
**Author:** R2 worker (wave 3, `synthesize-spec mode=run`, fresh context)
**Ledger rows covered:** R2
**Allocated REQ range:** REQ-RUN-200 … REQ-RUN-299
**Pins:**
- No repository was cloned or read for this unit. Every code-level claim about another system is cited through the accepted note that read it at its A2 pin (R1, K1, K4, K7, P1r1, P7, L1).
- Runtimes (spike; installed outside the repo under `~/heniochos-audits/_tools/R2/`): Node `v26.12.0` (`node-v26.12.0-linux-x64.tar.xz`, sha256 `fd47865ecd6391ebb431fc815e01b9135bf83ded5cf373247e9331e196b7aded`, checked against `https://nodejs.org/dist/v26.12.0/SHASUMS256.txt`; bundles SQLite 3.54.0) and `v24.22.0` (sha256 `cc2f601cee82d9a5a233302fe307abc600727035fd7d2c3a3571755989e95008`; SQLite 3.53.4), both published 2026-10-14 and so past the 7-day floor; the VM's preinstalled Node `v22.22.0` (SQLite 3.50.4). PostgreSQL 16.15 (Ubuntu package `16.15-0ubuntu0.24.04.1`), run as a throwaway cluster under `/var/lib/postgresql/R2-spike` bound to 127.0.0.1.
- Package exercised by the spike: `pg@8.23.1` (npm `dist.shasum` e4848051a04aa2f968fd5671d075f89e5e7918b9; published 2026-09-30; installed with `npm install --before=2026-10-15T00:00:00Z`, so every transitive package is past the floor; 14 packages in the lockfile).
- Specifications and docs fetched by this unit (single-point stamps in each finding; copies and a fetch log with sha256 values under `docs/planning/work/R2/fetched/`): RFC 8785 (JCS, Informational), RFC 9562 (UUIDs), RFC 9162 (Certificate Transparency 2.0, Experimental); SQLite `pragma.html` and `wal.html`; PostgreSQL 16 `runtime-config-wal.html` and `sql-notify.html`; Node `doc/api/sqlite.md` at `v26.12.1` and `v24.22.1`, `doc/api/single-executable-applications.md` and `doc/changelogs/CHANGELOG_V26.md` at `v26.12.1`; NIST SP 800-88 Rev. 2 (September 2025) PDF and the CSRC pages for Rev. 2 and Rev. 1; Temporal "Payload Codec" and "Codecs and Encryption" pages; Langfuse "Masking" page; DSSE `protocol.md` (default branch, not pinned); Apple's archived `fsync(2)` man page. EUR-Lex (GDPR text) was attempted twice and returned HTTP 202 with an empty body (INACCESSIBLE; not cited).
- Measurement: `docs/design/R2_artifacts/spike-ledger-store-bench.md` (spike tree `spikes/R2-ledger-store-bench/`).
- Accepted notes read at the anchors cited (no whole-note reads except R1's §3–§6 and closing sections): R1 (§1, §3, §4, §5, §6, closing sections), K1 (header, F12, §3.3–§3.12, §7, open questions), K7 (header, §3.5, §4.3, §6.6, open questions), K4 (header, F11, F17, §3.4–§3.16, §8, §9, open questions), A3 (header, §4, glossary §7.1, §7.3, open questions, REQ-ARCH list), L1 (F3, F5, F8, F12, §9, F23, REQ-PLAT-102), P1r1 (§1, REQ-POS-900–903), P7 (REQ-POS-800–821), E1 (REQ-EVAL-100–124). Registers: `findings.csv` rows FND-R1-001, -003, -012, -013 and FND-K7-017–021, FND-K4-021; `observation-obligations.csv` rows OBS-R1-001, OBS-L1-003, OBS-K1-003 (last row per id).
- Program files: `docs/1_meta_plan.md` §4, §5, §8; `docs/research/CONVENTIONS.md`; `docs/research-ledger.md` §0 (T1, T9) and change log; `docs/planning/DECISIONS.md` Q-1–Q-15, Q-46, Q-47; `docs/OUTLINE_TRACE.md` rows OL-009, OL-030, OL-046, OL-054, OL-110, OL-119, OL-121, OL-125; `docs/0_landscape_and_scope.md` §3.2 gap 7, §3.4, §5.3–§5.6; `docs/planning/units.json` (R2 and its consumers; scenario list S-a … S-l).

**Confidence overall:** medium-high for the write path, identity, ordering and fencing, which rest on converged prior art (R1) and on a local spike that measured three stores at N = 5 and exercised the fence, dense positions, intent uniqueness, the hash chain, directive replay and crypto-erasure as mechanism checks on two of them; medium for the governance design (redaction, erasure, retention), which rests on NIST SP 800-88r2 and a derivation, measured only for cost and for the erasure mechanism, with legal applicability unread; low-to-medium for tier figures off this VM: every number is from one Linux Firecracker microVM (4 vCPU) whose `fdatasync` reaches the guest's virtio disk in about 0.32 ms but whose flush to the host's stable storage is not observable from inside.

---

## 0. Scope, method and how to read this

- **Unit.** R2 designs the run ledger: the event envelope, identity, ordering, fencing and content-addressed artifacts (brief question 1); storage tiers and projections (question 2); redaction, encryption at rest and schema evolution (question 3); a throughput and latency spike (question 4); tamper evidence (question 5); and data governance of captured run content (question 6, OL-125). It owns four parts' worth of design: the ledger core (§3), the content store (§4), the storage tiers (§5) and the projection model (§6). §7 is the governance design; §8 records every deviation from R1's taxonomy (REQ-RUN-115) and answers the open questions the loop, composition and model-plane notes addressed to R2; §9 dispositions the three observation obligations; §10 marks the theses.
- **Inputs.** R1's candidate taxonomy (§5: sixteen families, seven projections, a 23-field envelope) is the starting point, as REQ-RUN-115 requires. K1's control-family proposal and run-start order, K7's plan binding and digest questions, and K4's model-call records and storage questions are reconciled here, together with the cross-note conflict rows FND-K7-017 and FND-K4-021.
- **Method.** Design by derivation over accepted notes, primary specifications and official docs, plus one local spike (CONVENTIONS §9): a deterministic synthetic 200-step coding run whose event kinds, order and payloads follow K1 §7.1, K4 §8, K7 §3.5 and R1 §5, written to embedded SQLite (`node:sqlite`), Postgres 16 and a file arm, under 29 conditions with N = 5 replicates each after one discarded warm-up. No code repository was read: where a claim about another system matters, it is cited through the accepted note that read the code at its pin.
- **Host.** All measurements are from this Linux cloud VM (Firecracker microVM, kernel 6.18.44, 4 vCPU Intel Xeon at 2.80 GHz, 15.7 GiB RAM, ext4 on a virtio disk, running as root in a container), not from the macOS host where L1 measured. Comparisons with L1's macOS figures carry that caveat every time.
- **Confidentiality.** No proprietary prior-project material was read or used. `local-only-docs/` holds only the term list in this VM, which was used only by the sweeps.
- **Reading order.** §1 answers the six questions in brief. §2 holds the evidence findings. §3–§7 are the design. §8 is the taxonomy decision record. The closing sections follow CONVENTIONS §6.

## 1. Summary

1. **Envelope, identity, ordering, fencing and blobs (question 1; §3, §4).**
   - An event's identity is `(runId, seq)`: `seq` is dense and gap-free per run, allocated at commit by a compare-and-set on `(fence, expected head)` that also enforces the writer fence (F2). Runs and conversations take UUIDv7 ids. Turns, steps and effects are run-local ordinals, and provider ids are never keys (F15).
   - A run is a line; branches are forks into new runs. The logical envelope keeps every R1 field, but the physical row is normalized: run constants live on the run row, durability and retention in the kind registry, producers in a table (F6). A commit id per group makes retries idempotent.
   - **Run-start order (resolves FND-K7-017, F1):** one atomic header group: seq 1 `ledger.run.created` (envelope, links, correlate keys), seq 2 `compose.plan.bound` (plan digest, definition digest, binding digests including the price table and capability snapshot), then `kernel.strategy.bound`, then `ledger.run.started` or the terminal refusal.
   - Captured content never sits in an event row. It is stored by keyed reference (`hmac-sha256:`), encrypted under a per-conversation key. Structural artifacts keep plain `sha256` over RFC 8785 canonical JSON (F13, F14). Request bodies are message-level chunks plus a manifest whose digest is the request digest (F7).
2. **Tiers and projections (question 2; §5, §6).**
   - Memory and embedded SQLite (`node:sqlite`, WAL, FULL) at C0. Postgres 16 or later, plus an object store for large blobs, at C1. Columnar export and archive through adapters at C2. JSONL is an interchange format, not a tier (F5).
   - Seven projections on one contract: per-run cursors, idempotent upserts, declared drops and lag. P-replay, P-transcript and P-search at C0; P-audit, P-eval and P-span at C1 (F10, F17).
3. **Redaction, encryption at rest, schema evolution (question 3; §7).**
   - Redaction happens at three points: at capture (credential patterns at C0), after capture (a system-stream record plus deletion of the ciphertext), and on export (no content by default, with a loss report) (F19).
   - Content is encrypted at the application level; envelopes rely on storage encryption and carry no content (F18).
   - Event bytes are never migrated: per-kind versions are decoded by read-time upcasters, runs keep their spec version, store migrations are forward-only, and projections are rebuilt (§7.5).
4. **Spike (question 4; F4–F12, sheet).** Three stores, 29 conditions, N = 5 each after a discarded warm-up, on a 200-step run of 2,412 events.
   - **SQLite FULL:** commit-group p50 629 µs, p99 3.9 ms, 1,317 groups/s (3.4 ms per model step).
   - **Postgres:** p50 1.44 ms, p99 4.1 ms, 634 groups/s per writer and 1,881 at four writers.
   - **File arm:** 908 groups/s with no atomic fence.
   - Replay takes 15–20 ms per run, and a projection rebuild over 24,000 events 150–173 ms.
   - The write path costs at most 0.05–1.6 % of K4's measured model latency.
   - Two results drive the design: R1's full envelope stored as JSON costs 4× the disk per event, and whole request bodies cost about 11× the content bytes. Encryption plus the chain add about 0.1 ms per group.
   - The fence, dense positions, intent uniqueness, chain, directive replay and crypto-erasure checks passed on both SQL stores. One defect class was found and fixed: a deduplication cache trusting uncommitted digests (F12).
   - The figures are from this Linux VM. L1's macOS SQLite figures are not comparable, because macOS needs `fullfsync` for durability (F21).
5. **Tamper evidence (question 5; §7.6, F16).** A per-run hash chain at C0 provides integrity: it is cheap, survives erasure, and is checked by `verify`. DSSE-signed head statements at run close and on export provide evidence against a writer at C1. Merkle consistency proofs and object lock are C2 options.
6. **Retention, erasure and PII (question 6, OL-125; §4.4, §7.3, §7.4, F13).**
   - Content and envelopes are kept apart. Erasure destroys a scope's keys (NIST SP 800-88r2's cryptographic erase needs plaintext never to have been stored) and is recorded in a system stream. Retention expires content or whole closed runs, each with a recorded head hash.
   - Datasets and exports are their own scopes, and erasure fans out to them through provenance.
   - Tiers: C0 for conversation scopes, the local keystore, redaction and erasure; C1 for principal keys, KMS, retention jobs and export profiles.
7. **Questions addressed to R2 (§8).** The decisions are:
   - K1's control family and three budget kinds are accepted.
   - Directives stay in executing events' payloads, with a completeness rule (F11).
   - `compose.plan.bound` stays a separate event at seq 2.
   - The digest is JCS plus SHA-256, and hand-rolled loops use `_<owner>.*` kinds.
   - `producer` carries the K7 instance id.
   - K4's request bodies are chunked, continuation data is `replay`-class content, and the price and capability digests ride in the plan bindings.
   - Twelve deviations are recorded (D1–D12): eleven from R1's taxonomy and envelope, and one type change from A3 and K1.
8. **Obligations (§9).** OBS-R1-001 and OBS-K1-003 are satisfied. OBS-L1-003 has a partial readout and is carried to X3. Five new obligations are proposed.
9. **Theses (§10).**
   - **Thesis H1 (one logical ledger) is supported** in its projection form (F22).
   - **T9 is supported for the ledger layer**; its overall mark stays weakened for the sandbox and PTY reasons S1 and L1 gave (F23).
10. **Requirements and decisions.** 41 proposed requirements in REQ-RUN-200 … REQ-RUN-249. One operator question is proposed as a §Q row: whether captured content is encrypted by default from C0 (open question 1).

## 2. Evidence findings

Findings F1, F3 and F13–F21 rest on specifications, official documentation and derivations; F2, F4–F12, F22 and F23 rest on the spike (sheet `docs/design/R2_artifacts/spike-ledger-store-bench.md`). Every figure is from this Linux VM (§0). Medians are over N = 5 replicates, with the range across replicates in brackets.

### F1 — The run-start conflict resolves into one atomic header group: `ledger.run.created` at seq 1, `compose.plan.bound` at seq 2, then `kernel.strategy.bound` and `ledger.run.started`

**Claim:** K1's order (`ledger.run.created{definitionHash, effectiveEnvelope}` → `kernel.strategy.bound` → `ledger.run.started`) and K7's requirement that `compose.plan.bound`, carrying a plan digest distinct from the definition digest, be the first event after `ledger.run.created` are both satisfied, and the identity question is settled, if a run's first commit group is its header in the order created → plan.bound → strategy.bound → started (or a terminal refusal), with the definition digest moved onto `compose.plan.bound`.
**Status:** VERIFIED (as a reconciliation of the two accepted notes; the header rule itself is a design choice exercised by the spike's workload, not by a kernel)
**Evidence class:** derivation
**Evidence:** K1 §7.1 ordering item 1 and §3.3 step A (`docs/design/K1_loop_control_envelope.md`) put `definitionHash`, `specVersion` and `effectiveEnvelope` on `ledger.run.created` and append `kernel.strategy.bound` before `ledger.run.started`. K7 §3.5 (`docs/design/K7_composition_definitions.md`) lists `compose.plan.bound` as "first event after `ledger.run.created`" and says "R2 owns the envelope and may fold the binding into `ledger.run.created`"; K7 §4.3 rule 5 records the plan digest in `compose.plan.bound` at C0. FND-K7-017 records the conflict. The argument: (1) A3 REQ-ARCH-121 gives each kind one owning part, so a plan binding folded into `ledger.run.created` would put compose facts in a ledger kind; keeping two kinds keeps ownership. (2) A run without a plan (S-HR1's hand-rolled loop, K7 §6.6) must still have a header, so `ledger.run.created` cannot require plan fields. (3) If the header events were separate commits, a crash between them could leave a run with an envelope and no plan, or a reader could see the run before its plan digest; one atomic commit removes both cases, and K7 REQ-KRN-207 (digest before the first model call) then holds for every reader. (4) The definition digest is provenance of the plan, so it belongs beside the plan digest; the configuration identity of a run is `planDigest`, and E2 keys cells by `planDigest` plus the recorded `effectiveEnvelope` (FND-K7-018 landing). The spike's workload writes exactly this header group on all 29 conditions (`spikes/R2-ledger-store-bench/lib/workload.mjs`, how to reproduce).
**Retrieved:** derivation written 2026-10-22T21:14:36Z over reads in 2026-10-22T20:38:59Z–20:45:21Z
**Counter-evidence:** Folding everything into `ledger.run.created` would save one event per run and one join for P-search. That saving is one row per run and is measured as negligible against the 2,400 events of a run (F6).
**Implication for the spec:** REQ-RUN-202; deviation D8; E2 cell keys use `planDigest` and `effectiveEnvelope`.
**Outline delta:** EXTENDS OL-030 and OL-046 (one header that identifies the run, its plan and its envelope for every consumer).

### F2 — A compare-and-set on (fence, expected head) inside the commit transaction gives dense positions, a working fence and atomic commit groups on both SQL stores, while letting the writer compute positions and hashes outside the lock

**Claim:** Because a fenced run has one writer, the writer can assign positions and chain hashes from its own head before the transaction, and the store only has to check `fence = mine AND head = expected` while updating the run row; on SQLite and Postgres this kept positions gap-free after a failure injected between the inserts and the commit, refused a writer superseded by a takeover with a typed error and no row change, refused a duplicate intent through a partial unique index with no row change, and let the new fence holder continue gap-free.
**Status:** VERIFIED (mechanism checks on two stores; the idempotent `commitId` retry is stored but its retry path was not exercised)
**Evidence class:** measured-spike
**Evidence:** Sheet §11 (one check run per SQL store, 20-step run, Node v26.12.0): `dense_after_failed_append {injected_failure: true, gapless: true, n: 116}`; `intent_unique {refused: true, error: "ERR_SQLITE_ERROR" | "23505", rows_unchanged: true}`; `fence {old_writer: "Superseded", rows_unchanged_on_refusal: true, new_writer_appended: true, gapless: true}`, identical on SQLite and Postgres. The append path is `BEGIN IMMEDIATE` (SQLite) or `BEGIN` (Postgres), `UPDATE runs SET head, head_hash WHERE run_key AND fence AND head`, inserts, `COMMIT` (spike `lib/store-sqlite.mjs` and `lib/store-pg.mjs`, how to reproduce).
**Retrieved:** checks at 2026-10-22T21:04:30Z (SQLite) and 2026-10-22T21:13:51Z (Postgres), in the run started 2026-10-22T21:04:29Z
**Counter-evidence:** The checks are single-process; a takeover by a second process racing a live writer was simulated by raising the fence between appends, not by two processes. A writer that lost its head after a crash must re-read it before appending, which is one query.
**Implication for the spec:** REQ-RUN-203, REQ-RUN-207, REQ-RUN-217; R1 REQ-RUN-100 and REQ-RUN-101 get their mechanism.
**Outline delta:** CONFIRMS OL-009 and OL-119 (the converged durable shape works on both candidate stores).

### F3 — "Durable before visible" needs SQLite `synchronous=FULL` in WAL mode and Postgres `synchronous_commit=on`; the faster settings keep consistency but can lose committed transactions on an OS crash or power loss

**Claim:** SQLite's documentation says WAL mode with `synchronous=NORMAL` "does lose durability" (a committed transaction "might roll back following a power loss or system crash", though transactions survive application crashes), while FULL is ACID in WAL mode because it syncs the WAL after each commit; Postgres's documentation says that with `synchronous_commit=off` "some recent allegedly-committed transactions" can be lost on an OS or database crash (up to three times `wal_writer_delay`), without inconsistency, and that the setting can be chosen per transaction.
**Status:** VERIFIED
**Evidence class:** official-docs
**Evidence:**
- https://www.sqlite.org/pragma.html (fetched 2026-10-22T20:45:09Z), `PRAGMA synchronous`: "FULL is atomic, consistent, isolated, and durable (ACID) in WAL mode"; "WAL mode is always consistent with synchronous=NORMAL, but WAL mode does lose durability. A transaction committed in WAL mode with synchronous=NORMAL might roll back following a power loss or system crash. Transactions are durable across application crashes regardless of the synchronous setting or journal mode"; "With synchronous=FULL in WAL mode, an additional sync operation of the WAL file happens after each transaction commit."
- https://www.sqlite.org/wal.html (fetched 2026-10-22T20:45:09Z): "All processes using a database must be on the same host computer; WAL does not work over a network filesystem"; "since there is only one WAL file, there can only be one writer at a time."
- https://www.postgresql.org/docs/16/runtime-config-wal.html (fetched 2026-10-22T20:45:10Z), `synchronous_commit`: "In off mode, there is no waiting, so there can be a delay between when success is reported to the client and when the transaction is later guaranteed to be safe against a server crash. (The maximum delay is three times wal_writer_delay.) … the database state will be just the same as if those transactions had been aborted cleanly"; "it is possible, and useful, to have some transactions commit synchronously and others asynchronously."
**Retrieved:** 2026-10-22T20:45:09Z (SQLite), 2026-10-22T20:45:10Z (Postgres)
**Counter-evidence:** The SQLite page itself calls NORMAL "the best balance between performance and safety for most applications running in WAL mode", and an agent run that loses its last commit on power loss resumes from the one before. But if the lost commit was an effect intent whose effect had already been dispatched, the effect ran with no durable record of it, which is exactly the case R1 REQ-RUN-102 forbids, so NORMAL cannot be the default.
**Implication for the spec:** The local store opens with `journal_mode=WAL` and `synchronous=FULL` by default and records both (L1 REQ-PLAT-102); NORMAL is an explicit, recorded `durability: 'process'` mode for throwaway or test stores. The server store runs `synchronous_commit=on` for durable kinds; per-transaction `off` is allowed only for kinds whose registry entry says `retention: 'debug'`. The local tier is single-host by construction (no network filesystem). REQ-RUN-205, REQ-RUN-206.
**Outline delta:** CONFIRMS OL-119 (durable before visible) with the concrete store settings that implement it.

### F4 — The durable write path costs about 3.4 ms per model step on SQLite and 7 ms on a local Postgres, far below model latency; relaxing durability is two to three times faster on SQLite but gives up durability

**Claim:** Writing the 200-step run (2,412 events in 887 commit groups, with 1,007 content blobs) took a median 673 ms on SQLite with `synchronous=FULL` (commit-group p50 629 µs, p99 3,875 µs; 1,317 groups/s, 3,582 events/s) and 1,398 ms on Postgres with `synchronous_commit=on` (p50 1,438 µs, p99 4,091 µs; 634 groups/s, 1,725 events/s), that is 3.4 and 7.0 ms per model step, which against K4's measured 0.45–7.0 s to first text per model call is 0.05–0.75 % (SQLite) and 0.1–1.6 % (Postgres); `synchronous=NORMAL` made SQLite 2.8 times faster at the median (227 µs, 2,607 groups/s) and Postgres `synchronous_commit=off` raised Postgres throughput 1.3 times (827 groups/s, p50 1,075 µs, p99 3,519 µs), because on a local server the five round trips per append weigh as much as the WAL flush.
**Status:** VERIFIED (N = 5 per condition on this VM; one VM, one workload)
**Evidence class:** measured-spike
**Evidence:** Sheet §6–§7, rows `sqlite-R2`, `pg-R2`, `sqlite-R2-normal`, `pg-R2-syncoff`; per-replicate write times in `out/raw.jsonl` (sha256 in the sheet); K4 §3.16 (`docs/design/K4_model_plane.md`): "Time to first text in the spike was 0.45–7.0 s across providers and arms". The Node line made no measurable difference on SQLite: v24.22.0 p50 668 µs [613–737], v22.22.0 649 µs [631–673], v26.12.0 629 µs [591–675].
**Retrieved:** measurement in the run 2026-10-22T21:04:29Z–21:33:44Z
**Counter-evidence:** One Linux VM with a 0.32 ms `fdatasync`; a laptop SSD, a network volume or macOS with `fullfsync` (F21) can be several times slower per flush. Postgres was on loopback with default settings and five round trips per append, so a remote server adds network latency per round trip, and a pipelined or single-statement append could remove most of the trips (not measured). Stores held 24,000 events, not millions (OBS-R2-001).
**Implication for the spec:** `synchronous=FULL` is affordable as the C0 default (REQ-RUN-205); REQ-RUN-249 sets the targets from these figures; the server tier keeps `synchronous_commit=on` (REQ-RUN-206).
**Outline delta:** CONFIRMS OL-119 (durable before visible at an acceptable cost); answers the landscape's §5.5 H1 "main risk: write-path latency" for single runs.

### F5 — One commit per commit group is 1.7–2.2 times faster per run than one commit per event, and the file arm is slower than SQLite at the same durability while offering no atomic fence

**Claim:** Committing each event separately made every commit cheaper (SQLite p50 379 µs, Postgres 1,074 µs) but needed 2,412 commits instead of 887, so writing the run took 1,174 ms instead of 673 ms on SQLite and 3,076 ms instead of 1,398 ms on Postgres; the JSONL-plus-pack file arm, with one `fdatasync` per group on the events file and on the blob pack when it changed, reached 908 groups/s (p50 992 µs, p99 2,790 µs; 976 ms for the run), against SQLite's 1,317 groups/s at the same durability, and its tail read took 15 ms because a file without an index is re-read and re-parsed, and one file per blob (file `fsync`, rename, directory `fsync`) reached 574 groups/s (p50 1,582 µs; 1,546 ms for the run).
**Status:** VERIFIED (N = 5)
**Evidence class:** measured-spike
**Evidence:** Sheet §6–§7, rows `sqlite-R2-perevent`, `pg-R2-perevent`, `jsonl-R2-pack`, `jsonl-R2-files`, `jsonl-B-min`. The file arm's fence is a value checked in one process only (spike `lib/store-jsonl.mjs`), like the lock-only transcript stores R1 read (R1 F17, F18).
**Retrieved:** measurement in the run 2026-10-22T21:04:29Z–21:33:44Z
**Counter-evidence:** Per-event commits have the lower p50 and p99 per commit, which matters if a single external action waits on a single event; the grouping rule keeps exactly the events that must precede an action in the group before it, so no action waits longer than one group commit.
**Implication for the spec:** REQ-RUN-204 (group between external actions); REQ-RUN-247 (JSONL is an export format, not a tier).
**Outline delta:** EXTENDS OL-119 with the grouping rule.

### F6 — OBS-R1-001: R1's full envelope costs bytes and read time rather than append latency, so the physical row should be normalized while readers still see every field

**Claim:** Storing R1's §5.3 envelope as a JSON document on every event cost 1,332 bytes of row per event against 405 for R2's normalized row (3.3×) and 1,534 bytes on disk per event against 384 on SQLite (1,492 against 439 on Postgres), slowed replay of the run from 14.6 to 22.5 ms on SQLite (20.5 to 26.9 ms on Postgres), and changed commit-group latency by less than the run-to-run spread (SQLite p50 679 µs [634–703] against 629 [591–675]; Postgres 1,576 against 1,438); a minimal envelope (run id, seq, kind, time, payload) had the smallest rows (332 bytes) but used more disk than the normalized row (464 against 384 bytes per event on SQLite), because it repeats the run id and kind as text in the row and the index.
**Status:** VERIFIED (N = 5)
**Evidence class:** measured-spike
**Evidence:** Sheet §6–§8, rows `*-R2`, `*-R2-envfull`, `*-R2-envmin`; storage table (`dbstat` for SQLite, `pg_total_relation_size` for Postgres, over 24,000 events per replicate). The R1 §5.3 baselines with content inline under a 16 KiB cap (`sqlite-B-full`, `sqlite-B-min`) stored 2,683 and 1,394 bytes per event on disk; a whole `sqlite-B-full` store held 9.98 MB per run against 5.68 MB for `sqlite-R2` (0.92 MB of events plus 4.76 MB of encrypted blobs), because inline content cannot be shared with the request-body chunks that repeat it. Postgres baselines: `pg-B-full` 2,328 and `pg-B-min` 1,374 bytes per event on disk (TOAST compresses the inline plaintext).
**Retrieved:** measurement in the run 2026-10-22T21:04:29Z–21:33:44Z
**Counter-evidence:** A normalized row needs a join (run row, producer table, kind registry) to present the full envelope; at 2,412 events the decode and fold of the normalized layout was still the fastest replay among the layouts that carry every field. Postgres TOAST compresses large plaintext text values, which narrows the envelope gap there.
**Implication for the spec:** REQ-RUN-209 (normalized physical row, full logical envelope); deviations D1–D6; the answer to OBS-R1-001 (§9).
**Outline delta:** CORRECTS R1 §5.3's implied storage form; EXTENDS OL-030 (envelope cost measured).

### F7 — Storing the whole request body per model call costs about eleven times the content bytes of message-level chunks and triples the tail latency; a manifest digest keeps the request digest without re-hashing the context

**Claim:** With K4's "request body by digest and artifact per call", the run stored 49.5 MB of plaintext content, almost all of it whole request bodies (51.6 MB on disk on SQLite, 53.2 MB on Postgres), against 3.70 MB of plaintext content in all for the chunked design (4.76 MB and 4.58 MB on disk), raised commit-group p99 from 3.9 to 12.0 ms on SQLite and from 4.1 to 9.8 ms on Postgres, and cut throughput from 1,317 to 694 groups/s (SQLite) and from 634 to 399 (Postgres); rebuilding a request from its manifest took a median 1.9 ms on SQLite and 10.6 ms on Postgres, where each chunk is one round trip.
**Status:** VERIFIED (N = 5)
**Evidence class:** measured-spike
**Evidence:** Sheet §6–§7, rows `*-R2` and `*-R2-fullbody`; the request-rebuild column (20 random manifests per replicate, each rebuilt, decrypted and length-checked; all `ok`). K4 §3.16 raised the question ("successive requests share long prefixes, so a prefix-chunked store would avoid quadratic growth"); R1 F9 measured the same growth for full checkpoints.
**Retrieved:** measurement in the run 2026-10-22T21:04:29Z–21:33:44Z
**Counter-evidence:** With compaction at 480,000 bytes the whole-body cost per call is bounded by the context, so its total grows with calls × context size rather than strictly quadratically. Rebuilding a body needs one read per chunk; a batched read would remove most of Postgres's rebuild time. Keyed digests deduplicate chunks only within an erasure scope.
**Implication for the spec:** REQ-RUN-218; answers K4 open question 4 (§8.4).
**Outline delta:** EXTENDS OL-115 (durable handles for off-context artifacts) to request bodies.

### F8 — Encrypting captured content, keying its digests and hash-chaining every event together add about 0.1 ms per commit group, under 0.1 % of model latency per step, but encryption costs a third of bulk-import throughput

**Claim:** On SQLite, AES-256-GCM plus HMAC digests added about 40 µs and the chain about 55 µs per commit group at the median of the encode stage (198 µs for R2 against 158 µs without encryption and 143 µs without the chain), moved commit-group p50 by 71 and 82 µs (629 against 558 and 547), added 2.8 % to stored blob bytes and 32 bytes per event, and cut bulk-load throughput from 5,614 to 3,636 events/s; on Postgres the same work added 55 and 71 µs to the encode stage while commit-group latency differences stayed inside the run-to-run spread; reading one content item took 39 µs encrypted against 22 µs plaintext on SQLite (217 against 127 on Postgres), and verifying the chain of a 2,412-event run took 67 ms on SQLite.
**Status:** VERIFIED (N = 5)
**Evidence class:** measured-spike
**Evidence:** Sheet §6–§8, rows `*-R2`, `*-R2-noenc`, `*-R2-nochain` (encode p50, commit p50 and p99, bulk events/s, blob bytes, chain-verify ms, content-read p50). Per model step, the 4.43 commit groups make the combined overhead about 0.4 ms on SQLite.
**Retrieved:** measurement in the run 2026-10-22T21:04:29Z–21:33:44Z
**Counter-evidence:** The chain's cost is mostly canonicalization (sorting keys and serializing each row); hashing stored bytes in a fixed field order would be cheaper but couples the chain to the physical layout. Bulk import (E5 datasets, sync from a local store) is where encryption shows, at 35 % of throughput.
**Implication for the spec:** REQ-RUN-220 and REQ-RUN-230 are affordable at C0; the operator question on default encryption (open question 1) has its cost figure.
**Outline delta:** EXTENDS OL-125 (governance cost measured).

### F9 — The embedded tier is a single-writer store: four local writers gained no throughput and paid tens of milliseconds at p99, while Postgres scaled with writers

**Claim:** Four processes writing four runs into one SQLite file at once reached 1,269 groups/s in aggregate [1,196–1,358] against 1,317 for one writer, with commit-group p50 693 µs but p99 54.9 ms [34.9–56.6] from lock waits, as SQLite's "only one writer at a time" in WAL mode predicts; four Postgres connections reached 1,881 groups/s in aggregate [1,735–1,985], 3.0 times one writer's 634, with p50 1,689 µs and p99 7,709 µs.
**Status:** VERIFIED (N = 5)
**Evidence class:** measured-spike; official-docs
**Evidence:** Sheet §6–§7, rows `sqlite-R2-conc4`, `pg-R2-conc4`; https://www.sqlite.org/wal.html (fetched 2026-10-22T20:45:09Z): "there can only be one writer at a time".
**Retrieved:** measurement in the run 2026-10-22T21:04:29Z–21:33:44Z; docs 2026-10-22T20:45:09Z
**Counter-evidence:** One process holding one connection and serializing appends from several runs in memory would avoid the busy-wait tail (not measured). Four vCPUs bound the Postgres scaling figure.
**Implication for the spec:** REQ-RUN-245, REQ-RUN-246: the local tier serves one host's runs, and team or fleet load goes to the server tier.
**Outline delta:** EXTENDS landscape §5.4 ("SQLite local → Postgres") with the measured reason for the step.

### F10 — Resume, tail, point and content reads take micro- to milliseconds, and rebuilding a projection over ten runs takes about 150–170 ms, so "rebuild, never migrate" is affordable

**Claim:** On SQLite, replaying the 2,412-event run (read, decode, fold) took a median 14.6 ms (165,000 events/s), reading the last 20 events 78 µs (p99 200 µs), a point read 6.5 µs, a content read 39 µs, and rebuilding P-search over ten runs (24,000 events) 150 ms; on Postgres the same operations took 20.5 ms, 285 µs, 132 µs, 217 µs and 173 ms.
**Status:** VERIFIED (N = 5)
**Evidence class:** measured-spike
**Evidence:** Sheet §7 read-path table, rows `sqlite-R2` and `pg-R2`; every content read and request rebuild in those rows returned `ok`.
**Retrieved:** measurement in the run 2026-10-22T21:04:29Z–21:33:44Z
**Counter-evidence:** Ten runs is desktop scale; a team server with thousands of runs needs per-run cursors and incremental projectors (REQ-RUN-240), and cross-run analytics (strong H1) still need columnar projections that were not measured here (R1 F21).
**Implication for the spec:** REQ-RUN-240, REQ-RUN-242, REQ-RUN-249 (replay target).
**Outline delta:** EXTENDS OL-030 and OL-046 (projections are cheap to rebuild at the measured scale).

### F11 — OBS-K1-003: a model step writes six durable events of about 3.2 KB and a tool call five of about 1.4 KB; a separate directive kind adds one event per directive and nothing a replay check needs

**Claim:** In R2's normalized row, each model step wrote 4 kernel-side events (2,577 bytes of rows) and 2 budget events (582 bytes), and each tool call 5 events (1,415 bytes), all metadata with content by reference (with R1's full JSON envelope: 6,157, 2,366 and 6,225 bytes); adding `kernel.directive.issued` added 445 events (18 %: 200 `model_step`, 240 `dispatch`, 4 `compact`, 1 `finish`, so one per directive rather than one per step as K1 estimated) and 63 KB of rows (6.5 %), left the 887 commit groups unchanged, and moved commit-group latency by less than the run-to-run spread; a replay check over directives stored in executing events' payloads matched all 41 directives of a 20-step run and detected an injected change at the right ordinal on both stores.
**Status:** VERIFIED (N = 5 for volume and latency; mechanism check once per store)
**Evidence class:** measured-spike; derivation
**Evidence:** Sheet §7 write-volume table (rows `*-R2`, `*-R2-envfull`, `*-R2-directive`) and §11 (`directive_replay {recorded: 41, expected: 41, all_match: true, mutation_detected_at: 5}`); K1 §3.10 (`docs/design/K1_loop_control_envelope.md`): "about 4 durable kernel-side events per model step … About 5 more per tool call"; K1 F12 counter-evidence: a separate kind "costs one durable event per step". Derivation (§8.2): the payload choice is complete if every decided directive has exactly one executing event.
**Retrieved:** measurement in the run 2026-10-22T21:04:29Z–21:33:44Z
**Counter-evidence:** The runs are synthetic and K1-shaped, not recorded from a live kernel (confirmation carried as OBS-R2-005). A separate kind would make directives queryable without knowing which kinds carry them; declaring in each kind's registry entry whether its body carries a directive (a proposed `KindSpec` flag) gives the same query.
**Implication for the spec:** REQ-RUN-212 (final form of K1 REQ-KRN-130); K1's family 17 and three budget kinds accepted (§8.1).
**Outline delta:** EXTENDS OL-030 (loop facts on the one record, with their measured volume).

### F12 — A producer-side deduplication cache must trust only digests confirmed by a committed append: the spike's first check run referenced a blob that was never committed

**Claim:** In the first mechanism-check run, after a fence takeover the new writer appended an event whose content reference pointed at a blob no transaction had committed: the old writer had added the blob's digest to its "already stored" cache while encoding the group that the raised fence then refused, and the new writer started from that cache; recording digests as stored only after the append's commit returned removed the defect (all 94 references read `erased` after erasure, none `missing`, on both stores in the full run).
**Status:** VERIFIED (observed and fixed in the spike)
**Evidence class:** measured-spike
**Evidence:** First check run at 2026-10-22T21:01:36Z: `erasure.after {erased: 93, missing: 1}` (recorded in `docs/planning/work/R2/progress.md`, entry 2026-10-22T21:02:13Z); after the fix (pending versus committed digests, `committed(g)` after the acknowledgement in `lib/encode.mjs`) the re-run and the full run's checks returned `{erased: 94}` on SQLite and Postgres (sheet §11).
**Retrieved:** 2026-10-22T21:01:36Z (defect), 2026-10-22T21:04:30Z and 2026-10-22T21:13:51Z (full-run checks)
**Counter-evidence:** A store that re-sends every blob with `INSERT … ON CONFLICT DO NOTHING` has no such cache and cannot have the defect, at the cost of re-sending request-prefix chunks on every call.
**Implication for the spec:** REQ-RUN-219, and a conformance case in REQ-RUN-207.
**Outline delta:** EXTENDS OL-119 (durable before visible applies to blobs as well as events).

### F13 — Crypto-erasure is compatible with an append-only, hash-chained ledger only if captured content never enters the immutable record, is encrypted from its first write under a per-scope key, and is referenced by a keyed digest

**Claim:** NIST SP 800-88 Rev. 2 defines cryptographic erase as sanitizing the keys that protect encrypted data, requires as a pre-condition that the sensitive data was never stored in plaintext, notes that for virtual or logical storage there may be no purge alternative to it, and warns that it should not be trusted where data or keys were backed up or escrowed without control of the keys; an append-only, hash-chained ledger can therefore support erasure (OL-125) only by keeping captured content out of the chained record (in a content store, encrypted from the first write under a per-scope key) and by referencing it with a digest that is itself keyed, because a plain digest of low-entropy content can be confirmed by guessing after the content is gone.
**Status:** VERIFIED for the NIST statements; PARTIALLY VERIFIED for the design (the mechanism is measured on two stores, F8 and the spike checks; legal sufficiency for any regulation was not read, because EUR-Lex was inaccessible)
**Evidence class:** official-docs; derivation; measured-spike
**Evidence:**
- NIST SP 800-88r2 PDF, https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-88r2.pdf (fetched 2026-10-22T20:45:55Z; CSRC page https://csrc.nist.gov/pubs/sp/800/88/r2/final fetched 2026-10-22T20:45:35Z: "Date Published: September 2025", Rev. 1 withdrawn on September 26, 2025). §3.2: "CE is based on the sanitization of keys used to encrypt data or to prevent access to the keys that encrypt data." §3.2.2: "As a pre-condition for using CE, ISO/IEC 27040 [15] specifies that no sensitive data has previously been stored on the ISM in plaintext form"; "For ISM consisting of virtual/logical storage, there may not be a purge sanitization technique alternative to CE"; "Sanitization using CE should not be trusted on ISM that have been backed up or escrowed unless the organization has a high level of confidence regarding how and where the keys were stored and managed outside of the ISM." §3.2.3: the recommended key sanitization is zeroization, and "all copies of the target cryptographic keys must be able to be sanitized." Glossary: CE is "a purge sanitization technique in which key sanitization is applied to one or more keys providing confidentiality protections for the encrypted target data."
- Derivation. (1) An immutable, chained event row that holds content inline can only be erased by rewriting the row, which breaks the chain and the append-only rule (R1 REQ-RUN-105). (2) If the row holds only a reference and the chain covers the reference, deleting or crypto-erasing the referenced bytes leaves the chain intact. (3) If the reference is `sha256(plaintext)`, an attacker holding the ledger after erasure can confirm a guess of low-entropy content ("yes", a postcode); `hmac-sha256` under the scope's MAC key, destroyed with the data key, removes that. (4) Structural artifacts (plans, definitions, price tables) carry no captured content and must stay comparable across runs, so they keep plain digests.
- Measured (sheet §11, mechanism checks; F8 for cost): on SQLite and Postgres, a 20-step run's 94 content references all read `ok` before and `erased` after destroying one conversation key; the run's chain still verified and its metadata fold still returned status `completed` and 20 steps.
**Retrieved:** 2026-10-22T20:45:35Z–20:45:55Z (NIST); derivation written 2026-10-22T21:14:36Z; measurement in the run started 2026-10-22T21:04:29Z
**Counter-evidence:** NIST adds that ciphertext may become recoverable if the cipher is broken in the future ("CE may not be an acceptable sanitization technique" for data needing decades of confidentiality); deleting ciphertext as well as keys (§7.4) mitigates that where the store can reach the bytes. Keyed digests cost cross-scope deduplication and cross-scope equality checks of captured content; within a run, the dominant duplication (request prefixes) is still deduplicated (F7). Whether crypto-erasure satisfies a particular legal erasure duty was not examined.
**Implication for the spec:** REQ-RUN-220 to REQ-RUN-225; deviation D7; §4 and §7.4.
**Outline delta:** EXTENDS OL-125 with the mechanism that makes erasure compatible with an append-only ledger; CORRECTS R1 §5.3's `payload or ref` (inline under a cap) for captured content.

### F14 — RFC 8785 (JCS) plus SHA-256 is a suitable digest primitive for plans, definitions and chained records, provided values stay inside I-JSON

**Claim:** RFC 8785 canonicalizes JSON by ECMAScript's number and string serialization with object properties sorted by UTF-16 code units, constrained to the I-JSON subset, so a TypeScript implementation is a short function and two runtimes produce identical bytes; it is an Informational, Independent Submission RFC, not an IETF standard, and its I-JSON constraint excludes integers beyond 2^53 − 1 and non-finite numbers.
**Status:** VERIFIED (specification read; the spike's canonicalizer follows it but was not run against the RFC's test vectors)
**Evidence class:** specification
**Evidence:** https://www.rfc-editor.org/rfc/rfc8785.txt (fetched 2026-10-22T20:45:07Z): header "Independent Submission … Category: Informational … June 2020"; abstract: "constraining JSON data to the Internet JSON (I-JSON) subset, and by using deterministic property sorting"; §3.2.3 sorting "based on pure value comparisons" of "UTF-16 code units"; Appendix A, "ECMAScript Sample Canonicalizer". The spike's `canon()` (`spikes/R2-ledger-store-bench/lib/canon.mjs`, how to reproduce) implements this rule set and is used for every chain hash and manifest digest in the 29 conditions.
**Retrieved:** 2026-10-22T20:45:07Z
**Counter-evidence:** JCS is not a standards-track RFC, and K7 F7 counter-evidence (a) shows that canonicalization alone does not make semantically equal plans hash equally (defaults spelled out or omitted); K7 already requires defaults to be applied before hashing. Large integers (token counts across a long experiment, byte totals) must be strings before hashing.
**Implication for the spec:** REQ-RUN-208; answers K7 open question 10(b).
**Outline delta:** EXTENDS OL-030 (one digest primitive shared by ledger, composition and datasets).

### F15 — A run is a line: identity is (runId, seq), runs and conversations take UUIDv7 ids, and turns, steps and effects take run-local ordinals

**Claim:** Because positions are dense and allocated at commit under a fence (R1 REQ-RUN-100, REQ-RUN-101), the pair (runId, seq) is already a unique, ordered event identity, so a random per-event id and a parent pointer add bytes without adding information once branches are forks into new runs; time-ordered UUIDv7 ids give runs and conversations good B-tree locality; and turn, step and effect ordinals assigned from the folded state are deterministic on replay.
**Status:** VERIFIED for the RFC statements; the identity scheme is a design derivation exercised by the spike
**Evidence class:** specification; derivation; measured-spike
**Evidence:**
- https://www.rfc-editor.org/rfc/rfc9562.txt (fetched 2026-10-22T20:45:08Z; "Internet Standards Track document"): §2.1 item 1, versions "that are not time ordered, such as UUIDv4 … have poor database-index locality … The resulting negative performance effects on the common structures used for this (B-tree and its variants) can be dramatic"; §5.7, UUIDv7 puts "a Unix timestamp in milliseconds in the most significant 48 bits"; "Implementations SHOULD utilize UUIDv7 instead of UUIDv1 and UUIDv6 if possible."
- Derivation: a branch inside a run (pi, OpenHands; R1 F10, F17) makes "the run's state" depend on which leaf is active, so a fold, a budget and a terminal outcome would each need a branch selector; a fork into a new run (R1 REQ-RUN-112 first sentence) gives the branch its own fence, budget, terminal outcome and trial (A3 REQ-ARCH-108: a trial owns one run). Within a run, rewinds are append-only context edits (pi's `context_edit`, R1 F17). Provider and participant ids are unique only within their producer and change when a call is re-requested, so they are recorded as `surface` fields and never used as keys.
- Measured: the normalized layout stores no per-event UUID and no parent pointer; its row bytes per event are compared with R1's full envelope in F6.
**Retrieved:** 2026-10-22T20:45:08Z (RFC); derivation written 2026-10-22T21:14:36Z
**Counter-evidence:** A per-event UUID lets a producer name an event before it is committed, which some systems use for client-side deduplication; R2 replaces that with one `commitId` per group (F2). Without in-run branches, a "navigate to an earlier point and continue" UI costs a fork (one header group) rather than a pointer move.
**Implication for the spec:** REQ-RUN-200, REQ-RUN-201; deviations D1, D2.
**Outline delta:** EXTENDS OL-030 (identity scheme); CORRECTS R1 REQ-RUN-112's second sentence (no branches within a run).

### F16 — Tamper evidence: a per-run hash chain is cheap enough for C0 integrity, while evidence against a writer needs signed heads (C1) and only a multi-client server would need Merkle consistency proofs (C2)

**Claim:** A per-run chain `sha256(prev ‖ JCS(record))` detects any edit to a stored envelope or metadata body and survives content erasure, at a measured cost that is a small fraction of an append (F8); a chain alone cannot prove anything against whoever holds the store, which needs a signature over the head (DSSE gives a standard envelope with pre-authentication encoding), and RFC 9162 shows how Merkle trees let clients verify that a log only grew, which Heniochos needs only if many clients must trust one server.
**Status:** VERIFIED for the chain's detection and erasure properties (measured on two stores) and for the specifications' content; the C1 and C2 placements are a derivation
**Evidence class:** measured-spike; specification; derivation
**Evidence:**
- Measured (sheet §11): on SQLite and Postgres the chain over a 20-step run verified, an appended space in one stored body made verification fail at exactly that position (seq 7), and after crypto-erasure the chain prefix still verified.
- https://raw.githubusercontent.com/secure-systems-lab/dsse/master/protocol.md (fetched 2026-10-22T20:45:38Z; default branch, not pinned): "SIGNATURE = Sign(PAE(UTF8(PAYLOAD_TYPE), SERIALIZED_BODY))", with `PAE(type, body) = "DSSEv1" + SP + LEN(type) + SP + type + SP + LEN(body) + SP + body`.
- https://www.rfc-editor.org/rfc/rfc9162.txt (fetched 2026-10-22T20:45:09Z; "Category: Experimental"): "The append-only property of each log is achieved using Merkle Trees, which can be used to efficiently prove that any particular instance of the log is a superset of any particular previous instance."
- R1 F23 (`docs/research/R1_ledger_prior_art.md`): none of the ten public systems read hash-chains its events; tamper evidence "may be better provided by the storage tier (object lock, signed exports) than by the envelope."
**Retrieved:** 2026-10-22T20:45:09Z (RFC 9162), 2026-10-22T20:45:38Z (DSSE); measurement in the run started 2026-10-22T21:04:29Z
**Counter-evidence:** R1's survey found no public system with per-event chaining, so Heniochos would be alone in paying for it; on a single-user machine the owner can recompute the whole chain after an edit, so locally it is integrity, not evidence. DSSE was read at its default branch, not at a tag.
**Implication for the spec:** REQ-RUN-230 to REQ-RUN-232; resolves R1 open question 3.
**Outline delta:** EXTENDS OL-030 (audit use) with an explicit tier per tamper-evidence property.

### F17 — Cross-run consumers must keep per-run cursors, because a store-wide sequence does not give commit order under concurrent writers; Postgres `NOTIFY` delivers only on commit, which fits durable-before-visible

**Claim:** With concurrent transactions, a store-wide auto-increment value is assigned at insert time but becomes visible at commit time, so a consumer that reads "everything above my cursor" can pass a lower value that commits later and never see it; per-run cursors over dense, fenced per-run positions have no such gap, and Postgres's `NOTIFY` is transactional ("not delivered until and unless the transaction is committed") and ordered by commit, which makes it a wake-up signal that cannot leak an uncommitted event.
**Status:** VERIFIED for the Postgres statements; PARTIALLY VERIFIED for the ordering argument (a derivation, consistent with the spike's design but not reproduced as a failing case)
**Evidence class:** official-docs; derivation
**Evidence:**
- https://www.postgresql.org/docs/16/sql-notify.html (fetched 2026-10-22T20:45:11Z): "if a NOTIFY is executed inside a transaction, the notify events are not delivered until and unless the transaction is committed"; "messages from different transactions are delivered in the order in which the transactions committed"; payload "must be shorter than 8000 bytes … it's best to put it in a database table and send the key of the record."
- Derivation: transaction A takes position 101 and transaction B takes 102; B commits first; a consumer reads up to 102 and stores cursor 102; A then commits 101, which the consumer never reads. Per-run positions are allocated under the run row's compare-and-set, so within a run a lower position cannot commit after a higher one; R1 F3 (Temporal's visibility store fed from a transactional outbox) and F18 (Codex's projection keyed by ordinal) are per-execution and per-thread consumers of the same kind.
**Retrieved:** 2026-10-22T20:45:11Z; derivation written 2026-10-22T21:14:36Z
**Counter-evidence:** Postgres can provide a safe global order (transaction-id snapshots, or serializing appends through one lock), at the cost of a serialization point; a single-process SQLite store has a global commit order anyway, because there is one writer at a time (F3).
**Implication for the spec:** REQ-RUN-240, REQ-RUN-241; deviation D3.
**Outline delta:** EXTENDS OL-119 (durable before visible) to projections and live streams.

### F18 — Temporal encrypts payloads before they reach its server, but failure messages and stack traces are not encoded by default, which shows that encryption at rest depends on classifying every field

**Claim:** Temporal's documentation tells users to "encrypt payloads before they reach the Temporal Service" with a Payload Codec, so that "the Temporal Server sees only encrypted" data and plaintext exists only on client and worker hosts, and it lists what can be encrypted, adding that failure messages and call stacks "are not encoded as codec-capable Payloads by default".
**Status:** VERIFIED
**Evidence class:** official-docs
**Evidence:** https://docs.temporal.io/production-deployment/data-encryption (fetched 2026-10-22T20:45:37Z): "use a Payload Codec to encrypt payloads before they reach the Temporal Service. With encryption enabled, data exists unencrypted only on the Client and the Worker process, on hosts that you control"; "The following data is persisted in the Event History and can be encrypted: Inputs and outputs/results … Signal inputs … Memo … Query inputs and results … Application errors and failures. Failure messages and call stacks are not encoded as codec-capable Payloads by default". https://docs.temporal.io/payload-codec (fetched 2026-10-22T20:45:37Z): "You maintain all the encryption keys, and the Temporal Server sees only encrypted" payloads; codecs are also used for "offloading large payloads to an object store."
**Retrieved:** 2026-10-22T20:45:37Z
**Counter-evidence:** Temporal encrypts with keys the user manages, but it does not tie keys to erasure scopes; its design goal is confidentiality from the server, not selective erasure.
**Implication for the spec:** §7.2: error bodies, command lines and outputs are content; the metadata/content split is a closed classification per kind (each `KindSpec` names its content slots), checked by the conformance kit. REQ-RUN-223.
**Outline delta:** CONFIRMS landscape §5.4's "own the ledger" stance on one detail: classification belongs in the ledger's kind registry, not in a codec bolted on later.

### F19 — Trace stores push redaction to the producer: Langfuse's masking runs "before trace data leaves your application"

**Claim:** Langfuse documents masking functions that "redact sensitive information before trace data leaves your application", applied at export time to span attributes, and notes that the hook affects only spans exported by that client, so another exporter of the same spans receives "its own unmodified copy".
**Status:** VERIFIED (vendor documentation)
**Evidence class:** official-docs
**Evidence:** https://langfuse.com/docs/observability/features/masking (fetched 2026-10-22T20:45:37Z): "Masking gives you control over the tracing data sent to Langfuse. Use masking functions to redact sensitive information before trace data leaves your application"; `mask_otel_spans` runs "At export stage"; "If the same OpenTelemetry spans are sent to another exporter, that exporter receives its own unmodified copy."
**Retrieved:** 2026-10-22T20:45:37Z
**Counter-evidence:** Masking at the exporter is per destination, so a second exporter can leak what the first masked; Heniochos's export profiles (§7.1) apply per export too, which is why content is off by default for every profile rather than masked per destination.
**Implication for the spec:** REQ-RUN-226, REQ-RUN-227 (export profiles default to no content; every export carries a loss report).
**Outline delta:** EXTENDS OL-125 (export-side redaction).

### F20 — OBS-L1-003 readout: at v26.12.1 and v24.22.1 `node:sqlite` is still "Stability: 1.2 - Release candidate" and Node SEA "1.1 - Active development", and the only release since v26.12.0 changed neither

**Claim:** The `sqlite.md` docs at tags v26.12.1 and v24.22.1 still mark `node:sqlite` "Stability: 1.2 - Release candidate" (release candidate since v25.7.0), the v26.12.1 single-executable docs still mark SEA "Stability: 1.1 - Active development", v26.12.1 (2026-10-21) is a security release whose notes list no `sqlite` or SEA change, and the same `node:sqlite` code ran unchanged on v22.22.0, v24.22.0 and v26.12.0 in this spike, with v22.22.0 printing an ExperimentalWarning.
**Status:** VERIFIED (docs at tags and local runs); the obligation's readout point (the next LTS promotion) has not been reached
**Evidence class:** official-docs; measured-spike
**Evidence:** https://raw.githubusercontent.com/nodejs/node/v26.12.1/doc/api/sqlite.md (fetched 2026-10-22T20:45:12Z), L18 "Stability: 1.2 - Release candidate.", YAML history "v25.7.0 … SQLite is now a release candidate"; the same line at https://raw.githubusercontent.com/nodejs/node/v24.22.1/doc/api/sqlite.md (fetched 2026-10-22T20:45:12Z); https://raw.githubusercontent.com/nodejs/node/v26.12.1/doc/api/single-executable-applications.md (fetched 2026-10-22T20:45:12Z), L21 "Stability: 1.1 - Active development"; https://raw.githubusercontent.com/nodejs/node/v26.12.1/doc/changelogs/CHANGELOG_V26.md (fetched 2026-10-22T20:45:13Z), section "2026-10-21, Version 26.12.1 (Current)": "This is a security release", notable changes in tls, dns, brotli, http, crypto, zlib, src and permission, none in sqlite or SEA. https://nodejs.org/dist/index.json (fetched 2026-10-22T20:42:19Z): v26.12.1 and v24.22.1 are the only releases after v26.12.0 and v24.22.0 on those lines. Local: a `node -e` probe run right after the installs completed (2026-10-22T20:42:44Z) printed `v26.12.0 3.54.0`, `v24.22.0 3.53.4`, and `v22.22.0 3.50.4` plus "ExperimentalWarning: SQLite is an experimental feature"; sheet §6 runs the same workload on all three lines (conditions `sqlite-R2`, `sqlite-R2-node24`, `sqlite-R2-node22`).
**Retrieved:** 2026-10-22T20:42:19Z–20:45:13Z (docs); runs in the run started 2026-10-22T21:04:29Z
**Counter-evidence:** Release-candidate status still allows an API change before Stability 2 (L1 F3); the spike used only `DatabaseSync`, `exec`, `prepare`, `run`, `get` and `all`, so other APIs (sessions, backup, custom functions) are not covered.
**Implication for the spec:** The ledger's SQLite adapter depends only on that small API surface and is covered by the per-store conformance suite on each supported Node line (REQ-RUN-207). OBS-L1-003 stays open, carried to X3 for the 2026-10-28 promotion of v26 to LTS (§9).
**Outline delta:** CONFIRMS L1 F3 at the newer tags.

### F21 — On macOS, SQLite's `synchronous=FULL` is not durable across power loss unless `PRAGMA fullfsync=ON`, because plain `fsync` does not make the drive flush its cache; L1's macOS commit rate is consistent with that

**Claim:** Apple's `fsync(2)` page says fsync moves data to the drive but "the drive itself may not physically write the data … if the drive loses power or the OS crashes, the application may find that only some or none of their data was written", and tells databases to use the `F_FULLFSYNC` fcntl; SQLite uses `F_FULLFSYNC` only when `PRAGMA fullfsync` is on, which is off by default ("Only Mac OS X supports F_FULLFSYNC"); L1's macOS `synchronous=FULL` figure of 23,858–24,303 single-row commits/s (about 41–42 µs per commit) is far below this VM's measured `fdatasync` cost of about 318 µs and is consistent with commits that never wait for a drive flush.
**Status:** VERIFIED for the two documents; PARTIALLY VERIFIED for the inference about L1's figure (a derivation; macOS was not measured here)
**Evidence class:** official-docs; derivation
**Evidence:** https://developer.apple.com/library/archive/documentation/System/Conceptual/ManPages_iPhoneOS/man2/fsync.2.html (fetched 2026-10-22T21:18:05Z; archived man page, undated): "while fsync() will flush all data from the host to the drive … the drive itself may not physically write the data … This is not a theoretical edge case … Applications, such as databases, that require a strict ordering of writes should use F_FULLFSYNC". https://www.sqlite.org/pragma.html (fetched 2026-10-22T20:45:09Z), `PRAGMA fullfsync`: "The default value of the fullfsync flag is off. Only Mac OS X supports F_FULLFSYNC"; `checkpoint_fullfsync`: "If the fullfsync flag is set, then the F_FULLFSYNC syncing method is used for all sync operations". L1 F3 (`docs/research/L1_ts_runtime_toolchain.md`): 23,858–24,303 commits/s under FULL on macOS arm64. This VM: `pg_test_fsync` fdatasync 3,143.805 ops/s, 318 µs/op for one 8 kB write (sheet §2).
**Retrieved:** 2026-10-22T21:18:05Z (Apple), 2026-10-22T20:45:09Z (SQLite); calibration 2026-10-22T20:48:10Z (pg_test_fsync output file time)
**Counter-evidence:** Apple's page is an archived iPhoneOS man page; the current macOS man page was not read. Fast NVMe drives with power-loss protection can make a true flush cheap, so the 42 µs figure alone does not prove that no flush happened.
**Implication for the spec:** The local store sets `PRAGMA fullfsync=ON` on macOS whenever it claims `durability: 'host'`, and records the pragma (L1 REQ-PLAT-102). Its cost on macOS is unmeasured and becomes an observation obligation for L7's macOS leg. REQ-RUN-205.
**Outline delta:** EXTENDS OL-119 (durable before visible) with the platform-specific setting it needs; CORRECTS the reading of L1 F3's FULL figure as a durable-commit rate on macOS.

### F22 — Verdict on thesis H1: supported in its projection form

**Claim:** One logical, append-only, fenced and hash-chained run ledger with one write path served, in the spike, the durability uses (fence, dense positions, atomic groups, durable before visible), the audit uses (decisions and effects as events, chain verification, erasure and redaction records in a system stream), the replay uses (fold in 15–20 ms per run, a directive replay check) and the eval and query uses (projections rebuilt from the same events in 150–173 ms per 24,000 events), at a write cost of 3.4–7.0 ms per model step, which is 0.05–1.6 % of model latency; tracing is served as an exported projection (T1), and the strong reading of H1 (one physical store answering trace analytics) stays contradicted by R1 F21.
**Status:** PARTIALLY VERIFIED (write, read, rebuild and governance mechanisms measured on two stores; span export, cross-run analytics at volume and a live kernel run not measured)
**Evidence class:** derivation; measured-spike
**Evidence:** F2, F4, F8, F10, F11, F13, F16 above; R1 F21 and F24 (`docs/research/R1_ledger_prior_art.md`); K1 and K4 on what the loop and the model plane consume (`docs/design/K1_loop_control_envelope.md` §7.1, `docs/design/K4_model_plane.md` §8).
**Retrieved:** derivation written 2026-10-22T21:35:32Z over the measurement in the run 2026-10-22T21:04:29Z–21:33:44Z
**Counter-evidence:** The workload is synthetic and from one VM; ten-run stores are small; the projection that would test the strong reading (P-span to an OTel backend, wide P-eval rows across many runs) is T1's and E5's to measure (OBS-R1-002); no incumbent was shown to fail at what Heniochos proposes, so the claim is that the design works, not that it is unique.
**Implication for the spec:** X3 marks T1 **supported** in the projection form; REQ-RUN-242, REQ-RUN-245, REQ-RUN-249.
**Outline delta:** CONFIRMS OL-030 and OL-046 in the projection reading (R1 F24); the remaining risk named by landscape §5.5 (write-path latency) is answered for single runs.

### F23 — T9 for the ledger layer: supported; no native helper is needed beyond what Node ships

**Claim:** The ledger's systems-level work ran in TypeScript-level code on Node with no third-party native code: `node:sqlite` ships inside Node, the `pg` client and its 13 dependencies contain no native addon, and `node:crypto` provided SHA-256, HMAC and AES-256-GCM, with the encode stage (serialization, canonicalization, hashing, encryption) at a median 0.14–0.23 ms per commit group on both stores and unchanged behaviour on Node 22, 24 and 26.
**Status:** VERIFIED (measured; native-code check over `node_modules`)
**Evidence class:** measured-spike; local-measurement
**Evidence:** Sheet §7 write-path table, encode column; `find node_modules \( -name '*.node' -o -name 'binding.gyp' \)` in the spike tree returned 0 files (2026-10-22T21:25:34Z); F20 for the runtime lines. L1 F23 and S1 F26 (cited through L1, `docs/research/L1_ts_runtime_toolchain.md`) mark T9 weakened for sandbox enforcement and PTY allocation.
**Retrieved:** 2026-10-22T21:25:34Z (local check); measurement in the run 2026-10-22T21:04:29Z–21:33:44Z
**Counter-evidence:** `node:sqlite` is itself native code inside Node (SQLite in C), and it is a release candidate (F20). Throughput at server scale may eventually favour a native client (`pg-native`) or a different engine, which was not measured.
**Implication for the spec:** The ledger and its stores are TypeScript on Node with no native helper (REQ-PLAT-102 stands); T9 stays weakened overall for the reasons S1 and L1 gave.
**Outline delta:** CONFIRMS OL-121 for the ledger layer.


## 3. Part 1 — the ledger core (`ledger`): envelope, identity, ordering, fencing

### 3.1 Responsibility and boundary

- **Owns.** The event envelope and the kind registry; per-run streams with a dense position; the fenced, atomic append of a commit group; the run header; the store-wide system stream for maintenance facts; the read API (fold, tail, point read, subscribe, verify); the canonical-JSON and digest primitive the other parts hash with (K7 open question 10b); the per-run hash chain; and the store adapters (memory, SQLite, Postgres).
- **Does not own.** The effect lifecycle and its replay safety (R3), recovery, fork and snapshot policy (R4), timers and wake-ups (R5), durable-engine adapters (R6), the OTel mapping (T1), budgets and the guard (T3, K1), the payload schemas of other parts' kinds (each part owns its namespace, A3 REQ-ARCH-121), key custody beyond the keystore seam (S4, L6), and legal retention policy (operator, L6).
- **Boundary rule.** The ledger is the only write path for durable run facts (R1 REQ-RUN-109; A3 REQ-ARCH-120). At append it validates the envelope, not the payload's meaning: the kind is registered (or `_`-prefixed), its schema version is supported, the body is within its cap, the body carries no captured content inline, every artifact reference resolves to a blob committed in the same or an earlier transaction, intent uniqueness holds, the header order holds, and the run is open. Payload schemas are each owner's, checked by the K7 conformance kit and optionally at runtime in development builds.

### 3.2 Alternatives considered

| Option | Verdict | Evidence |
|---|---|---|
| One row per event in a typed table, dense per-run position, fenced compare-and-set append of a commit group | **Chosen** | R1 F20 (the engines' converged shape); F2, F4 (measured) |
| Snapshot per step as the record (LangGraph checkpoints, Mastra evented engine) | Rejected | R1 F8, F9 (quadratic growth); P1r1 §1 (no event log, same run id reused, races narrowed not closed) |
| One JSONL file per run (pi, Codex) | Rejected as a store; kept as an export and interchange format | R1 F17, F18 (lock, not fence); F5 (slower than SQLite at the same durability, no atomic fence) |
| Random per-event id plus parent pointer, branches inside a run (OpenHands, pi) | Rejected | F15: (run, seq) is already a unique, ordered identity; a branch is a fork into a new run with its own budget, fence and outcome |
| A store-wide sequence (one log for all runs) | Rejected | F17: commit order and sequence order diverge under concurrent writers; consumers keep per-run cursors instead |
| One physical store answering trace and eval analytics (strong H1 reading) | Rejected | R1 F21; projections (§6) |
| Adopt an engine's journal (Temporal, Restate, DBOS) as the ledger | Rejected for the core; engines are adapters | Q-8; OL-110; R1 F20 implication |
| R1 §5.3 envelope stored as a JSON document on every event | Rejected for the physical row; kept as the logical view | F6 (measured bytes and latency) |
| Captured content inline under a size cap (R1 §5.3 `payload or ref`) | Rejected | F13 (erasure needs content outside the immutable record); F8 (cost of separation measured) |

### 3.3 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// Types in `contracts` (A3 REQ-ARCH-113); implementation in `ledger`; stores are separate packages (A3 REQ-ARCH-114).
type RunId = string                    // UUIDv7, canonical lowercase text (RFC 9562 §5.7); created by the run's creator
type ConversationId = string           // UUIDv7
type Seq = number                      // 1-based, dense and gap-free per run, allocated at commit; < 2^53 (A3 and K1 use bigint: deviation D12)
type Fence = number                    // writer epoch, starts at 1; raised only by takeover
type CommitId = string                 // UUIDv7, one per append call (idempotent retry)
type Digest = `sha256:${string}`       // sha256 over RFC 8785 canonical JSON or over raw bytes; lowercase hex
type ContentDigest = `hmac-sha256:${string}`   // keyed by the erasure scope's MAC key (§4)
interface EventRef { runId: RunId; seq: Seq }  // text form `${runId}#${seq}`
type Mediation = 'mediated' | 'reported' | 'reconstructed'           // A3 REQ-ARCH-106

interface EventDraft<K extends EventKind = EventKind> {               // what a producer submits
  kind: K; schemaVersion: number
  scope?: { turn?: number; step?: number; effect?: number; childRunId?: RunId }   // run-local ordinals (§3.5)
  correlationId?: string; idempotencyKey?: string; disposition?: EffectDisposition
  mediation: Mediation
  causes?: EventRef[]                                                 // cross-run causal links
  labels?: { sensitivity?: Sensitivity; trust?: Trust }              // defaults from the kind registry
  attrs?: { resource?: ResourceAttr; provenance?: ProvenanceAttr; profile?: ProfileRef }  // absent = 'unknown' (A3 REQ-ARCH-107)
  body: JsonObject                                                    // metadata only; each `{ slot }` placeholder names a content slot
  content?: Record<string, ContentInput>                              // captured content, replaced in body by an ArtifactRef at append
}
interface ContentInput { bytes: Uint8Array | RequestSegments; mediaType: string; class?: 'content' | 'structural' }  // default 'content'

interface LedgerEvent<K extends EventKind = EventKind> extends Omit<EventDraft<K>, 'content'> {
  runId: RunId; seq: Seq; at: Instant; fence: Fence; commit: CommitId
  conversationId: ConversationId; producer: ProducerRef               // stored once per run or producer, joined on read
  durability: 'durable'; retention: RetentionClass                    // from the kind registry, never stored per event
  hash: Digest                                                        // chain link (§7.6)
}
interface ProducerRef { part: PartId | `_${string}`; instance?: InstanceId; version?: string; participant?: ParticipantRef }   // K7 instance id when composed

interface Ledger {
  createRun(h: RunHeader): Promise<RunWriter>           // appends the header commit group atomically (§3.5)
  takeover(runId: RunId, expected: Fence): Promise<RunWriter>   // fence := expected + 1; R3/R4/R5 decide when
  reader(): LedgerReader
  system(): SystemWriter                                // maintenance facts: retention, redaction, erasure, rebuilds (§7)
  registry(): KindRegistry
}
interface RunWriter {                                   // one per run per process; holds the fence
  readonly runId: RunId; readonly fence: Fence; readonly head: Seq
  append(group: EventDraft[], o?: { commitId?: CommitId }): Promise<AppendReceipt>   // atomic; resolves only after the commit is durable
}
type AppendReceipt = { first: Seq; last: Seq; commitId: CommitId; head: Digest }
type AppendError =
  | { code: 'superseded'; fence: Fence; current: Fence }               // K1 driver stop 'superseded'
  | { code: 'conflict'; expected: Seq; actual: Seq }                   // a second writer under the same fence: a bug
  | { code: 'closed'; terminal: Seq }                                  // the run already has its terminal event
  | { code: 'refused'; reason: 'unknown_kind' | 'version_unsupported' | 'body_too_large' | 'content_inline'
             | 'header_order' | 'intent_duplicate' | 'ref_unresolved' | 'ephemeral_kind'; index: number }
  | { code: 'unavailable'; cause: string }                             // K1 driver stop 'ledger_unavailable'

interface RunHeader {
  runId?: RunId; conversationId: ConversationId; principal: PrincipalRef | 'unknown'
  parent?: { runId: RunId }; forkOf?: EventRef; continues?: { runId: RunId }       // child, fork (exclusive position), rollover
  participantClass: 'native' | 'hosted'                                // declared, never inferred (A3 REQ-ARCH-105)
  specVersion: 'heniochos/ledger@1'
  effectiveEnvelope: EnvelopeVector | 'absent'                         // K1 §5.12; 'absent' when no `budget` part is adopted
  correlate?: { experiment?: string; cell?: string; trial?: string; case?: string }
  task?: ContentInput
  plan?: PlanBinding                                                   // → compose.plan.bound at seq 2 (K7 §3.5)
  strategy?: StrategyBinding                                           // → kernel.strategy.bound (K1 §4.6)
  start: 'started' | { refused: TerminalOutcome }                      // → ledger.run.started, or the terminal refusal
}
interface PlanBinding { planDigest: Digest; definitionDigest: Digest | 'sdk-built'; identified: boolean; plan: ArtifactRef;
  bindings: { priceTable?: Digest; capabilities?: Digest; profile?: Digest; authorityPolicy?: Digest; sandboxConfig?: Digest; workspaceManifest?: Digest } }

interface LedgerReader {
  run(runId: RunId): Promise<RunInfo>                                  // header, head, head hash, status, fence
  events(runId: RunId, o?: { after?: Seq; until?: Seq; kinds?: EventKind[] }): AsyncIterable<LedgerEvent>
  get(ref: EventRef): Promise<LedgerEvent | undefined>
  subscribe(runId: RunId, o: { after: Seq; deltas?: boolean }): AsyncIterable<LedgerEvent | Delta>   // P-live (§6)
  content(ref: ArtifactRef): Promise<ContentResult>                    // §4
  verify(runId: RunId, o?: { from?: { seq: Seq; hash: Digest } }): Promise<{ ok: true; head: Digest } | { ok: false; firstBad: Seq }>
  runs(q: RunQuery): AsyncIterable<RunSummary>                         // P-search
}
interface Delta { runId: RunId; after: Seq; kind: EphemeralKind; body: JsonObject }   // never stored; ordered after a committed seq
interface KindSpec { kind: EventKind; owner: PartId | `_${string}`; versions: number[]; durability: 'durable' | 'ephemeral';
  retention: RetentionClass; contentSlots: string[]; maxBodyBytes: number; intent?: boolean; tier: 'C0' | 'C1' | 'C2' }
type RetentionClass = 'replay' | 'audit' | 'eval' | 'debug'          // R1 REQ-RUN-106
```

**Seams (OL-054).** `RunWriter` refines A3's `EventSink` seam (A3 §5.2), which K1 (§3.7) and K7 (§3.3) inject, and `LedgerReader` is the reader K1 (§3.7) and K7's S-HR1 (§6.6) name. `append` keeps A3's array signature and makes the array one atomic commit group. A3's example kinds for hand-rolled loops (`app.model.called`) predate the `_` rule of A3 REQ-ARCH-121 and become `_<owner>.*` kinds (§3.4). Both live in `contracts`, so the kernel, a hosting adapter and a hand-rolled loop write and read the run through the same Run-plane seam, and none of them reaches a store directly.

### 3.4 Standalone-adoption story (a hand-rolled loop that adopts only the ledger)

```ts
const ledger = await openLedger({ store: sqliteStore({ path: '~/.heniochos/ledger.db' }) })   // or memoryStore()
const w = await ledger.createRun({ conversationId: uuidv7(), principal: 'unknown', participantClass: 'native',
  specVersion: 'heniochos/ledger@1', effectiveEnvelope: 'absent', task: { bytes: utf8(prompt), mediaType: 'text/plain' }, start: 'started' })
await w.append([{ kind: 'ledger.turn.opened', schemaVersion: 1, scope: { turn: 1 }, mediation: 'mediated', body: { trigger: 'input' } }])
for (let step = 1; !done; step++) {
  await w.append([{ kind: 'model.call.requested', schemaVersion: 1, scope: { turn: 1, step }, mediation: 'mediated',
    body: { callId, purpose: 'main', model, request: { slot: 'request' } }, content: { request: { bytes: body, mediaType: 'application/json' } } }])
  const res = await myModelClient(body)                     // the loop's own client; nothing Heniochos in the call path
  await w.append([
    { kind: 'model.call.completed', schemaVersion: 1, scope: { turn: 1, step }, mediation: 'mediated', body: { callId, stop: res.stop, response: { slot: 'r' } },
      content: { r: { bytes: res.bytes, mediaType: 'application/json' } } },
    { kind: '_acme.plan.noted', schemaVersion: 1, mediation: 'mediated', body: { items: 3 } } ])   // app-specific, opaque to Heniochos
}
await w.append([{ kind: 'ledger.turn.closed', /* … */ }, { kind: 'ledger.run.completed', /* … TerminalOutcome */ }])
```

- **What the loop gets** with no kernel, composer or budget part loaded: a dense, durable, crash-safe record; a fence against a second process; an erasable content store; `verify`; a resume cursor (`events(runId, { after })`); the P-search and P-transcript projections; and readability by `evals` through `LedgerReader`, which is K7's flagship scenario S-HR1.
- **Namespace for hand-rolled loops (K7 open question 10c).** Use a standard kind whenever the loop's fact matches its schema (the conformance kit checks the body), with `producer.part` set to the loop's own `_`-prefixed owner. Everything else uses `_<owner>.<noun>.<verb>`, where `<owner>` is the npm scope without `@` or a reverse-DNS name (`_acme.plan.noted`). Those kinds are stored, chained, exported and retained like any other, and registered locally with a declared retention class; Heniochos projections pass them through without interpreting them. S-HR1's `_app.*` placeholder becomes `_<owner>.*`.

### 3.5 Data model and ledger events

**Logical envelope, and where each field is physically stored.** Fields marked *derived* are not stored per event; the reader supplies them.

| Field | Stored | Rule | R1 §5.3 basis / deviation |
|---|---|---|---|
| `runId` | run row (events carry a compact run key) | UUIDv7 | kept |
| `seq` | event row | dense, gap-free, allocated by the compare-and-set append; the run's logical clock | kept |
| identity | *derived* `(runId, seq)` | text `${runId}#${seq}`; no random per-event id | **deviation D1**: `id` dropped (F15) |
| `commit` | first event of each commit group | UUIDv7; makes a retried append idempotent | **new** (F2) |
| `fence` | event row | writer epoch, checked atomically with position allocation | kept |
| `kind`, `schemaVersion` | event row (kind as a registry id) | `<part>.<noun>.<verb>`; `_` prefix for extensions | kept |
| `at` | event row | wall clock at encode, microseconds; never used for ordering | kept |
| `parentId` | *derived* (seq − 1) | runs are lines; branching is a fork into a new run | **deviation D2** (F15) |
| `hlc` | not stored | cross-run causality is explicit (`causes`) | **deviation D3**: dropped |
| `causes[]` | sparse column | cross-run `EventRef`s | kept |
| `scope` | event row: `turn`, `step`, `effect`, `childRunId`; conversation id on the run row | run-local ordinals (below) | kept, conversation id moved to run row (**D4**) |
| `correlationId`, `idempotencyKey`, `disposition` | event row (sparse) | idempotency key derived from (runId, effect) unless supplied | kept |
| `mediation` | event row | `mediated` / `reported` / `reconstructed` | kept |
| `producer` | producer table id | part, K7 instance id, version, participant | kept, normalized (**D4**); answers K7 open question 10d: yes, it carries the instance id |
| `durability`, `retention` | *derived* from the kind registry | per kind, never per event | **D5** (R1 already declared them per kind) |
| `labels` | event row (small bitset: sensitivity, trust at capture) | redaction state is *derived* at read time from the content store | **D6**: `redaction` moved out of the immutable row |
| `resource`, `provenance`, `profile` | sparse JSON column | `unknown` when absent | kept |
| `correlate` | run row (and run header event) | principal, experiment, cell, trial, case; projections denormalize them | **D4** |
| `telemetry` | sparse, droppable | non-normative | kept |
| `payload or ref` | `body` (metadata JSON, capped) plus artifact references inside it | captured content is never inline, whatever its size | **D7** (F13) |
| `hash` | event row | `H(prev ‖ JCS(record))` | **new** (F16) |

**Run-local ordinals (F15).** `turn` is the 1-based ordinal of `ledger.turn.opened` within the run; `step` is the run-wide ordinal of `ledger.step.opened`; `effect` is the run-wide ordinal of `effects.effect.intended`. Producers assign them from the folded state, so they are deterministic on replay and need no coordination. Their text forms are `${runId}/t${n}`, `${runId}/s${n}` and `${runId}/e${n}`. The default idempotency key is `sha256(JCS({ runId, effect }))`, the same across attempts and replays (P7 REQ-POS-802). Provider and participant identifiers (tool-call ids, Codex thread ids, ACP session ids, OpenRouter generation ids) are recorded as `surface` fields in bodies and are never join keys: they are unique only within their producer, and a replayed or re-requested call gets new ones.

**The run header (resolves FND-K7-017; F1).** A run's first commit group is its header, appended atomically, in this order:
1. seq 1 `ledger.run.created` (owner `ledger`): run, conversation, principal, parent, fork and rollover links, participant class, `specVersion`, `effectiveEnvelope` (K1) and the correlate keys.
2. seq 2 `compose.plan.bound` (owner `compose`), present whenever a plan exists: `planDigest`, `definitionDigest | 'sdk-built'`, `identified`, the plan artifact reference, and the binding digests (price table, capability snapshot, profile, authority policy, sandbox configuration, workspace manifest).
3. `kernel.strategy.bound` (owner `kernel`), native kernel runs only.
4. `ledger.run.started`, or, if admission refused, the terminal `ledger.run.refused` with its `TerminalOutcome`.

Nothing in the run can precede the header, so every reader sees the plan digest before any model call (K7 REQ-KRN-207), and a crash cannot leave a run with a plan but no envelope or the reverse. A hand-rolled loop's header is `[created, started]`. K1's `definitionHash` moves from `ledger.run.created` to `compose.plan.bound` as `definitionDigest` (deviation **D8**), because definitions are compose facts and a run without a definition still has an identity.

**Commit groups.** `append` takes the events a producer emits between two external actions and commits them together (F5). The rule that keeps "durable before visible" (OL-119) is about boundaries: every event that must precede an external action (model dispatch, tool dispatch, an exec, a notification, a reply to a participant) must be in a committed group before that action starts. The kernel's groups per model step are `[step.opened{directive}, budget.reservation.made, model.call.requested]` before the call and `[model.call.completed, budget.usage.consumed, step.closed]` after it. Per tool call they are `[effects.effect.intended{directive}, authority.decision.recorded, effects.effect.dispatched]` before dispatch and `[sandbox.exec.completed, effects.effect.settled]` after it. R3 may split `dispatched` into its own group if its replay semantics need it.

**Physical schema (both SQL tiers).** `runs` (run key, run id, conversation id, fence, head, head hash, status, run constants), `events` (run key, seq, kind id, schema version, at, fence, turn, step, effect, correlation id, idempotency flag, disposition, mediation, producer id, labels, commit id, body, hash; unique `(run key, seq)`; partial unique `(run key, correlation id)` for intent kinds, R1 REQ-RUN-103), `blobs` (digest, scope, size, encrypted flag, bytes), `producers`, `kinds`, the projection tables (§6) and the system stream (a reserved run). Keys live in a separate keystore (§4.4), never in the ledger file.

**Ordering rules.**
- The only order the ledger guarantees is per run, by `seq`. Cross-run consumers keep per-run cursors (F17); `causes` carry cross-run causality; `at` is for display.
- The terminal lifecycle event is the last event of a run; later appends are refused with `closed`. Maintenance facts about a closed run (redaction, erasure, retention, projection rebuilds) go to the system stream, referencing the run (§7).
- An event becomes visible to `RunHandle.events`, subscribers, projections and other processes only after its commit returns. Ephemeral deltas (R1 family 16) are published on P-live tagged with the last committed `seq` they follow and are never appended.

### 3.6 State transitions

```mermaid
stateDiagram-v2
  [*] --> open: header group committed (created, plan.bound?, strategy.bound?, started)
  [*] --> closed: header group ends in ledger.run.refused
  open --> open: append(group) by the fence holder (CAS on fence and expected head)
  open --> open: takeover (fence + 1); the old writer gets 'superseded'
  open --> closed: terminal lifecycle event committed
  closed --> closed: system-stream facts (redaction, erasure, projection rebuilt)
  closed --> expired: retention deletes the run (recorded in the system stream with its final head hash)
  expired --> [*]
```

```mermaid
sequenceDiagram
  participant P as producer (kernel or loop)
  participant L as ledger writer
  participant S as store
  P->>L: append([e1, e2, e3])
  L->>L: assign seq head+1..head+3, resolve content to refs (encrypt, keyed digest), chain hashes
  L->>S: BEGIN; UPDATE runs SET head=?, hash=? WHERE run=? AND fence=? AND head=?
  alt 0 rows (fence raised or head moved)
    S-->>L: ROLLBACK
    L-->>P: superseded | conflict (nothing written; dedup cache unchanged)
  else 1 row
    L->>S: INSERT blobs (ignore existing); INSERT events; COMMIT (fsync)
    S-->>L: committed
    L->>L: mark digests committed; publish to subscribers
    L-->>P: receipt {first, last, commitId, head}
  end
```

### 3.7 Producers and consumers

| Direction | Part (A3 id) · owner | What crosses |
|---|---|---|
| Appends to the ledger | `kernel` · K1 | loop, scope, model-call, budget and control kinds (K1 §7.1); directives in executing events' payloads (§8.2) |
| | `compose` · K7 | `compose.plan.bound` in the header; compile and swap facts in the system stream or header (§8.3) |
| | `model` · K4 (via the loop) | `model.call.*` with usage, cost, request digest and content references (K4 §8) |
| | `budget` · T3/K1, `authority` · S3/S7, `effects` · R3, `sandbox` · S1/S2, `context` · K2 | their families (R1 §5.2) |
| | `hosting` · H1 | hosted facts with `mediation: 'reported'` |
| | `evals`, `experiments` · E1/E2 | score and trial kinds only (A3 REQ-ARCH-116) |
| | hand-rolled loops | standard kinds and `_<owner>.*` kinds (§3.4) |
| Reads from the ledger | `kernel`, `effects`, R4 recovery | fold for resume; intents without outcomes |
| | `trace` · T1 | P-span (§6) |
| | `evals`, `experiments`, `datasets` · E1/E2/E5 | P-eval, transcripts, content by reference |
| | `web` · U3, `server` · U4, `reference-agent` · U2 | P-search, P-live, transcripts |
| | E4 bundles | exports with head hashes and loss reports (§7) |

### 3.8 Failure and recovery

| Failure | Behaviour |
|---|---|
| Store unreachable, disk full, I/O error | `unavailable`; nothing visible; K1 driver stop `ledger_unavailable` and the run is `suspended` (K1 §6.2) |
| Commit acknowledgement lost (server tier) | the writer retries with the same `commitId`; if the run's last commit already has that id the store acknowledges without writing |
| Superseded writer (a takeover raised the fence) | `superseded`; nothing written; the writer stops; its producer-side dedup cache is discarded (F12) |
| Two writers under one fence | `conflict`; treated as a defect (single-writer contract), the run is suspended |
| Crash inside a transaction | the engine rolls back; no partial group and no hole in `seq` (F2 mechanism check) |
| Crash after commit, before the producer saw the receipt | on restart the producer folds the ledger; the group is there; effect intents without outcomes go to R3's policy (R1 REQ-RUN-102) |
| Blob committed in another tier than events (object-store tier) | blobs first, events after; unreferenced blobs are collected after a grace period (§4) |
| Chain verification fails | the run is marked `corrupt` in P-search; no repair in place; restore from an export or backup whose head hash matches (§7.6) |
| Reader meets a newer `specVersion` or `schemaVersion` | typed refusal for that run (R1 REQ-RUN-104); older versions decode permanently |
| Keystore lost | content becomes unreadable, which is erasure by accident; the ledger warns at open when a scope's key is missing and records nothing silently |

### 3.9 Authority and security obligations

- The ledger confers no authority and makes no decision. It stores `authority.decision.recorded` facts produced by the one decision point (A3 REQ-ARCH-103).
- Participants never write to the store directly. Hosted adapters write `reported` facts through the same API, and a sandboxed participant has no path to the ledger file or database (the store lives outside every workspace and sandbox profile; S1).
- Credentials never enter events or content: S4 hands credentials to adapters as handles at dispatch (K4 §3.15). A capture-time redactor for secret patterns is defence in depth (§7.1).
- Captured content is encrypted under its erasure scope's key before it reaches the store (§4). Envelope metadata is not application-encrypted, so the rule that metadata never carries captured content (command lines, paths, arguments, outputs and messages are content) is what keeps it non-sensitive; storage-level encryption (FileVault, LUKS, cloud volumes) protects it at rest and is documented, not owned.

### 3.10 Resource expectations

Measured on this VM (F4, F6, F10); per-tier figures are in §5. A 200-step coding run with 240 tool calls is 2,412 durable events in 887 commit groups, about 384 bytes per event on disk in the normalized layout (0.92 MB per run) and 4.76 MB of encrypted content. The write path adds a median 0.63 ms per commit group on SQLite (1.44 ms on a local Postgres), about 3.4 ms per model step (7.0 ms), which is 0.05–0.75 % (0.1–1.6 %) of K4's measured 0.45–7.0 s to first text per model call.

### 3.11 Acceptance criteria

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-R2-1 | Dense positions: after an injected failure inside the append transaction, the run's positions are 1…n with no gap, on every store adapter | fixture-verified | C0 |
| AC-R2-2 | Fence: after a takeover, the old writer's append is refused as `superseded` and writes nothing, on every store adapter | fixture-verified | C0 |
| AC-R2-3 | Intent uniqueness: a second intent with the same (run, correlation id) is refused and writes nothing | fixture-verified | C0 |
| AC-R2-4 | Header: a run whose first group is not `created` (then `plan.bound` when a plan exists) is refused `header_order`; a run with a plan exposes its plan digest before its first model call | fixture-verified | C0 |
| AC-R2-5 | Durable before visible: a subscriber never receives an event whose commit has not returned, including under an injected failure before commit | fixture-verified | C0 |
| AC-R2-6 | Idempotent retry: re-sending a committed group with its `commitId` acknowledges without writing | fixture-verified | C1 (server tier) |
| AC-R2-7 | The live C0 leg (real model, real sandbox, one eval) writes to the SQLite tier with `synchronous=FULL` and verifies its chain at run end | live-executed | C0 |
| AC-R2-8 | The ledger's docs page and the hand-rolled adoption example (§3.4) are published with the part | public | C0 |

### 3.12 Tier hypothesis, build round and theses

- **Tier.** C0: envelope, registry, header rule, commit groups, fence, dense positions, chain, memory and SQLite stores, reader with fold, tail, point read and in-process subscribe, the system stream. C1: Postgres store, idempotent `commitId` retry across a network, cross-process subscribe, signed heads (§7.6). C2: the analytical and archive tier (§5).
- **Build round.** Round 1 (the live C0 core, Q-19): the SQLite store and the reader are on the critical path of AC-K1-4 and S-HR1.
- **Theses.** T1/H1 supported in projection form (§10); T9 supported for the ledger layer (§10).

## 4. Part 2 — the content store: content addressing, chunked request bodies, encryption and erasure scopes

### 4.1 Responsibility and boundary

The content store holds every byte string a run captures or references: task inputs, rendered request bodies, responses, reasoning text and continuation data, tool arguments and outputs, command lines, file contents, error bodies, compaction summaries, plans, definitions, price and capability tables, snapshots. Events reference it; nothing in an event row is captured content (deviation D7). It owns content addressing, deduplication, encryption under erasure scopes, chunked request bodies, the `erased` / `redacted` / `expired` read states and the collection of unreferenced blobs. It does not own what is captured (each producer decides, with export profiles in §7.3), key custody beyond the keystore seam (S4, L6) or sandbox workspace snapshots' format (S2).

### 4.2 Alternatives considered

| Option | Verdict | Evidence |
|---|---|---|
| Inline content under a cap, artifacts above it (R1 §5.3) | Rejected | Inline content inside a hash-chained, immutable row cannot be erased without breaking the chain or the append-only rule (F13); the measured cost of moving all content out is small (F8) |
| Plain `sha256` content addresses for captured content | Rejected for captured content; kept for structural artifacts | A plain digest of low-entropy content (a one-word reply, a phone number) survives erasure and can be confirmed by guessing (F13 derivation) |
| Keyed digest (`hmac-sha256` under the erasure scope's MAC key) plus AES-256-GCM under the scope's data key | **Chosen** for captured content | F13 (NIST SP 800-88r2 cryptographic erase); F8 (cost) |
| Whole request body stored per model call (K4 `requestBody: 'digest+artifact'`) | Rejected | Quadratic growth, measured (F7) |
| Message-level chunks plus a manifest per call | **Chosen** | F7: linear growth; the manifest digest commits to every chunk and their order |
| Content-defined chunking (rolling hash) | Deferred | Message boundaries already align with what changes between calls; CDC adds CPU for no measured gain here |
| One file per blob (object-store-like) on the local tier | Rejected for local; kept for the object-store tier | F5: file plus directory fsync per blob cut the file arm from 908 to 574 groups/s, under half of SQLite's 1,317 |
| Encrypt the whole database file (SQLCipher-style) instead | Rejected as the erasure mechanism | It protects at rest but erases nothing selectively; it can be added under the store at L5's choice |

### 4.3 Interfaces

```ts
interface ArtifactRef {
  d: Digest | ContentDigest         // 'sha256:…' for structural artifacts, 'hmac-sha256:…' for captured content
  n: number                         // plaintext size in bytes (for a manifest: the rendered body's size)
  t: string                         // media type
  e?: 'manifest'                    // the bytes are a chunk manifest (request bodies)
}
type ContentClass = 'content' | 'structural'   // default 'content' (fail closed): unknown provenance is treated as captured
type ContentResult =
  | { state: 'ok'; bytes: Uint8Array }
  | { state: 'erased'; scope: ErasureScope; by: EventRef }     // key destroyed (system-stream ledger.erasure.applied)
  | { state: 'redacted'; by: EventRef; replacement?: ArtifactRef }
  | { state: 'expired'; by: EventRef }                         // retention removed the bytes
  | { state: 'missing' }                                       // a defect: a reference without a committed blob (F12)
type ErasureScope = { kind: 'conversation'; id: ConversationId } | { kind: 'principal'; id: PrincipalId }
                  | { kind: 'dataset'; id: string } | { kind: 'export'; id: string }

interface RequestSegments { segments: { bytes: Uint8Array; class: ContentClass; ref?: ArtifactRef }[]; render: 'heniochos/request-manifest@1' }
// Manifest = JCS({ v: 'heniochos/request-manifest@1', chunks: [[digest, size], …] }); request digest = digest of the manifest.

interface Keystore {                                  // separate file or service; never inside the ledger store
  scopeKeys(scope: ErasureScope): Promise<{ dek: CryptoKeyHandle; mac: CryptoKeyHandle } | { destroyed: Instant }>
  destroy(scope: ErasureScope): Promise<void>         // zeroize every copy the keystore controls (NIST SP 800-88r2 §3.2.3)
}
```

- **Producer-side deduplication (F12).** A writer may skip re-sending a blob only if its digest was confirmed by a committed append. Digests sent in a group that was refused or rolled back are discarded with the group, and a writer taking over a run starts from the committed set, never from the old writer's cache.
- **Request bodies (K4 open question 4).** The model part renders the request as ordered segments: the structural prefix (system prompt and tool declarations from the plan), then each message. Each segment is a chunk; the response and each tool output are stored once as the same bytes that later reappear as request segments, so a call adds only its manifest and its new messages. The request digest K4 records (`model.call.requested.request.digest`, AC-K4-5) is the manifest digest: it commits to every chunk and their order, costs O(new content) per call instead of O(context), and is compared within the run's scope. Compaction starts a new segment list (F7).
- **Classes.** Structural artifacts (plans, definitions, profiles, price and capability tables, dataset versions, tool declarations rendered from the plan) use plain `sha256` and are not encrypted per scope; they are needed across runs (K7 plan digests, E1 dataset digests) and contain no captured content. Anything derived from run inputs, model output, tool output or the workspace is `content`. The system prompt is structural only when rendered from the plan alone; once it includes repository text (AGENTS.md, K5) it is content.
- **Size and placement.** Local tier: blobs in the same SQLite file and transaction as the events that reference them (measured with request bodies of up to about 0.5 MB in the full-body arm). Server tier: `bytea` in the same transaction below a threshold (proposal 1 MiB) and an S3-compatible object store above it, written before the referencing commit; unreferenced objects are collected after a grace period. Workspace snapshots and other large artifacts (S2) go to the object tier from C1.

### 4.4 Keys and erasure scopes

- The default erasure scope is the **conversation** (A3 glossary: an ordered sequence of runs sharing a history projection). Child runs inherit their parent's conversation scope. Each scope has a data key (AES-256-GCM, 96-bit random IV per blob) and a MAC key, derived from one scope key; a principal's key-encrypting key wraps the scope keys of the conversations that principal owns, so erasing a principal destroys one key.
- **Datasets and exports are new scopes.** E5 copies a run's content into a dataset by re-encrypting it under the dataset's scope and recording provenance (E1 REQ-EVAL-115); an erasure of the source scope therefore fans out through the provenance index to every dataset and export that copied from it (§7.4).
- **Local keystore.** C0: a separate SQLite file (`keys.db`, mode 0600) next to the ledger, outside every sandbox profile. C1: the OS keychain (macOS Keychain, Secret Service) or an operator KMS on the server tier. Backing up the ledger without the keystore keeps erased content erased; backing up the keystore with the ledger defeats crypto-erasure, which NIST SP 800-88r2 §3.2.2 names as the escrow caveat (F13). The backup guidance says so.

### 4.5 Failure, security and acceptance

- **Failure.** A reference whose blob is absent reads `missing`, which is a defect and is counted in `verify`; a key that is absent reads `erased` only if a system-stream erasure record exists, otherwise it reads `missing` and the ledger warns; a GCM authentication failure or a keyed-digest mismatch reads `corrupt` (the spike's reader checks both).
- **Security.** Plaintext of captured content never reaches the store (NIST's pre-condition for cryptographic erase, F13). Keys never enter the ledger store, events, exports or logs. Content is decrypted only in the reading process, under the reader's authority (S3 decides who may read content; the default for exports is no content, §7.3).
- **Acceptance.** AC-R2-9: after `destroy(scope)`, every content reference of the scope reads `erased`, the run's chain still verifies, and its metadata projections still rebuild (fixture-verified, C0; measured in the spike, F13). AC-R2-10: a request body rebuilt from its manifest is byte-identical to the rendered request, and its digest equals the recorded request digest (fixture-verified, C0). AC-R2-11: a writer that takes over a run never references a blob committed by no one (fixture-verified, C0; F12).
- **Tier.** C0: keyed digests, per-conversation keys, local keystore file, chunked request bodies, `destroy`. C1: principal key hierarchy, OS keychain or KMS, object-store tier, dataset and export scopes with erasure fan-out (with E5).

## 5. Part 3 — storage tiers

### 5.1 Responsibility and boundary

The ledger has one logical schema (§3.5) and several physical stores, each an adapter package behind the same `Ledger` and `LedgerReader` contracts and the same conformance suite (REQ-RUN-207). R2 owns the tier plan, the adapter contract and the memory, SQLite and Postgres adapters. It does not own deployment topologies (L5), the server's API and auth (U4, L6), or analytical engines and trace backends, which are integrated through export adapters (OL-110).

### 5.2 The tiers

| Tier | Engine and placement | Tier · topology | Durability default | Content and keys | Projections | Writers | Measured on this VM (F4–F10) |
|---|---|---|---|---|---|---|---|
| Memory | in-process maps | C0 · tests, the K7 kit's S2 stage, fixtures | none (declared `durability: 'none'`; refuses effect-dispatching runs outside tests) | in memory | in process | one process | n/a |
| Local | SQLite through `node:sqlite`, WAL; one database file per Heniochos home plus a separate keystore file; single host, never on a network filesystem (F3) | C0 · local-first CLI and SDK (Q-5) | `synchronous=FULL`, and `fullfsync=ON` on macOS (F3, F21) | blobs in the same file and transaction; keys in `keys.db` (0600), OS keychain from C1 | `runs` row inline; P-search, P-transcript, P-replay in the same file; P-audit and P-eval rows from C1 | one writer at a time (several local processes allowed, F9) | commit group p50 629 µs, p99 3.9 ms; 1,317 groups/s; replay 14.6 ms per 2,412-event run; 0.92 MB of rows plus 4.76 MB of content per run |
| Server | Postgres 16 or later; an S3-compatible object store above a blob threshold (proposal 1 MiB, OBS-R2-004) | C1 · self-host team server (U4, L5) | `synchronous_commit=on` for durable kinds (F3) | `bytea` below the threshold, objects above, written before the referencing commit; keys in a server keystore or KMS | projector workers on per-run cursors, woken by `NOTIFY`; P-audit, P-eval, P-span | many writers, one per run | p50 1,438 µs, p99 4.1 ms; 634 groups/s per writer, 1,881 groups/s at four writers; replay 20.5 ms; 1.05 MB of rows plus 4.58 MB of content per run |
| Analytical and archive | columnar exports (Parquet, ClickHouse), OTel backends (T1), object-lock archives | C2 · teams with long retention or cross-run analytics | n/a (rebuildable projections and exports) | export profiles, no content by default (§7.1) | P-span, wide P-eval rows across runs | export jobs | not measured |
| Interchange | JSONL rows plus a blob pack, with head hashes and a loss report | C0 as a format · bundles (E4), debugging, sync payloads | n/a | per export profile | — | — | as a store: 908 groups/s, no atomic fence, tail read 15 ms (F5) |

### 5.3 Alternatives considered

| Option | Verdict | Evidence |
|---|---|---|
| SQLite only, no server tier | Rejected for teams | Single writer, tens of milliseconds at p99 with four writers (F9) |
| Postgres only | Rejected for local-first | Needs a running server (Q-5 local-first); twice the per-append latency on loopback (F4) |
| A native embedded key-value engine (LMDB, RocksDB) through an addon | Rejected | A third-party native dependency where `node:sqlite` ships with Node (F23; L1 REQ-PLAT-102) |
| An event-store or log product (EventStoreDB, Kafka) as the server tier | Rejected | Operational burden for a self-host server; OL-110 (adapt engines, do not depend on them for the core) |
| One file per blob as the local content store | Rejected | 574 groups/s against SQLite's 1,317 at the same durability (F5) |
| DuckDB or another columnar engine as the local store | Not evaluated as a store; a candidate for the C2 analytical tier through an adapter | Columnar layouts optimize the trace and eval scans, not fenced appends (R1 F21) |

### 5.4 Moving runs between tiers, and offline-then-sync (scenario S-h)

A run moves between tiers as its event stream: the target replays the source's rows in `seq` order, recomputes each chain link, and refuses the import if any link or the final head hash differs. Content moves with the run only when the export profile includes it, re-encrypted under the target keystore for the same scope; a metadata-only export is imported as such, and the target records which content is held elsewhere instead of reporting it `missing`. For S-h (an offline local run later synced to a team server), R2 proposes replicating each run as `(runId, seq)` suffixes with head-hash continuity checks. The fence stays with the writer that created the run until an explicit takeover, so the server never appends to a run the laptop still owns (open question 8, U4 and L5).

### 5.5 Acceptance

AC-R2-14: the memory, SQLite and Postgres adapters pass the same conformance suite (REQ-RUN-207). AC-R2-15: a run exported from the local tier and imported into the server tier keeps its positions and head hash, and an altered row is refused at import (fixture-verified, C1).


## 6. Part 4 — projections

### 6.1 Responsibility and boundary

A projection is a rebuildable view computed from ledger events and never a source of truth (A3 glossary; R1 REQ-RUN-109, REQ-RUN-113). R2 owns the projection contract (cursor, idempotence, declared lag and drop list) and three projections (P-replay fold, P-search, P-live); the other four are owned by the parts that read them (P-transcript with K2, P-span with T1, P-eval with E1/E2/E5, P-audit with S3/S7), on R2's contract.

### 6.2 The contract

```ts
interface Projection<Row> {
  id: string; schemaVersion: number                       // a schema change means a rebuild, never a migration of rows
  sources: EventKind[]                                     // kinds it consumes
  drops: EnvelopeField[]                                   // declared loss; dropped fields read as 'unknown' (R1 REQ-RUN-110)
  maxLagMs: number | 'synchronous'                         // declared, measured by T1/L7
  apply(ev: LedgerEvent, cur: Row | undefined): Row | undefined   // pure; idempotent under redelivery
}
interface ProjectionCursor { projection: string; runId: RunId; seq: Seq }   // per-run cursors only (F17)
```

- **Per-run cursors.** The ledger orders events only within a run, so a projector tracks `(runId, seq)` per run and finds runs with new events from the `runs` table's head and update stamp. A store-wide auto-increment position looks simpler but skips events under concurrent commits (F17). Rows are upserted keyed by run (and by step or trial for wide rows) with the applied `seq`, and an upsert with an older `seq` is ignored, which makes redelivery and reordering harmless (the spike's P-search upsert does exactly this).
- **Inline versus asynchronous.** On the local tier the `runs` row (head, head hash, status) is updated inside the append transaction, because the compare-and-set needs it anyway; it doubles as the minimal P-search row. Every other projection is asynchronous, fed from per-run cursors and woken by in-process commit callbacks (SQLite) or `NOTIFY` (Postgres, delivered only on commit, F17).

### 6.3 The projections

| Id | Serves | Sources | Physical shape per tier | Update | Owner · tier |
|---|---|---|---|---|---|
| P-replay | resume, replay, fork, determinism checks | all durable kinds | in-process fold (K1 `KernelState`); optional snapshots at a cadence R4 sets (R1 REQ-RUN-113) | on demand | R2 contract, R4 snapshots · C0 |
| P-transcript | context assembly, human review, re-scoring | input, model, context, effect, hosted kinds + content refs | in-process fold over the active run; content resolved lazily by reference | on demand | K2 with R2 · C0 |
| P-search | listing, status, totals, search | lifecycle, budget, model usage, terminal outcome | `runs` row (inline) plus `proj_search` (async) in the same database; one row per run | inline + async | R2 · C0 |
| P-live | UI, streaming, hosted bridges | every committed event plus ephemeral deltas | not stored; in-process fan-out (SQLite tier) or `LISTEN/NOTIFY` wake-up plus `events(after)` read (Postgres tier) | after commit | R2 · C0 in-process, C1 cross-process |
| P-audit | who decided what, which effect ran, what content was read or erased | authority, effects, sandbox, input, system-stream kinds | append-only index by principal, time, effect and decision in the same database; long retention | async | S3/S7 with R2 · C1 |
| P-eval | trials, scores, experiments, production-to-dataset | lifecycle, scope, model usage by purpose, effects, score kinds | wide rows per trial and per step with experiment, cell, trial and case denormalized from the run row; local and server tiers in the same database, analytical tier as exported columnar files | async | E1/E2/E5 with R2 · C0 (score rows), C1 (wide rows) |
| P-span | OTel GenAI export | lifecycle, scope, model, effect, coordination kinds | exported batches with a loss report; never stored as the source | async | T1 · C1 |

### 6.4 Measured projection cost

The spike rebuilt P-search over ten 200-step runs (about 24,000 events) from scratch on each store: replay, decode, fold and an idempotent upsert per run (F10). It took a median 150 ms on SQLite and 173 ms on Postgres. Rebuilding a projection from the ledger is therefore a fraction of a second per ten runs at desktop scale, which is what makes "rebuild, never migrate" (§7.5) affordable.

### 6.5 Acceptance

AC-R2-12: every projection declares `sources`, `drops` and `maxLagMs`, and a rebuild from an empty projection equals the incrementally maintained one (fixture-verified, C0 for P-search and P-replay). AC-R2-13: redelivering or reordering a projector's input within a run leaves the projection unchanged (fixture-verified, C0).

## 7. Data governance: redaction, encryption at rest, retention, erasure, schema evolution and tamper evidence

The governing constraint is OL-125: captured run content must be erasable and redactable, with retention, across the ledger, exports and datasets, without breaking the append-only, hash-chained record. The design meets it by keeping two things apart. Envelopes and metadata bodies are immutable, chained and contain no captured content. Content lives in the content store under erasure scopes (§4).

### 7.1 Redaction

1. **At capture (C0 secret patterns; C1 configurable PII).** A redactor seam runs over content before it is written: known credential formats at C0, configurable PII detectors at C1. A redacted item is stored redacted, with a label and a loss record (what was replaced, by which rule, never the original); the original never reaches the store. Credential handles (S4) already keep keys out of requests; this is defence in depth.
2. **After capture (C0).** `ledger.redaction.applied { target: EventRef, ref: ArtifactRef, replacement?: ArtifactRef, rule, by }` is appended to the system stream, the ciphertext is deleted, and reads of the old reference return `redacted` with the replacement. The run's events, chain and metadata projections are untouched.
3. **On export (C0 default-off content; C1 profiles).** Every export (OTel spans, datasets, bundles, JSONL dumps) goes through an export profile: content inclusion is off by default (in line with OTel GenAI's opt-in content capture, T1), redactors apply to what is included, and the export carries a loss report naming every dropped or redacted field (R1 REQ-RUN-110). Langfuse's masking hooks show the same "redact before it leaves the application" stance on the trace side (F19).

### 7.2 Encryption at rest

- **Captured content:** application-level AES-256-GCM under the erasure scope's key, from the first write (F13). Plaintext never reaches the store. Measured cost: F8.
- **Envelopes and metadata:** not application-encrypted, so they stay queryable for projections, audits and listing. They are protected by storage-level encryption, which the deployment provides (volume encryption locally; disk encryption or TDE on servers). The rule that makes this acceptable is that metadata carries no captured content: command lines, paths, arguments, messages and outputs are content.
- **Prior art.** Temporal encrypts payloads in a client-side codec so that "the Temporal Server sees only encrypted" data, but failure messages and stack traces are not encoded by default (F18). Heniochos avoids that trap by classifying error bodies as content (K4 `ModelError.body` is already an artifact reference).

### 7.3 Retention

- Every kind declares a retention class (`replay`, `audit`, `eval`, `debug`; R1 REQ-RUN-106) in the registry; durations per class come from the deployment's policy, with defaults chosen by L6 and the operator (open question 3). Content carries its own retention, which may be shorter than its envelopes'. A deployment can keep a year of audit metadata and thirty days of conversation content.
- Enforcement is a maintenance job (`ledger gc`) with two operations only. It **expires content** (deletes ciphertext, or destroys a scope key once every blob in the scope has expired) and **expires whole runs** (deletes a closed run's events and projection rows). Each operation is recorded in the system stream (`ledger.retention.applied { run, finalSeq, headHash, scope?, counts }`), so an auditor can see that a run existed, how long it was and what its head hash was, without its data.
- Partial deletion inside a run (pruning a replay prefix) is allowed only through R4's snapshot rule (R1 REQ-RUN-113): the snapshot records the chain anchor `(seq, hash)` it replaces, and `verify` restarts from that anchor.

### 7.4 Erasure

- `erase(scope, reason, by)` destroys the scope's keys in the keystore, deletes ciphertext opportunistically, appends `ledger.erasure.applied { scope, reason, by, counts }` to the system stream, and fans out through the provenance index to datasets and exports that copied the scope's content (they are separate scopes, §4.4). A principal-level erasure destroys the principal's key-encrypting key.
- The spike measured the mechanism on both SQL tiers (F13): before erasure every content reference read `ok`; after destroying one conversation key all 94 references of the test run read `erased`, the chain still verified, and the metadata fold still produced the run's status and step count. Destroying the key took one durable commit, 0.72 ms on SQLite and 2.80 ms on Postgres in the full run's checks, independent of how much content the scope holds.
- Erasure does not reach copies outside Heniochos's control (an OTel backend that already received content, a dataset someone downloaded). That is why exports default to no content and every content-bearing export is recorded in the provenance index with its destination (§7.1).

### 7.5 Schema evolution

- **Events.** Every event carries a per-kind `schemaVersion`; every run records `specVersion` in its header (R1 REQ-RUN-104). Stored events are never migrated in place: readers decode every older version permanently through upcasters (pure functions from version n to n + 1), applied at read time. A reader that meets a newer version than it supports refuses that run with a typed error. `_`-prefixed kinds are passed through opaquely.
- **Runs keep their spec version** (scenario S-g, ledger schema migration with live runs). A run created under `heniochos/ledger@1` keeps appending `@1` kinds after an upgrade of the code. New kinds that need `@2` start in a new run, linked by `ledger.run.continued` (R1 REQ-RUN-107 rollover), the same run-boundary rule K7 F6 uses for plan swaps.
- **Store schema.** Physical schema changes (columns, tables, indexes) are numbered, forward-only migrations of the store, never rewrites of event bytes. The chain is computed over the canonical record of exactly the envelope fields defined by the run's `specVersion`, so a migration that adds a column does not change existing hashes. (The spike's verifier hashes every stored column; a real verifier must select the spec version's field set, or an added nullable column would read as `null` and break verification.)
- **Projections** are rebuilt from the ledger when their schema version changes (§6.4 measured cost).

### 7.6 Tamper evidence

- **C0, integrity (chosen):** a per-run hash chain, `hash = sha256(prev ‖ JCS(record))`, where the record is the event's stored envelope and metadata body, including its artifact references (keyed digests), and excludes content bytes. It detects corruption and edits (the spike's tamper check found the edited event at the right position, F16), anchors exports, and survives erasure and redaction because content is outside it. Its measured cost is small (F8), and `ledger verify` is a C0 command.
- **C1, evidence against a writer (proposed):** a signed head statement `{ runId, seq, headHash, at }` in a DSSE envelope (F16) at run close and on every export, signed by the store's or server's key, so that a holder of an earlier statement can detect a rewritten history. E4 reproducible bundles carry it.
- **C2, only if a team need appears:** cross-run Merkle trees with consistency proofs in the style of RFC 9162 (Experimental) for a server many clients must trust, and object-lock (WORM) storage at the archive tier.
- **Threat model.** On a single-user local machine the user can rewrite everything, chain included; the chain then gives integrity, not evidence. The threat the chain does address locally is the participant: a sandboxed agent under test cannot reach the store (§3.9) and cannot forge a chain that verifies against a head the harness recorded. That is the eval-integrity scenario S-j (test tampering during an eval).

## 8. Event taxonomy decisions (REQ-RUN-115 deviation record) and answers to the questions addressed to R2

### 8.1 Families: R1's sixteen, with the additions and narrowings below

| # | R1 family | R2 decision | Tier | Reason |
|---|---|---|---|---|
| 1 | Run lifecycle | Kept. Header rule (§3.5); `ledger.run.refused` may end the header group | C0 | F1 |
| 2 | Scope structure | Kept; turn, step and effect ids are run-local ordinals | C0 | F15 |
| 3 | Principal input and signals | Kept; `scheduler.signal.received` moves with family 8 | C0 (input), C1 (signals) | R5 is C2, W1 C1 |
| 4 | Model calls | Kept with K4's payload additions (K4 §8); request digest = manifest digest | C0 | K4 F17; F7 |
| 5 | Effects | Kept; R3 owns the lifecycle | C0 | R1 REQ-RUN-102 |
| 6 | Authority decisions | Kept; approvals C0 for native runs (A3 REQ-ARCH-119) | C0 | — |
| 7 | Budget | Kept, plus K1's three kinds: `budget.limit.warned`, `budget.guard.tripped`, `budget.reservation.released` (accepted) | C0 | K1 OQ1; F11 |
| 8 | Timers and waits | Kept | C1 | retry delays ride on `kernel.retry.scheduled` at C0 |
| 9 | Context and transcript | Kept; `context.edit.recorded` is how a rewind works inside a run (no in-run branches, D2) | C0 | F15 |
| 10 | Artifacts and snapshots | **Narrowed**: `ledger.artifact.stored` dropped (an artifact is recorded by the reference in the event that uses it); `sandbox.snapshot.taken` kept | C1 (snapshots) | D9; §4 |
| 11 | Compute | Kept; command lines and outputs are content, by reference | C0 | §7.2 |
| 12 | Coordination | Kept | C1 | W1, W2 are C1 |
| 13 | Hosted-participant facts | Kept | C1 | H1 is C1 |
| 14 | Measurement | Kept; `evals.score.recorded` at C0 (S-HR1's one eval) | C0 (scores), C1 (experiments) | K7 §6.6 |
| 15 | Ledger maintenance | **Moved to the system stream**: `ledger.retention.applied`, `ledger.redaction.applied`, `ledger.erasure.applied` (**new**), `ledger.projection.rebuilt`. **Dropped**: `ledger.position.sealed`, because positions are allocated by the compare-and-set at commit and never pre-assigned, so there is no abandoned position to fill | C0 (redaction, erasure), C1 (others) | D10; F2 |
| 16 | Stream deltas | Kept; never appended; published on P-live after a committed `seq` | C0 | — |
| 17 | **New: Control** (K1) | Accepted as proposed: `kernel.strategy.bound`, `kernel.retry.scheduled`/`.abandoned`, `kernel.interrupt.applied`, `kernel.seam.faulted`; `kernel.plan.item_opened`/`.closed` at C1 | C0 | K1 OQ1; F11 |
| 18 | **New: Composition** (K7) | Accepted: `compose.plan.bound` in every run header with a plan; `compose.definition.loaded`/`.rejected` and `compose.plan.resolved` in the header group when compilation happens for that run, otherwise in the system stream; `compose.component.placed`/`.failed` in the run; `compose.swap.*` in the system stream (swaps happen between runs, K7 F6) | C0 (plan.bound), C1 (the rest) | K7 §3.5; F1 |

C0 therefore needs families 1–7, 9, 11, 14 (scores), 15 (redaction and erasure), 16, 17 and 18 (`plan.bound`), and families 8, 10, 12, 13 and the rest of 14, 15 and 18 can start at C1 (R1 open question 4).

### 8.2 Directives (K1 open question 1; OBS-K1-003)

**Decision: carry each directive in the payload of the event that executes it; no `kernel.directive.issued` kind.** The spike measured the alternative (F11), and the payload choice is enough for replay checks if one completeness rule holds: **every directive the strategy decides has exactly one executing event.** K1 §4.6 lists the mapping for `model_step`, `subcall`, `dispatch`, `invoke`, `validate`, `spawn`, `yield_turn`, `await_input`, `finish` and `give_up`. R2 adds the three that K1 §7.3 names but §4.6 does not map:
- `compact` rides on `context.compaction.recorded`;
- `exec_code` rides on `effects.effect.intended` (code-mode execution is an effect);
- a directive refused by `guard.admit` rides on the terminal lifecycle event that the refusal produces, as `refusedDirective`.

A directive decided but not yet committed when a process crashes has no executing event, which is correct: nothing was executed, and on resume the strategy decides again. The spike's check regenerated the 41 directives of a 20-step run from the deterministic workload, compared them with the directives found in stored payloads (all equal), and detected an injected change at the right ordinal, on both SQL stores (F11).

### 8.3 Answers to K7 open question 10 and K1 open question 13

- **(a) Does `compose.plan.bound` stay separate or fold into `ledger.run.created`?** Separate, at seq 2, inside the atomic header group (§3.5). Ownership stays with `compose`, a run without a plan still has a header, and the plan digest still precedes the first model call (K7 REQ-KRN-207).
- **(b) Canonical JSON and digest primitive.** RFC 8785 (JCS) over I-JSON values, then SHA-256; `Digest = 'sha256:' + lowercase hex` (F14). Integers above 2^53 − 1 and non-finite numbers are not I-JSON and must be encoded as strings before hashing; defaults are applied before canonicalization (K7 §4.3 counter-evidence a). Keyed content digests are `hmac-sha256:` under the erasure scope's MAC key (§4).
- **(c) Namespace for hand-rolled loops.** `_<owner>.<noun>.<verb>`, with standard kinds wherever they fit (§3.4).
- **(d) Does `producer` carry the component instance id?** Yes (§3.5), normalized through the producer table.
- **Run granularity (K1 open question 13; A3 open question 2).** R2 adopts K1's working answer: with `keepOpenAfterTurn`, a chat follow-up is a new turn in an open (`idle`) run; otherwise it is a new run in the same conversation. The ledger supports both, and the erasure scope is the conversation in either case, so the choice does not affect governance. Long-lived agent identities across runs stay with R5.

### 8.4 K4 open question 4 and FND-K4-021

- **Request-body store:** message-level chunks plus a manifest in the content store, under the conversation scope (§4.3; F7).
- **Raw-usage payload cap:** the provider's raw usage object is metadata (counts and tiers, no captured text); it rides inline in `model.call.completed` up to 2 KiB and by reference above that, as a `structural` artifact if it contains no echoed content, otherwise as `content`.
- **Reasoning continuation data:** `content` class (it is opaque model output derived from the conversation), stored by reference in the conversation scope. Its retention class is `replay`, extended while the run or conversation can still continue (an `idle` run), because it is needed only to replay or continue the conversation byte-identically (K4 REQ-KRN-310).
- **Price-table and capability-snapshot digests:** in `compose.plan.bound.bindings` for plan runs; per call in `model.call.requested.estimate.cost.priceRecord` for every run, including hand-rolled loops without a plan (K4 §3.6).
- **FND-K4-021** routes K4 questions to U1, K2, K3 and K6; none of them needs a ledger change beyond the above.

### 8.5 Deviation record (REQ-RUN-115)

| Id | R1 element | Deviation | Reason |
|---|---|---|---|
| D1 | envelope `id` | dropped; identity is `(runId, seq)`; a `commitId` per group gives idempotent retry | F15, F2 |
| D2 | envelope `parentId`; REQ-RUN-112 "branches within a run use parentId" | dropped; a run is a line; every branch is a fork into a new run (`forkOf` in the header); rewinds are `context.edit.recorded` | F15 |
| D3 | envelope `hlc` | dropped | no consumer needs a cross-run total order; `causes` carry causality (F17) |
| D4 | per-event `scope.conversationId`, `correlate`, constant `producer` parts | stored once per run or producer and joined on read | F6 (measured bytes) |
| D5 | per-event `durability`, `retention` | registry only | R1 declared them per kind |
| D6 | `labels.redaction` | read-time state of the content store, not a stored field | events are immutable; redaction happens later |
| D7 | `payload or ref` (inline under a cap) | metadata inline (capped, default 16 KiB); captured content always by reference | F13 |
| D8 | K1's `definitionHash` on `ledger.run.created` | `definitionDigest` on `compose.plan.bound` | F1 |
| D9 | family 10 `ledger.artifact.stored` | dropped | §8.1 |
| D10 | family 15 `ledger.position.sealed`; maintenance kinds in run streams | dropped; maintenance kinds go to the system stream | §8.1 |
| D11 | (none in R1) | new: run header rule, commit groups, system stream, chain hash, families 17 and 18 | F1, F2, F16; K1; K7 |
| D12 | A3 §5.2 `EventSink` and K1 `RunHandle.events(fromSeq?: bigint)` | `Seq` is a `number`, not a `bigint` | positions are hashed as RFC 8785 I-JSON numbers (F14), and REQ-RUN-248's budgets keep a run far below 2^53 events |

## 9. Observation obligations owned by R2

| Obligation | Required evidence (register) | What R2 obtained | Disposition |
|---|---|---|---|
| OBS-R1-001 — append latency (p50, p99) and bytes per event for the full §5.3 envelope versus a minimal envelope, on embedded SQLite and on Postgres, for a 200-step coding run with realistic payloads and artifact offload | measured-spike sheet, N ≥ 5 per condition, warm-up discarded, "under docs/research/R2_artifacts/" | `docs/design/R2_artifacts/spike-ledger-store-bench.md` (R2 is a design unit, so its artifacts sit beside `docs/design/R2_ledger_design.md`, the output path in `units.json`): N = 5 per condition after one discarded warm-up; full envelope (`*-R2-envfull`, `*-B-full`) and minimal envelope (`*-R2-envmin`, `*-B-min`) against R2's normalized row on SQLite and Postgres; one 200-step run of 2,412 events with 1,007 offloaded blobs per replicate (F4, F6) | **Satisfied** (superseding row below). The X3 thesis verdict and the REQ-RUN-107 defaults it blocked are answered by F22 and REQ-RUN-248 |
| OBS-L1-003 — has `node:sqlite` (and Node SEA) reached Stability 2 on an LTS line; did any API change since v26.12.0 affect the ledger store or the single-binary path? | Node docs at the new LTS tag | Partial readout at v26.12.1 and v24.22.1: still Stability 1.2 (SQLite) and 1.1 (SEA); the only release since v26.12.0 changed neither; the R2 workload ran unchanged on v22, v24 and v26 (F20). The readout point, the promotion of v26 to LTS on 2026-10-28, has not been reached | **Carried to X3** (the runtime ADR's refresh condition b), earliest readout at the 2026-10-28 promotion and then at each LTS promotion; superseding row below |
| OBS-K1-003 — durable write volume per model step and per tool call for the kernel and budget kinds; does carrying directives in executing events' payloads suffice for replay checks? | local measurement of events and bytes per step on recorded runs; comparison against a variant with `kernel.directive.issued` | Events and bytes per step and per tool call measured on K1-shaped runs recorded in each store, and on the directive-event variant (F11); the replay check passed on stored payloads and caught an injected change (§8.2) | **Satisfied** for the decision (REQ-KRN-130's final form is REQ-RUN-212). Confirmation on a recorded live kernel run is a new obligation, OBS-R2-005, for L7 |

## 10. Theses touched

| Thesis | Verdict from R2 | Why |
|---|---|---|
| Landscape H1 / T1 one logical ledger | **supports** (in the projection form R1 F24 stated) | One fenced, dense, chained write path serves durability, audit, replay and evals, and feeds tracing through a projection, at a measured cost far below model latency (F22) |
| T9 TS-first is viable for systems layers | **supports for the ledger layer**; the overall mark stays **weakened** | `node:sqlite` (inside Node) and the pure-JavaScript `pg` client sustain the measured rates with `node:crypto` for encryption and hashing, and no native helper (F23); S1 and L1 weakened T9 for sandbox enforcement and PTY, which R2 does not touch |
| T7 library of parts | **supports** | A hand-rolled loop adopts the ledger alone (§3.4), with a namespace rule for its own kinds and one conformance suite per store |
| T10 a small live core is feasible first | **supports, conditionally** | C0 needs the memory and SQLite stores, a trimmed taxonomy (§8.1) and three projections; Postgres, P-audit, P-eval wide rows and P-span are C1 |
| T3 harness as an experimental factor | **supports, with a condition** | The plan digest is in every run's atomic header and the request digest is recorded per call (F1, F7); captured-content digests are keyed, so they compare only within an erasure scope, and cross-run comparisons must use structural digests |
| T8 integration as moat | **neutral** | Converged durable-execution mechanics are not novel (R1 F20); what is new is one record feeding audit and evals, which F22 supports but which no incumbent was shown to lack in the same way |

## Question coverage

| # | Unit question or acceptance item (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | Event envelope, identity scheme (run, turn, step, effect, artifact ids), ordering, fencing, content-addressed blob model | §3.3–§3.6, §4; F1, F2, F14, F15, F17 | answered |
| 2 | Which storage tiers ship (SQLite → Postgres → analytical/object), which projections serve tracing, eval and query | §5, §6; F4, F9, F10 | answered (analytical tier specified, not measured; C2) |
| 3 | Redaction, encryption at rest, schema evolution | §7.1, §7.2, §7.5; F8, F13, F18, F19 | answered |
| 4 | Does the spike show acceptable append and read throughput and latency on the candidate runtimes (with L1)? | §5.2, F4–F10, F20, F21; sheet | answered for Linux on Node 22, 24 and 26; macOS and Windows not measured (OBS-R2-002) |
| 5 | Is tamper evidence required, and at which tier? | §7.6; F16 | answered (chain at C0 for integrity; signed heads C1; Merkle/WORM C2) |
| 6 | Retention, erasure and PII without breaking append-only integrity, and at which tier (OL-125) | §4.4, §7.1, §7.3, §7.4; F13 | answered (mechanism measured; legal sufficiency not examined) |
| A1 | Spike measures append and read throughput with realistic event sizes on at least two storage options | sheet §6–§7; F4, F10 | answered (three options: SQLite, Postgres, file arm) |
| A2 | The thesis H1 verdict (support / weaken / refute) is explicit | §10, F22 | answered: supported (projection form) |
| OL-009 | Include durable execution | §3 (fenced, dense, durable-before-visible ledger); F2, F3 | answered for R2's share (R3–R6 continue) |
| OL-030 | H1 one logical ledger | F22, §6 | answered |
| OL-046 | Gap 7, one record of a run | F1, F22, §6 | answered |
| OL-054 | Runtime/harness seam is first-class | §3.3 (`EventSink`/`RunWriter` and `LedgerReader` are the Run-plane seams the kernel, hand-rolled loops and hosted adapters share), §3.4 | answered for the ledger side |
| OL-110 | Non-goal: no reimplementation of durable engines or analytical stores | §3.2 (engines as adapters), §5 (analytical tier through adapters) | answered |
| OL-119 | Durable before visible | §3.5 ordering rules, F3, F17, F21 | answered |
| OL-121 | T9 marked | §10, F23 | answered: supports for the ledger layer; overall T9 stays weakened |
| OL-125 | Data governance of captured run content | §4, §7; F13, F19 | answered (legal sufficiency open, open question 2) |
| K1 OQ1, OQ13; K7 OQ10; K4 OQ4; FND-K7-017; FND-K4-021 | Questions and conflicts addressed to R2 | §8 | answered |
| OBS-R1-001, OBS-L1-003, OBS-K1-003 | Obligations owned | §9 | two satisfied, one carried |

## What I did not examine

- **Code of other systems.** No repository was cloned or read; every claim about Temporal, Restate, DBOS, Vercel Workflow, LangGraph, OpenHands, Cloudflare, Langfuse, pi, Codex and Mastra is cited through R1, P1r1 or P7. Out of scope: R1 already audited the persistence slice.
- **Power-loss and OS-crash durability.** Not tested; durability rests on the SQLite and Postgres documentation (F3, F21) and on an `fdatasync` calibration inside a VM whose flush to the host is not observable. Deferred to L7 (crash-injection fixtures cover process crashes only).
- **macOS and Windows.** The R2 workload ran only on this Linux VM; `PRAGMA fullfsync` cost on macOS is unmeasured. Observation obligation OBS-R2-002 (L7).
- **Ledger scale.** Stores held 24,000 events (10 runs) per replicate; millions of rows, WAL checkpoint stalls, autovacuum and index growth were not measured (L1 deferred this to R2; carried as OBS-R2-001 to L7).
- **Postgres tuning and append variants.** Default configuration only (`shared_buffers` 128 MB, no `commit_delay`); no pipelined or single-statement (CTE) append, no prepared multi-row batching beyond per-size named statements, no connection pool. Out of scope for a feasibility spike; L5 and U4 own server tuning.
- **Object-store tier and blob threshold.** No S3-compatible store was run; the 1 MiB threshold is a proposal. Observation obligation OBS-R2-004 (L5 with U4).
- **Analytical tier** (Parquet, ClickHouse, Langfuse export). Not run; C2, through adapters (OL-110). Deferred to T1 and E5.
- **Cross-process live delivery.** `LISTEN/NOTIFY` lag and SQLite `data_version` polling were not measured; observation obligation OBS-R2-003 (U4).
- **Redactor cost and accuracy** (credential patterns, PII detectors). Not measured. Deferred to S4 (credentials) and T1 (export).
- **Key management** beyond a key table in the spike: OS keychain integration, KMS, rotation, principal key hierarchy. Deferred to S4 and L6.
- **Signed heads (DSSE)** were specified, not implemented. Deferred to E4 (bundles) at C1.
- **RFC 8785 test vectors** were not run against the spike's canonicalizer. Deferred to L7 (a conformance fixture).
- **Legal texts.** EUR-Lex returned an empty HTTP 202 twice; whether crypto-erasure meets any legal erasure duty was not examined. Open question 2 (L6, operator at O5).
- **Hosted-participant events, subagents, multi-turn and idle runs** are absent from the synthetic workload (families 12 and 13; one turn per run). Deferred to H1 and W1 for their volumes.
- **Bun and Deno** were not run (C1 conformance targets per Q-46). Deferred to L7.
- **Postgres TOAST compression** (default `pglz`) applies to plaintext text and `bytea` above about 2 kB but not to ciphertext; its effect on the encrypted-versus-plaintext size comparison on Postgres was not separated. Out of scope (size differences are reported as measured).
- **The summarizer's code hash** in the raw output's environment record is that of a placeholder file present when the run started; the summarizer reads only the raw file, and its final sha256 is in the sheet.

## Open questions

One operator decision is proposed as a §Q row (question 1). R2's design proceeds on its recommended default pending a ruling. Every other question names its resolving unit.

1. **Operator (proposed §Q row, Q-48 or the next free id): encrypt captured run content by default from C0?** R2 recommends **yes**: per-conversation keys from the first write, keys in a separate local keystore file, so erasure works by destroying keys. NIST SP 800-88r2 allows cryptographic erase only for data never stored in plaintext, so data written in plaintext at C0 could never be crypto-erased later. Measured cost on this VM: see F8. Consequences: losing the keystore loses the content; backups must treat the keystore separately; plaintext export needs an explicit decision. Alternatives: (A) plaintext content at C0 with erasure by deletion only, and encryption from C1 for new data; (B) encryption opt-in per deployment. Resolver: **operator**.
2. **Legal sufficiency of erasure and default retention durations.** Does crypto-erasure plus ciphertext deletion meet the erasure duties Heniochos's deployments face, and which durations should each retention class default to? EUR-Lex was inaccessible to this unit. Resolver: **L6**, with operator confirmation at O5 if a default needs a ruling.
3. **R3: effects on commit groups.** Does `effects.effect.dispatched` need its own durable commit before the dispatch, and how is `unknown` derived from an intent or dispatch without an outcome (§3.5)? Resolver: **R3**.
4. **R4: snapshots and chain anchors.** Snapshot cadence (OBS-R1-004), how a pruned prefix records the anchor `verify` restarts from (§7.3), and replay semantics of the fork header's exclusive position. Resolver: **R4**.
5. **K2: rewinds without in-run branches.** The schema of `context.edit.recorded` for rewinds, and the class tagging of request segments (repository text such as AGENTS.md is content). Resolvers: **K2**, with **K5** for instruction files.
6. **T1: P-span from the normalized row.** Loss-report fields, content capture per export profile, and `gen_ai.conversation.id` from the run row. Resolver: **T1**.
7. **T3: default per-run budgets (R1 REQ-RUN-107, R1 open question 5).** R2 proposes, from the measured volume of about 2,400 events, 0.98 MB of rows and 4.8 MB of stored content per 200-step run: events warn at 10,000 and hard-stop or roll over at 50,000; metadata bytes warn at 8 MiB and stop at 32 MiB; content bytes warn at 128 MiB and stop at 512 MiB. Resolver: **T3**.
8. **U4 and L5: the server tier.** Object-store choice and blob threshold (OBS-R2-004), idempotent retry over the network, cross-process live delivery (OBS-R2-003), and offline-then-sync (scenario S-h): R2 proposes replicating each run as `(runId, seq)` suffixes checked by head-hash continuity, with the fence staying with the writer that created the run until an explicit takeover. Resolvers: **U4**, **L5**.
9. **S3, S4 and L6: who may read content, and key custody.** Whether reading captured content is an authority decision recorded in P-audit, and the keystore's custody (OS keychain or KMS from C1, principal key hierarchy). Resolvers: **S3**, **S4**, **L6**.
10. **E5 with E1: dataset scopes.** Re-encryption of copied content under the dataset's scope and erasure fan-out through provenance links (E1 REQ-EVAL-115). Resolver: **E5**.
11. **E2: cell keys.** Confirm that cells are keyed by `planDigest` plus the digest of the recorded `effectiveEnvelope`, both now in the run header (F1; FND-K7-018 landing). Resolver: **E2**.
12. **X3: non-functional targets and the runtime ADR.** Adopt REQ-RUN-249's append targets, and read OBS-L1-003 at the 2026-10-28 promotion of Node v26 to LTS. Resolver: **X3**.
13. **H1: hosted facts.** Content classification of reported events and foreign transcripts (a Codex rollout is content), and producer references for adapters. Resolver: **H1**.
14. **W1: child runs.** A child inherits its parent's conversation scope and gets its own fence and run header with `parent`. Resolver: **W1**.

## Spec requirements emitted

Proposed, within REQ-RUN-200 … REQ-RUN-299. The ids used are 200–219, 220–232, 240–242 and 245–249, 41 in all; the gaps are deliberate (identity and append 200–219, content and governance 220–232, projections 240–242, tiers and targets 245–249), and 233–239, 243–244 and 250–299 are unused.

**Envelope, identity, ordering and the append path**
- REQ-RUN-200 — Event identity is the pair (runId, seq); runs and conversations get UUIDv7 ids when they are created; events carry no random per-event id; turn, step and effect ids are run-local ordinals that producers assign from the folded state; provider and participant identifiers are recorded as `surface` fields and never used as join keys. · engineered · C0 · F15
- REQ-RUN-201 — A run is a line: the ledger supports no branches within a run; a branch is a fork into a new run whose header records the source run and the exclusive source position, and a rewind inside a run is an append-only context edit (this replaces the second sentence of REQ-RUN-112). · fixture-verified · C0 · F15
- REQ-RUN-202 — A run's first commit group is its header, appended atomically: `ledger.run.created` at seq 1; `compose.plan.bound` at seq 2 whenever the run has a plan, carrying `planDigest`, `definitionDigest` or `sdk-built`, `identified`, the plan artifact reference and the binding digests (price table, capability snapshot, profile, authority policy, sandbox configuration, workspace manifest); `kernel.strategy.bound` for native kernel runs; then `ledger.run.started` or the terminal refusal. Any other first group is refused `header_order`. · fixture-verified · C0 · F1
- REQ-RUN-203 — `append` takes a commit group and is atomic: the store allocates the group's positions by a compare-and-set on (fence, expected head) inside the commit transaction, writes the group's blobs and events in that transaction, and either commits all of them or writes nothing; a refused or failed group allocates no position and leaves the writer's committed state unchanged. · fixture-verified · C0 · F2
- REQ-RUN-204 — Producers commit every event that must precede an external action (model dispatch, tool dispatch, exec, notification, reply to a participant) in a group that is durable before the action starts, and put the events emitted between two external actions into one commit group. · fixture-verified · C0 · F4, F5
- REQ-RUN-205 — The local store opens SQLite with `journal_mode=WAL` and `synchronous=FULL` by default, and with `fullfsync=ON` on macOS; it records the SQLite version and these settings on every run (with REQ-PLAT-102). `synchronous=NORMAL` is an explicit `durability: 'process'` mode recorded on the run and allowed only where the deployment configures it. · fixture-verified · C0 · F3, F4, F21
- REQ-RUN-206 — The server store commits durable kinds with `synchronous_commit=on`; asynchronous commit is allowed only per transaction and only for kinds whose registry retention class is `debug`. · fixture-verified · C1 · F3, F4
- REQ-RUN-207 — Every store adapter (memory, SQLite, Postgres) passes one ledger conformance suite on every supported Node line: dense positions after an injected failure, fence refusal after a takeover, intent uniqueness, header order, chain verification and tamper detection, crypto-erasure, no reference to an uncommitted blob after a takeover, and idempotent retry (server tier). · fixture-verified · C0 (memory, SQLite), C1 (Postgres) · F2, F12, F20
- REQ-RUN-208 — Digests used by the ledger and by other parts are SHA-256 over RFC 8785 (JCS) canonical JSON of I-JSON values (or over raw bytes), written `sha256:<lowercase hex>`; integers above 2^53 − 1 and non-finite numbers are encoded as strings before hashing; digests of captured content are `hmac-sha256:` under the erasure scope's MAC key. · fixture-verified · C0 · F13, F14
- REQ-RUN-209 — The physical event row stores only per-event fields: run-constant fields (conversation id, principal, correlate keys, participant class) live on the run row, durability and retention in the kind registry, and producer identity in a producer table; readers present the full logical envelope. · engineered · C0 · F6
- REQ-RUN-210 — Event bodies carry metadata only, within a per-kind cap (default 16 KiB); captured content (inputs, request bodies, responses, reasoning text and continuation data, tool arguments and outputs, command lines, paths, file contents, error bodies) is always stored in the content store and referenced, whatever its size; an append with captured content inline is refused `content_inline`. · fixture-verified · C0 · F8, F13
- REQ-RUN-211 — Each kind's registry entry declares its owner, schema versions, durability, retention class, content slots, body cap and tier; ephemeral kinds can only be published on P-live, and appending one is refused `ephemeral_kind`. · engineered · C0 · F11, F18
- REQ-RUN-212 — Directives are carried in the payload of the event that executes them, with no `kernel.directive.issued` kind; every directive the strategy decides has exactly one executing event, including `compact` (on `context.compaction.recorded`), `exec_code` (on `effects.effect.intended`) and a directive refused by the guard (on the terminal lifecycle event). · fixture-verified · C0 · F11
- REQ-RUN-213 — The C0 taxonomy is R1's families 1–7, 9, 11, 14 (score kinds), 15 (redaction and erasure, in the system stream) and 16, plus the control family (`kernel.*`, K1) and `compose.plan.bound` (K7); families 8, 10, 12 and 13 and the other composition, measurement and maintenance kinds start at C1. · engineered · C0 · F1, F11
- REQ-RUN-214 — Maintenance facts (retention, redaction, erasure, projection rebuilds, composition swaps) are appended to a store-wide system stream that is itself fenced and hash-chained, never to a closed run; the terminal lifecycle event is the last event of its run, and later appends are refused `closed`. · fixture-verified · C0 · F13, F16
- REQ-RUN-215 — A hand-rolled loop appends standard kinds when its facts match their schemas and `_<owner>.<noun>.<verb>` kinds otherwise, where `<owner>` is an npm scope without `@` or a reverse-DNS name; the ledger stores, chains, retains and exports `_` kinds opaquely. · fixture-verified · C0 · F15
- REQ-RUN-216 — The envelope's `producer` carries the part, the K7 component instance id when the producer is a composed component, its version and any participant reference. · engineered · C0 · F15
- REQ-RUN-217 — A writer whose append acknowledgement was lost retries with the same `commitId`, and the store acknowledges a retry whose `commitId` equals the run's last commit without writing. · fixture-verified · C1 · F2
- REQ-RUN-218 — Request bodies are stored as ordered message-level chunks plus a manifest under the conversation's erasure scope; the request digest recorded on `model.call.requested` is the manifest's digest; a body rebuilt from its manifest is byte-identical to the rendered request. · fixture-verified · C0 · F7
- REQ-RUN-219 — A writer skips re-sending a blob only when the blob's digest was confirmed by a committed append; digests of a refused or failed group are discarded with it, and a writer that takes over a run starts from the committed set. · fixture-verified · C0 · F12

**Content store and data governance**
- REQ-RUN-220 — Captured content is encrypted with AES-256-GCM under its erasure scope's data key before it reaches any store, from its first write; plaintext captured content is never stored (subject to the operator's ruling on open question 1). · fixture-verified · C0 · F8, F13
- REQ-RUN-221 — The default erasure scope is the conversation, and child runs inherit it; datasets and exports that copy content are their own scopes with provenance links to the source scope; principal keys wrap conversation keys from C1. · engineered · C0 (conversation), C1 (principal, dataset, export) · F13
- REQ-RUN-222 — Scope keys live in a keystore outside the ledger store and outside every sandbox profile; `erase(scope)` destroys the keys, deletes reachable ciphertext, records `ledger.erasure.applied` in the system stream and fans out to scopes copied from it; afterwards every content reference of the scope reads `erased`, the run's chain still verifies and its metadata projections still rebuild. · fixture-verified · C0 · F13
- REQ-RUN-223 — Each kind's content slots are a closed list in its registry entry; error bodies, command lines, paths, arguments and outputs are content, and the conformance kit fails a kind whose metadata body carries such a field. · fixture-verified · C0 · F18
- REQ-RUN-224 — Structural artifacts (plans, definitions, profiles, price and capability tables, dataset versions) use plain `sha256` addresses and are not encrypted per scope; an artifact whose class is unknown is treated as captured content. · engineered · C0 · F13
- REQ-RUN-225 — Post-capture redaction appends `ledger.redaction.applied` to the system stream and deletes the target's ciphertext; reads of the old reference return `redacted` with the replacement reference; the run's events and chain are unchanged. · fixture-verified · C0 · F13, F16
- REQ-RUN-226 — A capture-time redactor seam runs over content before it is written (credential patterns at C0, configurable PII detectors at C1) and records a loss entry for each replacement without storing the original. · fixture-verified · C0 (credentials), C1 (PII) · F19
- REQ-RUN-227 — Every export (OTel spans, datasets, bundles, dumps) runs through an export profile whose default includes no captured content; included content passes the profile's redactors; the export carries a loss report naming every dropped or redacted field and is recorded with its destination in the provenance index. · fixture-verified · C0 (no content by default), C1 (profiles and provenance) · F13, F19
- REQ-RUN-228 — Retention is enforced by a maintenance job that only expires content or whole closed runs, recording each operation with the run's final position and head hash in the system stream; pruning inside a run happens only through a snapshot that records its chain anchor. · fixture-verified · C1 · F16
- REQ-RUN-229 — Reasoning continuation data is content in the conversation scope with retention class `replay`, kept while its run or conversation can still continue. · engineered · C0 · F13

**Tamper evidence**
- REQ-RUN-230 — Each run is hash-chained: every event stores `sha256(prev ‖ JCS(record))` over the envelope fields of the run's spec version and its metadata body (artifact references included, content bytes excluded); `verify` recomputes the chain from the start or from a recorded anchor and reports the first bad position; the live C0 leg verifies its chain at run end. · fixture-verified · C0 · F8, F16
- REQ-RUN-231 — At run close and on every export the store emits a DSSE-signed head statement `{ runId, seq, headHash, at }`; E4 bundles carry it. · fixture-verified · C1 · F16
- REQ-RUN-232 — Cross-run Merkle consistency proofs and archive-tier object lock are C2 options, adopted only on a recorded team-server need. · engineered · C2 · F16

**Projections and ordering**
- REQ-RUN-240 — The ledger guarantees order only within a run; projectors and other cross-run consumers keep per-run cursors and upsert idempotently, keyed by run (and step or trial) and applied position, ignoring an update with an older position. · fixture-verified · C0 · F10, F17
- REQ-RUN-241 — P-live delivers an event only after its commit returns (in-process callback on SQLite; a `NOTIFY` wake-up followed by a cursor read on Postgres) and delivers ephemeral deltas tagged with the committed position they follow. · fixture-verified · C0 (in-process), C1 (Postgres) · F17
- REQ-RUN-242 — P-replay, P-transcript and P-search ship at C0; P-audit, P-eval wide rows and P-span ship at C1; each declares its sources, dropped fields and maximum lag, and a rebuild from empty equals the incrementally maintained projection. · fixture-verified · C0 / C1 · F10

**Storage tiers and targets**
- REQ-RUN-245 — Storage tiers: memory (tests) and embedded SQLite through `node:sqlite` (single host; one database file plus a separate keystore) at C0; Postgres 16 or later, with an S3-compatible object store above a blob-size threshold, at C1 for the self-host server; columnar export and archive (Parquet, ClickHouse, object lock) through adapters at C2. All tiers share one logical schema and one conformance suite. · fixture-verified · C0 / C1 / C2 · F4, F9
- REQ-RUN-246 — Several local processes may write one SQLite store, serialized by the database with a bounded busy timeout; the documented limit is SQLite's single writer and the measured tail latency it causes (F9), and sustained multi-writer load is the server tier's job. · fixture-verified · C0 · F9
- REQ-RUN-247 — JSONL is an export and interchange format for runs (with head hashes and loss reports), not a store tier. · engineered · C0 · F5
- REQ-RUN-248 — Default per-run budgets (R1 REQ-RUN-107), pending T3: warn at 10,000 events and stop or roll over at 50,000; warn at 8 MiB of metadata rows and stop at 32 MiB; warn at 128 MiB of stored content and stop at 512 MiB. · fixture-verified · C1 · F4, F6
- REQ-RUN-249 — Append overhead is a non-functional target measured by L7's regression benchmark on the R2 workload: on the SQLite tier with `synchronous=FULL`, commit-group latency p50 ≤ 1 ms and p99 ≤ 5 ms; on a local Postgres server with `synchronous_commit=on`, p50 ≤ 2 ms and p99 ≤ 10 ms; replay of a 200-step run ≤ 50 ms. · fixture-verified · C0 (SQLite), C1 (Postgres) · F4, F10

## Proposed register entries

CSV fragments for the coordinator to merge; header rows match the register files.

**sources.csv**
```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-R2-001,https://www.rfc-editor.org/rfc/rfc8785.txt,RFC 8785 JSON Canonicalization Scheme (JCS),RFC Editor (Independent Submission),2026-10-22T20:45:07Z,RFC 8785 (June 2020); sha256 prefix 63d52294eb0e3f00,specification,"Informational, not standards track; test vectors not run against the spike canonicalizer"
SRC-R2-002,https://www.rfc-editor.org/rfc/rfc9562.txt,RFC 9562 Universally Unique IDentifiers (UUIDs),IETF,2026-10-22T20:45:08Z,RFC 9562 (Standards Track); sha256 prefix 041870106b8701d9,specification,"Sections 2.1, 5.7 and 6.2 read"
SRC-R2-003,https://www.rfc-editor.org/rfc/rfc9162.txt,RFC 9162 Certificate Transparency Version 2.0,IETF,2026-10-22T20:45:09Z,RFC 9162 (Experimental); sha256 prefix a0e432ce7580c99f,specification,"Read for the Merkle append-only and consistency-proof mechanism only; not adopted at C0/C1"
SRC-R2-004,https://www.sqlite.org/pragma.html,SQLite PRAGMA statements (synchronous; fullfsync; checkpoint_fullfsync),SQLite,2026-10-22T20:45:09Z,page as fetched; sha256 prefix af75d7d7ab00c29e,official-docs,"Durability statements are SQLite's own; not power-loss tested"
SRC-R2-005,https://www.sqlite.org/wal.html,Write-Ahead Logging,SQLite,2026-10-22T20:45:09Z,page as fetched; sha256 prefix f3467b530b883d4a,official-docs,"Single-writer and same-host statements read"
SRC-R2-006,https://www.postgresql.org/docs/16/runtime-config-wal.html,PostgreSQL 16 Write Ahead Log settings (fsync; synchronous_commit),PostgreSQL Global Development Group,2026-10-22T20:45:10Z,PostgreSQL 16 docs; sha256 prefix a8dffd68075e2497,official-docs,"Local (no standby) semantics only"
SRC-R2-007,https://www.postgresql.org/docs/16/sql-notify.html,PostgreSQL 16 NOTIFY,PostgreSQL Global Development Group,2026-10-22T20:45:11Z,PostgreSQL 16 docs; sha256 prefix 6b96dc90dae87a7b,official-docs,"Delivery semantics read; notify lag not measured (OBS-R2-003)"
SRC-R2-008,https://raw.githubusercontent.com/nodejs/node/v26.12.1/doc/api/sqlite.md,node:sqlite docs at v26.12.1,Node.js project,2026-10-22T20:45:12Z,nodejs/node tag v26.12.1; sha256 prefix 6de973b545ead05f,official-docs,"Stability line and history read (OBS-L1-003 partial readout)"
SRC-R2-009,https://raw.githubusercontent.com/nodejs/node/v24.22.1/doc/api/sqlite.md,node:sqlite docs at v24.22.1,Node.js project,2026-10-22T20:45:12Z,nodejs/node tag v24.22.1; sha256 prefix e42f138c42d50591,official-docs,"Stability line read"
SRC-R2-010,https://raw.githubusercontent.com/nodejs/node/v26.12.1/doc/api/single-executable-applications.md,Single executable applications docs at v26.12.1,Node.js project,2026-10-22T20:45:12Z,nodejs/node tag v26.12.1; sha256 prefix c1d178001792cad0,official-docs,"Stability line read only"
SRC-R2-011,https://raw.githubusercontent.com/nodejs/node/v26.12.1/doc/changelogs/CHANGELOG_V26.md,Node.js v26 changelog at v26.12.1,Node.js project,2026-10-22T20:45:13Z,nodejs/node tag v26.12.1; sha256 prefix 5d77ee1f21003772,official-docs,"Only the 26.12.1 section read"
SRC-R2-012,https://nodejs.org/dist/index.json,Node.js release index,Node.js project,2026-10-22T20:42:19Z,index as fetched; sha256 prefix 6c56f52ff7be0efb,official-docs,"Used for release dates and the floor check"
SRC-R2-013,https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-88r2.pdf,NIST SP 800-88 Rev. 2 Guidelines for Media Sanitization,NIST,2026-10-22T20:45:55Z,SP 800-88r2 (September 2025); sha256 prefix 39bb805c72723ed7; CSRC page https://csrc.nist.gov/pubs/sp/800/88/r2/final fetched 2026-10-22T20:45:35Z,official-docs,"Sections 3.2-3.2.3 and the glossary read; a federal media-sanitization guideline applied by analogy to application-level keys"
SRC-R2-014,https://docs.temporal.io/production-deployment/data-encryption,Codecs and Encryption,Temporal,2026-10-22T20:45:37Z,undated page; sha256 prefix 8bc6870b1d170832,official-docs,"Docs only; Temporal code not read in this unit"
SRC-R2-015,https://docs.temporal.io/payload-codec,Payload Codec,Temporal,2026-10-22T20:45:37Z,undated page; sha256 prefix 79a08bc163f8624f,official-docs,"Docs only"
SRC-R2-016,https://langfuse.com/docs/observability/features/masking,Masking sensitive LLM data,Langfuse,2026-10-22T20:45:37Z,undated page; sha256 prefix aeab7c64fe586c68,official-docs,"Vendor docs; masking hooks not exercised"
SRC-R2-017,https://raw.githubusercontent.com/secure-systems-lab/dsse/master/protocol.md,DSSE protocol,Secure Systems Lab,2026-10-22T20:45:38Z,default branch (not pinned); sha256 prefix 6c0d965475162230,specification,"Default branch, not a tag; signing not implemented in the spike"
SRC-R2-018,https://developer.apple.com/library/archive/documentation/System/Conceptual/ManPages_iPhoneOS/man2/fsync.2.html,fsync(2) man page (archived),Apple,2026-10-22T21:18:05Z,archived undated page; sha256 prefix 6f2812ad0289bff5,official-docs,"Archived iPhoneOS man page; current macOS man page not read"
SRC-R2-019,https://nodejs.org/dist/v26.12.0/node-v26.12.0-linux-x64.tar.xz,Node.js v26.12.0 Linux x64 release archive (spike runtime),Node.js project,2026-10-22T20:42:44Z,node@v26.12.0; archive sha256 fd47865ecd6391ebb431fc815e01b9135bf83ded5cf373247e9331e196b7aded (matches SHASUMS256.txt),version-pin,"Bundles SQLite 3.54.0; installed under ~/heniochos-audits/_tools/R2"
SRC-R2-020,https://nodejs.org/dist/v24.22.0/node-v24.22.0-linux-x64.tar.xz,Node.js v24.22.0 Linux x64 release archive (spike runtime),Node.js project,2026-10-22T20:42:44Z,node@v24.22.0; archive sha256 cc2f601cee82d9a5a233302fe307abc600727035fd7d2c3a3571755989e95008 (matches SHASUMS256.txt),version-pin,"Bundles SQLite 3.53.4"
SRC-R2-021,npm:pg@8.23.1,pg (node-postgres) 8.23.1,npm (brianc/node-postgres),2026-10-22T21:00:46Z,pg@8.23.1 dist.shasum e4848051a04aa2f968fd5671d075f89e5e7918b9; published 2026-09-30,version-pin,"Installed with npm install --before=2026-10-15T00:00:00Z; 14 packages; library code not audited"
SRC-R2-022,/usr/lib/postgresql/16/bin/postgres,PostgreSQL 16.15 server (Ubuntu package),PostgreSQL Global Development Group / Ubuntu,2026-10-22T21:00:56Z,16.15-0ubuntu0.24.04.1,version-pin,"Preinstalled on the VM; throwaway cluster on 127.0.0.1:55432 with default settings"
```

**findings.csv**
```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-R2-001,R2,major,"Run-start identity and order: a run's first commit group is its atomic header: ledger.run.created at seq 1, compose.plan.bound at seq 2 when a plan exists (plan digest, definition digest or sdk-built, binding digests incl. price table and capability snapshot), kernel.strategy.bound for native kernel runs, then ledger.run.started or the terminal refusal; K1's definitionHash moves to compose.plan.bound as definitionDigest",open,"F1; resolves FND-K7-017 (K1 §7.1 order and K7 §3.5 plan binding reconciled; ownership kept per REQ-ARCH-121)","U1 (contracts); E2 (cells keyed by planDigest plus effectiveEnvelope); coordinator (FND-K7-017 disposition; annotate K1 and K7)",docs/design/R2_ledger_design.md
FND-R2-002,R2,major,"Append is a compare-and-set on (fence, expected head) inside the commit transaction; on SQLite and Postgres it kept positions gap-free after an injected failure, refused a superseded writer and a duplicate intent with no row change, and let the new fence holder continue",open,"F2 (mechanism checks on both SQL stores)",R3; L7 (per-store conformance suite),docs/design/R2_artifacts/spike-ledger-store-bench.md
FND-R2-003,R2,major,"Durable before visible needs SQLite WAL with synchronous=FULL (NORMAL can lose committed transactions on OS crash or power loss) plus fullfsync=ON on macOS, and Postgres synchronous_commit=on; L1's macOS FULL commit rate is consistent with commits that never wait for a drive flush",open,"F3, F21 (SQLite, Postgres and Apple docs; derivation over L1 F3)",L5; L7 (macOS leg); X3; coordinator (annotate L1 F3 reading),docs/design/R2_ledger_design.md
FND-R2-004,R2,major,"Measured write path for a 200-step run (2,412 events, 887 commit groups): SQLite FULL p50 629 us, p99 3.9 ms, 1,317 groups/s (3.4 ms per model step); Postgres p50 1.44 ms, p99 4.1 ms, 634 groups/s (7.0 ms per step); 0.05-1.6 % of model latency",open,"F4 (N = 5 on one Linux VM)",X3 (non-functional targets; thesis T1); L7 (regression benchmark),docs/design/R2_artifacts/spike-ledger-store-bench.md
FND-R2-005,R2,minor,"One commit per group of events between external actions is 1.7-2.2x faster per run than one commit per event; a JSONL file arm at the same durability is slower than SQLite and has no atomic fence, so JSONL is an interchange format, not a store tier",open,F5,R3 (effect groups); L7,docs/design/R2_artifacts/spike-ledger-store-bench.md
FND-R2-006,R2,major,"OBS-R1-001 answered: R1's §5.3 envelope stored as JSON costs 3.3x the row bytes and 4x the disk per event of a normalized row (1,534 vs 384 B on SQLite) and slows replay 54 %, with commit latency inside the run-to-run spread; the minimal envelope uses more disk than the normalized row; the physical row is normalized and readers see the full logical envelope",open,F6 (N = 5; SQLite and Postgres),U1 (contracts: logical envelope); X1 (vocabulary),docs/design/R2_artifacts/spike-ledger-store-bench.md
FND-R2-007,R2,major,"Whole request bodies per model call cost about 11x the stored content of message-level chunks and triple commit p99; request bodies are chunks plus a manifest, and the request digest is the manifest digest",open,"F7; answers K4 open question 4",K2 (segment rendering and classes); T3; coordinator (annotate K4 AC-K4-5 digest definition),docs/design/R2_artifacts/spike-ledger-store-bench.md
FND-R2-008,R2,minor,"Encryption with keyed digests and the per-event hash chain add about 0.1 ms per commit group (under 0.1 % of model latency per step) but encryption costs 35 % of bulk-import throughput on SQLite",open,F8,operator (proposed §Q on default encryption); E5 (bulk import); X3,docs/design/R2_artifacts/spike-ledger-store-bench.md
FND-R2-009,R2,minor,"SQLite is a single-writer store: four local writers gained no throughput and paid 35-57 ms at p99; Postgres reached 3.0x one writer's throughput with four",open,"F9",L5; U4,docs/design/R2_artifacts/spike-ledger-store-bench.md
FND-R2-010,R2,info,"Reads are micro- to milliseconds (replay of a 2,412-event run 14.6 ms SQLite / 20.5 ms Postgres; tail 78 / 285 us; content read 39 / 217 us) and a projection rebuild over 24,000 events takes 150-173 ms",open,F10,L7; T1; E5,docs/design/R2_artifacts/spike-ledger-store-bench.md
FND-R2-011,R2,major,"Directives stay in executing events' payloads (K1 REQ-KRN-130 final form): a model step writes 6 durable events (about 3.2 KB) and a tool call 5 (about 1.4 KB); kernel.directive.issued would add one event per directive (+18 %) and nothing a replay check needs, given the rule that every directive has exactly one executing event (compact, exec_code and guard refusals mapped); K1's control family and three budget kinds accepted",open,"F11; answers K1 open question 1 and OBS-K1-003",K2 (compact); K3 (exec_code); U1; coordinator (annotate K1 §7.1),docs/design/R2_ledger_design.md
FND-R2-012,R2,minor,"A producer-side blob deduplication cache must trust only digests confirmed by a committed append: in the spike a writer that took over a run referenced a blob from the superseded writer's refused group",open,"F12 (defect observed and fixed in the spike)",L7 (conformance case); R3,docs/design/R2_ledger_design.md
FND-R2-013,R2,major,"Crypto-erasure is compatible with an append-only, hash-chained ledger only if captured content never enters the chained record, is encrypted from its first write under a per-scope key and is referenced by a keyed digest (NIST SP 800-88r2 §3.2.2 pre-condition); measured on SQLite and Postgres: all content reads erased, chain and metadata projections intact",open,"F13; OL-125; corrects R1 §5.3 inline payloads for captured content",L6 (legal sufficiency; retention defaults); S4 (keystore); E5 (dataset scopes); T1 (export),docs/design/R2_ledger_design.md
FND-R2-014,R2,minor,"Digest primitive: SHA-256 over RFC 8785 (JCS) canonical JSON of I-JSON values, written sha256:<hex>; JCS is an Informational RFC; integers above 2^53-1 must be strings",open,"F14; answers K7 open question 10(b)",U1; E1 (dataset digests); L7 (JCS test vectors),docs/design/R2_ledger_design.md
FND-R2-015,R2,minor,"Identity: (runId, seq) with UUIDv7 run and conversation ids and run-local turn, step and effect ordinals; no in-run branches (replaces the second sentence of R1 REQ-RUN-112); provider ids never join keys",open,F15,R4 (forks); K2 (rewinds as context edits); coordinator (annotate REQ-RUN-112),docs/design/R2_ledger_design.md
FND-R2-016,R2,minor,"Tamper evidence: per-run hash chain at C0 (integrity, survives erasure; tamper detected at the right position); DSSE-signed head statements at C1; Merkle consistency proofs and object lock only at C2 on a recorded need",open,"F16; resolves R1 open question 3",E4 (signed heads in bundles); X3,docs/design/R2_ledger_design.md
FND-R2-017,R2,minor,"The ledger orders only within a run; cross-run consumers keep per-run cursors because a store-wide sequence skips events under concurrent commits; Postgres NOTIFY delivers only on commit and fits durable before visible",open,F17,U4; T1; E5,docs/design/R2_ledger_design.md
FND-R2-018,R2,info,"Temporal encrypts payloads client-side but leaves failure messages and stack traces unencoded by default; Heniochos classifies error bodies, command lines and outputs as content per kind",open,F18,S4; U1,docs/design/R2_ledger_design.md
FND-R2-019,R2,info,"Trace-side redaction happens before data leaves the application and per exporter (Langfuse masking); Heniochos exports default to no captured content and carry loss reports",open,F19,T1,docs/design/R2_ledger_design.md
FND-R2-020,R2,info,"OBS-L1-003 partial readout: node:sqlite still Stability 1.2 and SEA 1.1 at v26.12.1 and v24.22.1; v26.12.1 changed neither; the R2 workload ran unchanged on Node 22, 24 and 26",open,F20,X3 (runtime ADR refresh condition b),docs/design/R2_ledger_design.md
FND-R2-021,R2,major,"Thesis H1 verdict: supported in its projection form; one fenced, chained write path served durability, audit, replay and evals and feeds tracing through a projection at 0.05-1.6 % of model latency; the strong single-store reading stays contradicted (R1 F21)",open,"F22 (measured mechanisms; span export and cross-run analytics not measured)",X3 (thesis T1); T1 (OBS-R1-002),docs/design/R2_ledger_design.md
FND-R2-022,R2,minor,"T9 for the ledger layer: supported (node:sqlite ships with Node, pg has no native addon, node:crypto covers hashing and encryption); overall T9 stays weakened for sandbox enforcement and PTY",open,F23,X3,docs/design/R2_ledger_design.md
FND-R2-023,R2,note,"Operator decision proposed: encrypt captured run content by default from C0 (recommended), because data once stored in plaintext can never be crypto-erased",open,"Open question 1; F8, F13",operator (proposed §Q row),docs/design/R2_ledger_design.md
FND-R2-024,R2,note,"R2 decisions that amend proposals in frozen notes: K1 definitionHash moves to compose.plan.bound (D8); K1's directive mapping gains compact, exec_code and guard refusals; K4's request digest is the manifest digest; R1 REQ-RUN-112's in-run branches and R1 §5.3's id, parentId, hlc and inline payload are replaced; A3 and K1's bigint positions become numbers (D1-D12)",open,"§8.5 deviation record (REQ-RUN-115)",coordinator (annotations on K1 and K4; REQ-RUN-112 disposition at synthesis); U1,docs/design/R2_ledger_design.md
```

**observation-obligations.csv** (five new rows, then superseding rows for the three obligations R2 owned)
```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-R2-001,"At ledger scale (at least 1,000,000 events and 500 runs per store), do commit-group p99 and replay latency still meet REQ-RUN-249 on SQLite (WAL checkpoints, file growth) and Postgres (autovacuum, index growth)?",L7,L7 benchmark design,"measured-spike or CI benchmark sheet on the R2 workload, N >= 5 per condition, warm-up discarded",REQ-RUN-249 confirmation; X3 non-functional targets,L7 note,open
OBS-R2-002,"What do SQLite commit groups cost on macOS with fullfsync=ON (and off) and on Windows NTFS, on the R2 workload?",L7,L7 (or S1r1's runner if its contract allows),"measured-spike sheet on macOS arm64 and Windows x64, N >= 5, with the pragmas recorded",REQ-RUN-205 cost on macOS; per-OS REQ-RUN-249 targets,L7 note,open
OBS-R2-003,"What is the cross-process live-delivery latency (Postgres NOTIFY wake-up plus cursor read; SQLite data_version polling by a second local process), p50 and p99?",U4,U4 spike,"measured-spike sheet, N >= 5, committed-to-delivered latency",REQ-RUN-241 at C1,U4 note,open
OBS-R2-004,"For the server tier, which blob-size threshold between Postgres bytea and an S3-compatible object store keeps commit p99 within REQ-RUN-249, and what does upload-before-commit plus orphan collection cost?",L5,L5 (with U4),"measured-spike sheet against a local S3-compatible store, N >= 5",REQ-RUN-245 threshold at C1,L5 note,open
OBS-R2-005,"On the first recorded live C0 kernel run, are events and bytes per model step and per tool call within 25 % of R2's synthetic figures (6 events and about 3.2 KB per step; 5 events and about 1.4 KB per tool call)?",L7,AC-K1-4 live leg,"local measurement over the recorded ledger of the live leg (per-kind counts and row bytes)",confirmation of REQ-RUN-212 and REQ-RUN-248 defaults,L7 note,open
OBS-R1-001,"What append latency (p50 and p99) and bytes per event does the full §5.3 envelope cost versus a minimal envelope, on embedded SQLite and on Postgres, for a 200-step coding run with realistic payload sizes and artifact offload? (superseding row: satisfied by R2 F4 and F6)",R2,R2 spike,"measured-spike sheet docs/design/R2_artifacts/spike-ledger-store-bench.md (design unit, so beside the R2 design note rather than under docs/research/), N = 5 per condition, warm-up discarded",X3 thesis T1 verdict; REQ-RUN-107 defaults,docs/design/R2_ledger_design.md F6 and §9,"satisfied (R2 F4, F6: full envelope 1,534 vs normalized 384 vs minimal 464 B/event on disk on SQLite; commit p50 679 vs 629 vs 585 us; Postgres 1,492 vs 439 vs 485 B/event)"
OBS-L1-003,"Has node:sqlite (and Node SEA) reached Stability 2 on an LTS line, and did any API change since v26.12.0 affect the ledger store or the single-binary path? (superseding row: partial readout by R2 F20; carried to X3)",X3,"Node v26 LTS promotion (2026-10-28), then each LTS promotion","Node docs at the new LTS tag (sqlite.md and single-executable-applications.md stability lines and changes); R2 F20 partial readout at v26.12.1 and v24.22.1 (still 1.2 and 1.1; no sqlite or SEA change in v26.12.1)",REQ-PLAT-102; REQ-PLAT-111,X3 runtime ADR refresh or L1 addendum,carried
OBS-K1-003,"What is the durable write volume per model step and per tool call for the kernel and budget kinds, and does carrying directives in executing events' payloads suffice for replay checks? (superseding row: satisfied by R2 F11; live-run confirmation moved to OBS-R2-005)",R2,R2 envelope measurement,"Local measurement of events and bytes per step on K1-shaped runs recorded in SQLite and Postgres; comparison against a variant with kernel.directive.issued; directive replay mechanism check",Final form of REQ-KRN-130,docs/design/R2_ledger_design.md F11 and §8.2,"satisfied (R2 F11: 4 kernel + 2 budget events, 3,159 B per step; 5 events, 1,415 B per tool call; directive kind +445 events (+18 %); payload replay check 41/41 and mutation detected; REQ-RUN-212 is REQ-KRN-130's final form)"
```

**resource-log.csv**
```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
R2,elapsed_minutes,66,,actual,"R2 worker wall clock from brief read 2026-10-22T20:38:59Z to final checks 2026-10-22T21:44:38Z per docs/planning/work/R2/progress.md: input reads 20:39-20:45Z, web fetches 20:42-20:46Z and 21:18Z, spike build and checks 20:48-21:04Z, full spike run 21:04:29Z-21:33:44Z (29 conditions x 6, written in parallel with the note), note and sheet to the end; no subagents",2026-10-22T21:44:38Z
R2,inference_usd,,USD,not-measured,"R2 worker session; host model inference not metered; blank is unknown, never zero; no paid API calls",2026-10-22T21:44:38Z
R2,other_usd,0,USD,actual,"R2 spike ledger-store-bench: local only (Linux VM); Node release archives, one npm package tree and the preinstalled PostgreSQL 16; no paid calls or services; cost 0 local",2026-10-22T21:33:44Z
```
