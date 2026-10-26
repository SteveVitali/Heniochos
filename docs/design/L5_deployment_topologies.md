# L5 — Deployment topologies and packaging

**Stream:** L · **Kind:** design
**Researched:** 2026-10-26
**Author:** GPT-6 Astra xhigh · session 01a17961-2c57-7ab1-9432-51199d4c559c · /root/l5_recovery
**Ledger rows covered:** L5
**Allocated REQ range:** REQ-PLAT-300 … REQ-PLAT-399
**Pins:** Accepted-note contracts reread at the anchors in §1; `pg@8.16.3` sha1 `160741d0b44fdf64680e45374b06d632e86c99fd`; `s3rver@3.7.1` sha1 `aa4ef573969f944d4fdfb0ddf28ccd7e980f9673`; container image IDs and full lock digest in `L5_artifacts/spike-blob-threshold.md`. No new repository code pin.
**Confidence overall:** medium — topology contracts follow accepted designs and operator directions; no Heniochos deployment exists, and several platform/backend live legs remain open.

## 1. Decision, scope and evidence boundary

**Q-5 holds with a packaging qualification:** spec 1 provides a C0 local CLI/SDK composition and a C1 single-host team server. A standalone Node SEA executable is an optional C1 delivery artifact, not the C0 installation prerequisite and not a promise that the runtime is one process. Custody, egress and enforcement retain their process boundaries. Cloud deployment templates stay C4; hosted SaaS remains out of scope. Q-14's owner-only local mode and team-local identities are sufficient for these topologies. O5 still ratifies the hypotheses (OL-025, OL-085, OL-108).

This unit owns deployment composition, physical placement, lifecycle and operational verification. It does not redesign the ledger, identity policy, sandbox or durable engine. All interfaces below are proposed pseudo-signatures, not product code. A live-verification **path** is an acceptance recipe, not evidence that the future product passed it.

Fresh source reads are logged in `docs/planning/work/L5/progress.md`. Accepted inputs: L1 §§2–5/7–9 and its packaging sheet §7.5; R2 F3/F9/F21, §§4–7 and open question 8; S2 §§6–8/11; U4 §§4–6 and open questions 5/9; S4 §5 and open question 13; R4 §8.6 and open question 19; K4 §6/open question 11; R6 F6/F9/F24, §§3.1/4.1/5.7–5.8/open question 7; S6 §3.4/3.8/open question 3; P12 §9.2/open question 7. These are prior-program evidence, not new re-verification of their upstream code. The complete current decisions Q-5, Q-14, Q-20/21, Q-41/42, Q-46/47/48 and Q-52/53 govern this proposal.

## 2. Findings

### F1 — Local-first describes the installation and ownership model, not one process

**Claim:** The smallest compliant deployment is a Node LTS application plus custody/egress and OS enforcement, with optional SEA packaging from the same runtime at C1.
**Status:** VERIFIED as a design derivation; product behavior not implemented
**Evidence class:** derivation; prior-program
**Evidence:** L1 §§2–5/7–9 and `docs/research/L1_artifacts/spike-runtime-toolchain.md` §7.5 (working ad-hoc-signed SEA, Bun and Deno executables; no public signing test); Q-46 selects Node LTS, Q-41 requires enforcement, S4 §5.1 separates custody. Combining an executable with protected helpers does not remove the helper boundary. Bundling another runtime solely for binary size would add a second reference behavior without removing those processes.
**Retrieved:** fresh read window 2026-10-26T18:03:08Z–2026-10-26T18:05:31Z
**Counter-evidence:** L1 measured Bun's smaller executable and faster startup; SEA is active-development technology and its packaging feature set differs across Node LTS lines. A real application and public signing were not measured.
**Implication for the spec:** C0 ships compiled JS and declarations with a supported Node LTS prerequisite; C1 adds signed SEA release archives containing separate helpers and notices. No Bun-compiled or Deno-compiled first-party binary is selected.
**Outline delta:** CORRECTS OL-085's single-binary interpretation; CONFIRMS OL-025 and OL-108.

### F2 — Storage topology must preserve the same durability contract

**Claim:** One local engine serializes writes to a same-host SQLite WAL store, while the C1 team engine uses Postgres and an object-store seam without weakening durable-before-visible.
**Status:** VERIFIED as a design derivation; platform costs remain bounded by the cited measurements
**Evidence class:** derivation; prior-program
**Evidence:** R2 F3/F9/F21 and §§4–7; U4 §5.6 already selects one local writer and one team engine at C1. Proposed reasoning: a failed durable write cannot precede an effect dispatch safely, so a topology may reject work or queue it but cannot trade durability for latency silently.
**Retrieved:** accepted-note read window 2026-10-26T18:03:08Z–2026-10-26T18:05:31Z
**Counter-evidence:** R2's one-process SQLite queue was a proposed optimization, not measured; an S3 API alone says nothing about a particular backend's durability. This host's fixture does not establish the REQ-RUN-249 target.
**Implication for the spec:** Read back SQLite WAL/FULL plus macOS fullfsync and Postgres fsync/synchronous_commit settings; refuse a claimed durable tier when unsupported. Keep object upload and SQL commit separately measured and include both in user-visible append latency.
**Outline delta:** EXTENDS OL-085 with physical storage and refusal rules.

### F3 — The local blob fixture cannot select a production threshold

**Claim:** A PostgreSQL/S3 fixture can exercise upload-before-commit and orphan collection, but cannot close the durable-backend threshold obligation when the object write path has no fsync and target latency is not established.
**Status:** PARTIALLY VERIFIED
**Evidence class:** measured-spike; inspected-code; derivation
**Evidence:** `L5_artifacts/spike-blob-threshold.md` (N=5 per size and placement, warmups discarded); `npm:s3rver@3.7.1:lib/stores/filesystem.js#L277-L314` opens the destination stream and writes metadata with no fsync in that path; `npm:s3rver@3.7.1:lib/middleware/authentication.js#L70-L76` accepts unsigned fixture requests. Package sha1 `aa4ef573969f944d4fdfb0ddf28ccd7e980f9673`. The upstream [README](https://raw.githubusercontent.com/jamhall/s3rver/v3.7.1/README.md) describes a development tool rather than a production server. No production component adopts it.
**Retrieved:** package artifact read window 2026-10-26T18:05:52Z–2026-10-26T18:07:24Z; measurements 2026-10-26T18:08:42Z–2026-10-26T18:10:21Z; README fetch 2026-10-26T18:27:24Z
**Counter-evidence:** A durable production backend may have different upload costs and batching; the fixture's failure probes are controlled rollback/collection tests, not power-loss or partition tests.
**Implication for the spec:** Keep R2's 1 MiB threshold as a tunable, unconfirmed starting hypothesis, and keep OBS-R2-004 open with L7. The schema and package graph must permit a different threshold without changing event identities.
**Outline delta:** EXTENDS OL-085; no new performance guarantee.

### F4 — Custody availability is a deployment readiness condition

**Claim:** A server composition must make custody healthy before admitting authenticated work and must fail closed when its verification or content-key path disappears.
**Status:** VERIFIED as a design derivation; the conflicting upstream token design remains unresolved
**Evidence class:** derivation; prior-program
**Evidence:** S4 §§5.1–5.14 stores purpose-tagged masters in custody and requires an IPC MAC operation; U4 §6.2 instead places a server secret beside custody and lets the router verify HMAC tokens. These disagree exactly as FND-S4-023 states. Q-48 independently requires captured content encryption from its first write and separate keys. A ready router with unavailable verification would otherwise accept requests on stale authority.
**Retrieved:** fresh read window 2026-10-26T18:03:08Z–2026-10-26T18:05:31Z
**Counter-evidence:** Router-local token verification would reduce per-request IPC and permit service during custody failure, but it is the conflicting design, not an implementation fallback L5 can silently choose.
**Implication for the spec:** Specify the S4-compatible lifecycle as the bounded topology proposal; X3 settles verification, X4 settles the master tier, and L6 settles identity. No plaintext-file fallback is allowed by this proposal.
**Outline delta:** EXTENDS OL-085 with lifecycle and key placement; preserves the unresolved convergence decision.

### F5 — Store identity and run identity have different lifetimes

**Claim:** A deployment restart preserves StoreId, but clone, import, tier migration and backup rollback create a new StoreId even when run positions and hash chains are preserved.
**Status:** VERIFIED as a design derivation; API additions proposed to X1
**Evidence class:** derivation; prior-program
**Evidence:** U4 §§5.3/5.7 and open question 5 define `{store,run,seq}` cursors; R2 §5.4 preserves run positions/head hashes during movement. If a restored store has fewer events but retains the old cursor namespace, a client can appear current while missing the rollback. Minting a new store identity forces `store_changed` before replay. Independently, backup rollback may delete a dispatch fact whose external effect already happened; therefore restore cannot infer safety from the absence of that fact and needs the recovery hold in §4.3. A physical file rename with the same uninterrupted store history is neither a restore nor a new store.
**Retrieved:** fresh read window 2026-10-26T18:03:08Z–2026-10-26T18:05:31Z
**Counter-evidence:** A fully proven no-loss failover to a synchronous replica can retain the logical StoreId after fencing the former service. That is the C2 same-store failover case, not backup restore or a simultaneous clone.
**Implication for the spec:** Separate `StoreId` from run ID, database host and service identity; rotate session/grant masters on restore and clone. A moved run never acquires write authority merely by arriving.
**Outline delta:** EXTENDS OL-085 with restore and migration invariants.

### F6 — Re-encrypting content does not automatically preserve immutable references

**Claim:** The accepted move/sync design needs an explicit cross-store content-identity contract because changing the scope MAC key changes keyed artifact digests embedded in immutable events.
**Status:** VERIFIED as a derivation identifying an unresolved seam
**Evidence class:** derivation; prior-program
**Evidence:** R2 §4.3 uses scope-keyed HMAC references; R2 §5.4 and U4 §5.7 preserve events/head hashes while re-encrypting for target custody; S4 §5.2 derives both DEK and MAC keys from a scope key. Let `d=HMAC(MAC_source,content)` and target choose a fresh scope key: generally `HMAC(MAC_target,content)≠d`. Rewriting the event to the new digest changes its hash, while retaining the old digest without a lookup or transferred key makes target verification fail.
**Retrieved:** fresh read window 2026-10-26T18:03:08Z–2026-10-26T18:05:31Z; derivation written with this note
**Counter-evidence:** Rewrapping the same source scope key under a target KEK preserves the MAC digest, but shares scope-key material and erasure responsibilities between stores; it is not independent target rekeying. An authenticated alias manifest is another option, but requires reader semantics and provenance not yet specified.
**Implication for the spec:** C1 permits metadata-only import with explicit content-held-elsewhere states; content-bearing cross-custody import fails with `content_identity_unresolved` until X1/X3 selects and fixtures a key-transfer or alias contract. C2 sync has the same gate. Do not advertise metadata-only as full content migration.
**Outline delta:** EXTENDS OL-085; routes a concrete contract gap without changing accepted notes.

### F7 — Offline operation needs installed evidence, not opportunistic discovery

**Claim:** Offline local-model use is a prebound endpoint plus a verified local capability/price snapshot, with no background network discovery or catalogue refresh.
**Status:** VERIFIED as a design derivation; runtime dialect behavior unverified in L5
**Evidence class:** derivation; prior-program
**Evidence:** K4 §6 rules 1–5 and open question 11; P12 §9.2 routes local runtimes into scope. A model name alone does not identify weights or capabilities, and a missing price is not zero. Therefore a reproducible offline plan must carry the snapshot and model identity that its budget/capability checks consumed.
**Retrieved:** fresh read window 2026-10-26T18:03:08Z–2026-10-26T18:05:31Z
**Counter-evidence:** Explicit loopback calls to an already installed model runtime are still network I/O; K4's wording could prohibit even runtime probes. This proposal performs no offline discovery/probes and allows only the configured inference endpoint under authority; X1 clarifies that distinction.
**Implication for the spec:** Ship a snapshot import/export seam, keep endpoint capability unknowns explicit, and retain OBS-K4-001 for real runtime × dialect conformance. No runtime/model download is performed here.
**Outline delta:** CONFIRMS OL-126; EXTENDS OL-085 with a usable offline contract.

### F8 — Trust and recovery operations live outside workload reach

**Claim:** Admission records, resume sweeps and parked-run alerts belong to the trusted deployment, with audit facts and projections preserved independently of attached clients.
**Status:** VERIFIED as a design derivation
**Evidence class:** derivation; prior-program
**Evidence:** S6 §3.4 puts admission state outside repositories and sandbox profiles; §3.8 distinguishes principal-caused admissions from run-caused loads. R4 §3.3/§8.6 requires the engine-start sweep to resume eligible suspended runs roots before children, and FND-R4-005 fixes the crash-loop parking rule. U4 §5.2 makes runs independent of sessions. A disconnected client therefore cannot be the only holder of pending or parked status.
**Retrieved:** fresh read windows 2026-10-26T18:03:08Z–2026-10-26T18:05:31Z and 2026-10-26T18:27:24Z–2026-10-26T18:29:43Z (recovery rule reread)
**Counter-evidence:** Persisting a separate mutable trust store and ledger facts would permit disagreement after a crash. §5 proposes one transactional authority record plus a rebuildable read view; X3 still decides the logical stream/projection ownership.
**Implication for the spec:** Place trust state by tier, persist notification deduplication, surface parked/suspended counts and reasons, and keep unpark an explicit recorded principal action.
**Outline delta:** EXTENDS OL-085 with operations; supports the library-of-parts posture.

### F9 — Durable engines extend the team deployment without becoming its core

**Claim:** DBOS and Temporal are optional C2 attachments to the self-host server; Restate is a later user-managed server integration with external telemetry disabled by default.
**Status:** VERIFIED as a design derivation over accepted research; no engine run here
**Evidence class:** prior-program; derivation
**Evidence:** R6 F6/F9/F24, §§3.1/4.1/5.8 and open question 7: DBOS needs Postgres and stable executor identity without Conductor; Temporal adds its service and persistence; Restate calls registered endpoints and its guide uses `DO_NOT_TRACK=1`. R6 keeps all adapters out of C0/C1 and all captured content out of engine payloads.
**Retrieved:** fresh read window 2026-10-26T18:03:08Z–2026-10-26T18:05:31Z
**Counter-evidence:** Teams with an engine already installed may find it cheaper than the native waker; that does not justify making it a local-first prerequisite. Restate server licensing is not cleared by its simple packaging.
**Implication for the spec:** Separate engine journal storage and credentials from the ledger, retain Heniochos fences, keep Conductor excluded, and gate later engine profiles on their own live conformance and licence review.
**Outline delta:** CONFIRMS OL-108 and OL-085; cloud templates remain later.

## 3. Part L5-A — deployment composition and release packaging

### 3.1 Boundary, alternatives and topology matrix

This part validates a deployment profile and starts already-defined parts in dependency order. It never implements their security decisions or introduces a private API for the reference product (Q-20/21). The supported floor is Node LTS per Q-46; the precise patch set comes from the admitted release manifest under Q-6/Q-47. L1's runtime support table is not a Heniochos sandbox support table.

| Topology | Spec/tier and round | Processes and storage | Sandbox/egress | Live-verification path; present evidence |
|---|---|---|---|---|
| Embedded SDK / local reference CLI | spec 1, C0, round 1 | caller owns engine; custody/broker child for reference composition; SQLite events/blobs and protected trust records; separate keys.db and KEK | probed local OS backend, fail closed; broker outside workload | AC-A1: fresh supported macOS and Linux install, start/kill/resume a harmless local run, deny store/KEK access; accepted subsystem evidence only, no product run |
| Local daemon with CLI/TUI/browser clients | spec 1, C1, after C0 | one engine per home; same SQLite store, custody child, bounded clients; Unix socket on macOS/Linux; authenticated loopback HTTP on Windows | same local backend; remote VM optional | AC-A2: two clients detach/reconnect without cancelling run, daemon kill/restart, cursor replay and token rotation; product path unexecuted |
| Self-host single-host team server | spec 1, C1, after C0 | one active engine, one custody/broker, Postgres, optional projector processes and S3-compatible object store for large blobs; cold standby only | native host OS backend if probes pass; remote placement for containerized control plane; outbound relay default | AC-A3: two principals, two runs, denied cross-principal content read, engine/custody/DB faults, recovery and restore; L5 storage fixture is partial only |
| CI / containerized control plane | spec 1 integration profile, C1 | same parts in operator-provided container runtime; ephemeral or explicitly persistent store; no privileged host socket | remote/VM sandbox preferred (S2 §6.2); inner OS backend only with explicit outer-host relaxation and successful probes | AC-A4: existing CI host, denied direct egress and credential reads, relay death, post-job no owned sandbox left; no CI service invoked in L5 |
| Several team engines / offline synchronization | later C2, after single-host server | shared Postgres, owner routing under fences; local SQLite stores are read-only mirrored until explicit transfer | placement-local brokers; remote compute fence required for takeover | AC-A5: two engines race ownership; partition laptop, mirror suffixes, conflict/refusal and reconciliation; path only |
| Engine-backed server | optional C2 Temporal/DBOS; C3 user-managed Restate | §7, additional engine store/journal; still one authoritative Heniochos ledger | same placement rules, engine endpoints private | AC-E1–E3; source research only, no engine started |
| Cloud templates | C4, outside spec 1 delivery | future templates must bind this same profile to operator-owned services | same enforcement and custody contracts | AC-A6: temporary account resources with existing authorization, install/restore/delete and signed inventory; not run, no account provisioned |
| Hosted SaaS | non-goal | no service operated by Heniochos | n/a | no spec-1 live promise; reconsider only at an operator scope gate |

**Alternatives.** A mandatory single-file binary is rejected by F1 and L1's active-development SEA evidence; a Postgres requirement on local users is rejected by F2 and Q-5; a SQLite team server is rejected by the measured contention in R2 F9 and U4's accepted tier boundary. A container is packaging, not proof of an inner workload sandbox (S2 §6.2). Native host and containerized team installations are both valid only when their selected enforcement path probes as supported. Bun/Deno remain C1 library conformance targets; no LGPL-embedding Bun distribution is selected, so L1's legal packaging question is not reopened here.

### 3.2 Public seams and standalone adoption

```ts
interface DeploymentProfile {
  schema: 'heniochos/deployment@1'; tier: 'local' | 'team';
  store: StoreBinding; custody: CustodyBinding; trust: TrustBinding;
  listen: 'none' | LocalSocket | AuthenticatedHttp;
  sandbox: SandboxBinding; modelBindings: EndpointBinding[];
  limits: { activeRuns: number; clientQueueBytes: number; uploadBytes: number; gcBatch: number };
}
interface DeploymentSupervisor {
  validate(profile: DeploymentProfile): Promise<DeploymentReport | DeploymentRefusal>;
  start(profile: DeploymentProfile): Promise<DeploymentHandle>;
  drain(deadline: Instant): Promise<DrainReport>;
  status(): DeploymentHealth;
}
interface DeploymentReport { releaseDigest: Digest; profileDigest: Digest; storeId: StoreId;
  roleVersions: Record<Role, Version>; enforcement: EnforcementReport; residuals: string[] }
```

The embedding application supplies public ledger/custody/sandbox bindings, or uses only `validate` to check its own process manager. It need not import the kernel, UI or reference agent. A hand-rolled loop can select SQLite plus a standalone keystore and its own scheduler; reference defaults remain in compositions. The supervisor receives typed capabilities, never raw provider keys.

### 3.3 Data, transitions, failure and security

A structural deployment report records release/profile digests, role versions, store identity and effective limits. Private paths, listener credentials, model prompts and raw errors are excluded; diagnostics containing them become encrypted content. Proposed `deployment.started`, `.draining`, `.stopped`, `.degraded` facts enter the system stream with audit retention; X1 names the exact kinds. These are operational facts, not run lifecycle substitutes.

```mermaid
stateDiagram-v2
  [*] --> validating
  validating --> refused: invalid profile or unsupported enforcement
  validating --> starting: release and configuration admitted
  starting --> ready: custody then store then engine then listener healthy
  starting --> refused: required role failed
  ready --> degraded: required dependency unavailable
  degraded --> ready: dependency revalidated and reconciliation complete
  ready --> draining: shutdown or upgrade
  degraded --> draining: operator stop
  draining --> stopped: commits drained and workloads fenced
  stopped --> [*]
```

The supervisor produces role health; the engine, CLI and operational monitor consume it. Restart never improvises a new weaker profile. A custody failure disables admissions and authenticated control; a store failure prevents new effect dispatch. Shutdown stops admission, drains committed groups, records suspended runs while possible, stops/fences workloads, zeroizes scoped buffers and closes custody last. Forced shutdown uses R4 recovery; it never fabricates a clean stop fact. The global maximum active runs, queue bytes and upload bytes are explicit startup configuration; bounded rejection is preferable to memory exhaustion. No default throughput or RAM guarantee is inferred from tiny runtime benchmarks.

### 3.4 Release artifacts and platform contract

- C0: independent npm packages with compiled JS and `.d.ts`, reference CLI package, per-platform helper artifacts and a signed release manifest. C1: optional SEA archives built and tested on each target; the archive includes the helper files and runtime/third-party notices. SEA's runtime is the same admitted LTS line as the ordinary CLI. Node 24's older packaging path and newer `--build-sea` path require distinct build recipes; neither is inferred from the other's success.
- Release installation validates the manifest, digest, platform and helper protocol before launch. Runtime/helper binaries are copied to a versioned protected installation directory, never loaded from the workspace or an environment override. The product does not silently download another runtime, compiler or helper on its first run. Adopters obtain artifacts before an offline run.
- Public binary delivery requires platform signing and, where applicable, notarization verification on a fresh target. L1's ad-hoc `codesign --verify` is insufficient evidence. L4/L7 receive this acceptance requirement; L5 signs and publishes nothing.
- Windows C0 supports the library/control-plane shape only to the extent its fixtures pass; sandboxed execution refuses with a typed platform/enforcement reason unless a supported helper/MXC path is present and probed. Full enforcement remains C1 under Q-42. For a Windows daemon, authenticated loopback HTTP is the proposed C1 local transport; no unverified Unix-socket or named-pipe ACL claim is made. A future named-pipe adapter needs its own ACL/peer tests.
- Upgrade drains or hands off runs under their pinned code/version contract (R4), backs up store metadata separately from custody roots, admits the new release, runs migrations under exclusive maintenance authority and replays projections. A failed incompatible migration leaves the service unavailable for writes; downgrade never rewrites event schemas.

**Acceptance and resources.** AC-A1–A6 require the full transcript stated in the matrix and the common checks in §8. Packaging has `engineered` profile/artifact plans, `fixture-verified` manifest and typed-refusal cases, `live-executed` per-OS install/start/fault/restore, then `public` signed artifacts and installation documentation. No layer is skipped. One engine/custody pair is the baseline; optional projector processes and remote runtimes are costed separately. C0 round 1 / C1 after it. T2 and T7 **supports**; T9 **weakens** because helpers remain native; T10 **supports** with optional packaging and adapters outside C0.

## 4. Part L5-B — storage placement, blob lifecycle and mobility

### 4.1 Binding and alternatives

Local stores use one SQLite file on a local filesystem with WAL, `synchronous=FULL`, macOS `fullfsync=ON`, read-back of effective settings, and one engine-owned write queue. Do not put SQLite WAL on a shared network filesystem. The team profile uses Postgres 16+ as admitted at release, `fsync=on`, `synchronous_commit=on`, and records all durability settings. Queryable structural metadata remains outside application content encryption and requires operator-provided storage/volume encryption and access controls (R2 §7.2); no OS default is assumed. Its one C1 engine can coexist with separate projectors; C2 adds engines under one writer fence per run. `NOTIFY` is a wakeup only; replay queries with per-run cursors are authoritative (U4 §5.6, R2 §6).

Small encrypted blobs share the SQL transaction. Large encrypted blobs use a user-configured S3-compatible backend, placed outside all workload profiles. **No object-store product is selected as a bundled default.** R2's 1 MiB starting threshold remains unconfirmed. The threshold uses stored ciphertext bytes, not a rounded plaintext estimate; encryption overhead is included. A backend must report put acknowledgement durability, integrity checking, conditional operations and deletion/listing behavior before promotion. A change of threshold affects new writes only; existing references carry physical placement in the content index.

Rejected: objects for every local blob (R2 §4.2's measured file costs), mutable filesystem paths as artifact IDs (immutable references need stable identities), and using object listing as the sole authority for liveness (a concurrent upload/reference can race collection). A durable object store adds operations and failure states; bytea-only is a valid bounded team profile if its configured blob cap and measured workload meet the target, but may not claim large-artifact support by spilling to an unverified store.

### 4.2 Interface, state and concurrency

```ts
interface StoreBinding { kind: 'sqlite' | 'postgres'; locator: ProtectedLocator;
  durability: 'host'; objectStore?: BlobBackendRef; byteaThreshold: number }
interface StoreDescriptor { storeId: StoreId; epoch: number; schemaVersion: number;
  restoredFrom?: StoreId; originStores: StoreId[] }
interface BlobPlacement { scope: ErasureScope; digest: ContentDigest; bytes: number;
  location: 'sql' | 'object'; objectVersion?: string; status: 'pending' | 'live' | 'collecting' }
interface Mobility {
  inspect(source: StoreRef): MigrationPlan;
  exportRuns(selection: RunId[], profile: ExportProfile): AsyncIterable<TransferChunk>;
  importRuns(plan: MigrationPlan, input: AsyncIterable<TransferChunk>): Promise<ImportReport | Refusal>;
}
```

Standalone ledger adopters select a SQL/object binding without starting a server. They receive the same missing/erased/corrupt/held-elsewhere states and maintenance API; an HTTP client is not required.

```mermaid
stateDiagram-v2
  [*] --> pending: reserve upload identity and expiry
  pending --> uploaded: encrypted PUT acknowledged and integrity checked
  uploaded --> live: fenced SQL group commits reference
  pending --> collectible: reservation expires with no reference
  uploaded --> collectible: failed commit and grace expires
  collectible --> collecting: collector locks registry row and rechecks references
  collecting --> deleted: delete confirmed
  collecting --> collecting: retry idempotent delete
  live --> expired: authorized retention or erasure
  expired --> deleted: ciphertext delete confirmed
  deleted --> [*]
```

The uploader reserves a unique object/version in SQL before PUT, including an upload deadline. The referencing commit locks that registry row, rejects a `collecting` row, checks the current writer fence and atomically marks it live with the event append. A collector locks the same row and commits a deletion claim only after expiry plus grace and no committed reference; it then deletes that immutable object/version, retries idempotently after crashes, and records completion. Writers never resurrect a claimed object: they reserve a new identity. This makes the SQL lock, not wall-clock age alone, the race boundary. Expired lease handling uses the store clock; clocks from remote clients do not authorize deletion.

Pending uploads cost a reservation transaction plus PUT plus the reference transaction; the fixture measures only PUT plus reference transaction, and therefore understates this production protocol's cost. A reservation created before PUT also lets maintenance find uploads despite stale object listings. Provider-side multipart leftovers need bounded abort/cleanup support and are a future backend conformance cell, not silently covered by single-PUT results.

Failure before SQL commit leaves an unreferenced object; SQL rollback never publishes its reference. Failure after commit returns an unknown outcome to the caller, which retries with its original operation identity and reads the committed head before writing more. A missing object behind a committed reference is `missing`, an integrity defect, and stops replay needing it. No `NOTIFY` receipt can make an uncommitted row visible. Backup includes object manifests/version identities as well as SQL rows; restoring SQL alone cannot pretend the blobs survived.

### 4.3 Store identity, restore and run transfer

| Operation | StoreId / run identity | Authority and content consequence |
|---|---|---|
| Normal restart, in-place upgrade, rename of same intact store | preserve StoreId and run IDs/positions/head hashes | revalidate custody and leases; no client authority minted by restart |
| Same logical Postgres service failover to a verified no-loss replica (C2) | preserve StoreId only after former writer is fenced and continuity verified | new process must acquire the run fence and stop stale compute |
| Backup restore, including restore on same host/path | **new StoreId**, record restoredFrom; recovered run IDs/positions/head hashes preserved at backup head | old cursor gets `store_changed`; fresh masters/generations; suspend recovered runs until leases and external effects reconciled |
| Clone, move to another store/tier, import | destination keeps its own StoreId (new if newly created); preserve imported run identity and chain | no live source fence copied; duplicate divergent run head refuses; credentials/trust grants are not imported as authority |

**Migration protocol.** Inventory schema compatibility, run heads, content inclusion and custody policy first; stop/drain the source for a move; export an immutable manifest; verify each destination event link and final hash before publishing the imported run. Duplicate identical suffixes are idempotent; conflicting bytes at the same `(runId,seq)` refuse. Store bindings change, run positions do not. A restarted import can resume at its last verified boundary. Metadata-only imports mark every omitted content reference as held-elsewhere with origin and loss report, never `missing` and never `erased` without an erasure fact.

**Restore is not ordinary crash recovery.** A backup can predate acknowledged effects. The restored service starts read-only in a recovery hold, with the original deployment fenced or proven retired before any write-capable admission. A retained latest-head/checkpoint inventory identifies rollback gaps when available; without one, absence of a dispatch marker in the backup proves nothing about later external actions. Nonterminal runs remain held until their lost-head interval and effect outcomes are reconciled against external probes/receipts or an explicit recovery decision. Unknown irreversible effects are never automatically reissued from the older snapshot. New StoreId and new masters solve cursor/authority replay, not this lost-history problem. AC-B3 must include a backup taken before an external effect and a restore after that effect.

**Content identity gate (F6).** Neither source MAC keys nor source scope keys are copied by default. Two alternatives go to X1/X3: (A) authorized transfer/rewrapping of the same scope key, retaining its MAC identity and treating source/target as one erasure domain with explicit copy inventory; or (B) target re-encryption under a fresh scope key plus an authenticated origin-ref→target-ref manifest resolved by the reader. B requires an explicit verification/provenance contract, including how the source establishes plaintext equality, how the alias is authenticated, how scope erasure reaches both copies, and how restore validates it. L5 does not choose an undocumented third option. Until resolved, `includeContent: true` across custody domains refuses; this is a bounded C1 limitation and a convergence blocker for full migration, not a new non-goal.

**Offline synchronization (C2).** Keep U4's `sync/runs@1` suffix offer/push shape, feature-gated. Server copies are read-only mirrors with originStore and verified head; a laptop's local StoreId remains local, server cursors use the server StoreId. A lost or partitioned laptop is not proof that its compute stopped. Forced takeover must satisfy the remote/local compute fence and recorded deadline rules, or refuse/await reconciliation; it cannot grant two effect-capable writers. Content sync remains behind F6's gate.

**Acceptance/resources.** AC-B1 (`fixture-verified`, C0/C1): wrong durability, unknown blob state and wrong StoreId refuse correctly. AC-B2 (`live-executed`, C1): N≥5 on a durable S3-compatible backend, R2 workload plus blob sizes/concurrency, report total and SQL-only p50/p99, upload reservations, PUT and GC, then crash between every state and prove no committed missing blob or collected live upload. AC-B3 (`fixture-verified` then `live-executed`, C1/C2): restore/clone/tier-move transcript preserves heads, forces cursor resync and revokes old tokens; content cases remain blocked on F6. Maintenance has byte/rate/batch limits and yields to appends; disk-low refuses new uploads before consuming the safety reserve. Monitor pending bytes, oldest reservation, orphan age, SQL/WAL bytes, object bytes and projection lag. T1 **supports** for one logical record, T2 **supports** for fenced visibility, T10 **weakens** from extra object lifecycle and unresolved content movement. C0 local round 1; C1 server/blob path after C0; C2 continuous sync/fleet later.

## 5. Part L5-C — custody, admission state and operational recovery

### 5.1 Placement and alternatives

The trusted host owns the engine, budget/authority checks, ledger writer, broker/custody and trust state. Workloads see only sandbox mounts, placeholders, narrowly scoped route tokens and writer/control proxies. A remote VM contains the workload; the provider SDK and custody remain outside it (S2 §6). Putting keys, admission records or an engine's database credentials in a workload container would erase that boundary.

| Installation | Data/admission placement | Custody and KEK placement | Backup contract |
|---|---|---|---|
| macOS user | `~/.heniochos/data/ledger.db`; `~/.heniochos/trust/` C0 operator records | `~/.heniochos/keys/keys.db`; distinct `~/.heniochos/custody/root/` with 0700 directory/0600 KEK file; optional S4 keychain provider | file-root path excluded from application backups and the configured OS backup; exclusion must be probed/read back, not inferred from dot-directory naming; keychain profile explicitly reports os-backup escrow |
| Linux user | same home-relative layout; local filesystem | same separated directories; C1 Secret Service only through the admitted provider/helper | application and machine backup rules must exclude root path and certify exclusion; unsupported backup integration reports unknown escrow |
| Windows user | `%LOCALAPPDATA%/Heniochos/data` and `trust` | separate `keys` and `custody/root` directories; owner/service-only ACL checked by helper, not a POSIX mode claim; DPAPI optional C1 | backup/profile-roaming inclusion must be inspected; exclusion unverified until Windows fixture; no claim that DPAPI itself guarantees no escrow |
| Team host | operator-selected service data root; Postgres identity/trust tables and projections; object credentials held by broker | different protected service custody root, keys.db and KEK mount; no ledger/object backup job can read the KEK mount; C1 KMS optional | database/blob backup and custody export are distinct jobs/permissions; root KEK is excluded under no-escrow; KMS deletion/escrow policy explicitly reported |

These are proposed defaults, not claims that these directories currently exist or that a backup tool honors an exclusion. Failure to establish exclusion refuses `no-escrow` certification and `erasure: complete`; it does not silently relabel a root backup as safe. Operator recovery-key/OS-backup/KMS profiles retain S4's `applied`/`escrowPending` state until their destruction conditions are met. A supported keystore export filters out purpose-tagged grant/session masters; restore always regenerates them. A raw machine backup is not that export and is inventoried as escrow if it can recover key material.

**Custody lifecycle.** Start under the service principal before the engine accepts work; recover S4's pending KEK epoch, validate protected path/ACL and backup profile, establish a local authenticated control channel, then start content writers and the listener. At C1 engine and custody are co-located on one host; remotely splitting custody is not required. The router receives MAC/verification operations, not M_session. On custody death, stop authentication/control admission, stop new effects, fence workloads where continued access would violate revocation, discard scoped key buffers and reconnect only after validating the new generation. Restart uses protected wrapped masters if the same intact custody survived; restore initializes new masters. Never serve cached token validity across a generation change.

This is the S4-compatible topology consequence of FND-S4-023. X3 still selects the verification design and X4 its tier; L5 does not close those obligations by choosing a process order.

**TLS/proxy and CA.** Remote listeners require TLS or an explicitly configured TLS-terminating proxy. Trusted-proxy configuration pins reachable peer identities/addresses, permitted forwarded headers, effective origin and certificate source; headers from other peers are discarded. A private protected hop or mutually authenticated hop is required from proxy to engine; trusting a header on an exposed plaintext listener is refused. Browser Origin checks and per-action authority still apply. S4 `inspect` mode distributes only the public per-run CA certificate into that placement's trust bundle, read-only; the private CA key stays in custody. No global host trust-store installation, persistent image modification or unrelated run trust reuse. If the participant cannot consume its bundle, inspect mode refuses or selects an explicitly authorized weaker policy; it never globally trusts the CA to make a fixture pass. Teardown removes the bundle and destroys its private key. Remote relay/tunnel hooks keep provider deny-all; the public E2B SOCKS5 leg stays unverified.

### 5.2 Trust placement and recovery operations

C0 trust uses S6's operator-written admission files outside repositories and compiled sandbox profiles; an immutable release manifest supplies first-party identities. C1 proposes admission records/status and their system-stream audit events in one transaction in the deployment's SQL store, with an indexed admission view for the compiler. Local = SQLite, team = Postgres. Principal-caused admission/revocation events belong in the trusted system/principal stream, load events in their run. X1 settles taxonomy and X3 whether the admission API's authoritative record is an event fold or a separate transactional table. Neither decision alters physical placement. A lagging/uncertain view refuses new third-party in-process loading; restoring or importing content never imports an active trust grant automatically.

```ts
interface Operations {
  health(): { ready: boolean; dependencies: RoleHealth[]; backup: BackupReport };
  recoveryCandidates(): AsyncIterable<{ run: RunId; state: 'suspended' | 'parked';
    reason: ReasonCode; owner: PrincipalId; lastProgress: EventRef }>;
  reconcileStart(): Promise<ResumeSweepReport>;
  notify(change: RunStateChange, sink: NotificationSink): Promise<NotificationReceipt>;
}
interface BackupReport { profile: CustodyProfile; keyExclusion: 'verified' | 'unknown' | 'failed';
  oldestRecoverableEpoch?: number; escrowPending: boolean }
```

A standalone ledger/recovery adopter can call the sweep/listing API and plug in its own notification sink; neither a browser nor the reference CLI is required. Producers are custody, trust, the recovery engine and maintenance workers; consumers are authorized operators, client status surfaces and monitors. System facts reference only IDs/reasons/counters, not prompts, private paths or credential values.

```mermaid
stateDiagram-v2
  [*] --> scanning: engine opens healthy store
  scanning --> skipped: terminal or parked or lease still live
  scanning --> acquiring: suspended and holder dead or lease expired
  acquiring --> waiting: compute fence not confirmed
  acquiring --> validating: exclusive fence obtained
  validating --> resumed: pinned bindings and authority valid
  validating --> suspended: missing code keys or approval route
  resumed --> parked: five resumes without progress per R4
  parked --> acquiring: recorded authorized unpark
  parked --> cancelled: authorized cancel
```

The start sweep is bounded and resumable: paginate the ledger's pending projection, resume roots before children, coalesce duplicate candidates by run/fence, use `pinned` resume, and let one authorized sweep claim each run. Skip parked runs on every automatic sweep. The crash-loop counter is folded from durable facts, not process memory; R4 counts progress at step close, definite effect settlement, turn close or received input. Engine clean-release acquisitions retain R6's unresolved X3 counting question and are not silently exempted here. An expired lease alone does not prove a stale workload stopped; wait/fence under R3/S2 before recovering in-doubt effects. Engine-bound runs use §7's driver recovery and are not concurrently woken by the native waker. Code mismatch, custody failure and unreachable approvers produce visible suspended/refused reasons rather than retry storms.

Local C0 reports parked/suspended status through the public listing and next CLI interaction; a closed CLI is not a running alert service. C1 daemon/team deployments maintain a durable outbound-notification queue using the existing U4 sink seam. Alert on transition to parked, unattended suspension requiring action, failed resume sweep and unavailable custody; aggregate unchanged counts without repeated alerts. Dedupe by `(storeId,runId,stateEventSeq,sinkId)`, record attempts/delivery/terminal failure, retry with bounds, and surface sink failure locally. Outbound sends remain governed external effects; alert content is IDs/state/reason and an authenticated link, never captured content. An alert neither unparks a run nor grants authority; S7 owns the unpark/approval UX.

**Failure/resources/acceptance.** Loss of the KEK produces `custody_unavailable`/missing content, never fake `erased` without a record. Custody memory is bounded by active scopes; ratchet, backup and sweep jobs use explicit batch limits. AC-C1 (`fixture-verified`→`live-executed`, C0/C1): crash custody at every ratchet/start/stop point, prove no plaintext first write, protected paths unavailable from workload, and old masters invalid after restore. AC-C2 (same layers, C1): denied client/proxy spoof/Origin/CA access, per-run CA teardown, missing backup exclusion and escrowPending behavior. AC-C3 (same layers, C0 listing/C1 notifications): five non-progress resumes park once, restart skips it, two monitors send one logical alert, authorized unpark resumes, sink failure is visible. AC-C4 (`fixture-verified`, C0/C1): untrusted run cannot change admissions and a restore does not promote an imported grant. Public release documentation discloses backup-loss/escrow consequences and platform verification status. T1, T2, T7 **supports**; T10 **weakens** from custody operational duties, mitigated by a single local sidecar. Round 1 for C0; first C1 server round for remote control, notifications and KMS.

## 6. Part L5-D — offline snapshots and local model placement

**Responsibility.** Produce, distribute and bind immutable capability/price snapshots and explicit endpoints; model adapters continue to own dialect semantics. K4 §6's Ollama, llama.cpp, vLLM and LM Studio entries remain docs-level candidates with their recorded dialect limitations. No installed runtime or weights are assumed. Endpoints run outside the agent's sandbox as operator services; agent traffic reaches them through the broker/declared route. A team endpoint may be remote from the server but is still an explicit destination under egress policy.

**Alternatives.** Internet-first discovery contradicts offline mode; scanning localhost ports or LAN advertisements risks selecting the wrong service and bypassing explicit authority; bundling runtime binaries/weights makes the platform own additional licenses and hardware requirements. Choose opt-in registration of exact base URL, dialect, runtime identity and model digest. Online registration may use K4's discovery/probes only at the authorized endpoint. No generic port scan or metadata service probing.

```ts
interface OfflineSnapshot {
  schema: 'heniochos/model-snapshot@1'; digest: Digest; createdAt: Instant;
  adapter: ImplementationRef; runtime: { name: string; version: string; digest?: Digest };
  model: ModelRef; capabilities: CapabilityRecord; price: PriceRecord;
  provenance: { source: 'probe' | 'operator' | 'release'; evidence: ArtifactRef[] };
}
interface SnapshotDistribution {
  capture(binding: EndpointBinding, onlineAuthority: Grant): Promise<OfflineSnapshot>;
  import(bytes: Uint8Array, expectedDigest: Digest, trust: SnapshotTrust): Promise<SnapshotRef | Refusal>;
  bind(ref: SnapshotRef, endpoint: ExplicitEndpoint, mode: 'online' | 'offline'): ModelBinding | Refusal;
}
```

Standalone `model` adopters consume the same snapshot without a server or kernel. An online capture records the adapter version, runtime/model identity, capability probe evidence and the declared pricing basis. The publisher emits canonical bytes and digest with its admitted release/operator signature; distribution is a release artifact or explicit file transfer, not an automatic network service. Import checks schema, digest and publisher trust, preserves provenance and unknown fields as unknown, and binds the exact snapshot digest into the plan/run. A snapshot is structural only if it contains no captured content; probe bodies remain encrypted referenced content. Imported snapshots do not install executable code or grant endpoint access.

```mermaid
stateDiagram-v2
  [*] --> registered: operator supplies endpoint
  registered --> captured: authorized online discovery and probe
  captured --> admitted: signed or operator-approved snapshot imported
  admitted --> bound: digest and model identity match
  bound --> refused: required capability unknown or binding mismatch
  bound --> running: policy and price checks pass
  running --> bound: run completed
```

**Offline rules.** No catalogue refresh, price-page fetch, endpoint discovery or capability probe occurs after offline binding. Only inference to the explicitly configured endpoint is allowed; loopback inference is still network traffic controlled by the profile. The caller that wants a fully disconnected loopback-only mode declares that restriction. K4's literal “no probe over the network” remains honored. A local model can be explicitly free or have an operator amortized price; missing pricing stays unpriced and a cost ceiling refuses. Snapshot age/provenance is visible; no silent fresh/verified claim. A supplied model file digest is checked where available; unknown identity stays unknown and cannot satisfy an exact-pin requirement. Endpoint disappearance, changed model/version or mismatched dialect refuses/rebinds explicitly, never switches to a cloud model or downloads weights.

**Data/events/producers.** Publisher or operator produces snapshot refs; `compose` and `model` consume them. Existing model/plan bindings carry snapshot digest, declared price and evidence origin; X1 adds any missing fields, avoiding a new independent event catalogue. Failed binding is a typed structural refusal. Resources are bounded snapshot files plus runtime resources declared by the operator; GPU/RAM/weight size is workload-specific and not measured here.

**Acceptance.** AC-D1 (`engineered`→`fixture-verified`, C0): capture/import with tampered or unknown price/capability data, simulate no external network, prove no fetch/probe and no cloud fallback; hand-rolled loop runs against a local test endpoint using the snapshot. AC-D2 (`live-executed`, C1): OBS-K4-001's runtime×dialect matrix, N≥3 for text/tool/reasoning/cache-pair/length/abort/404 with binary and model digests, offline binding and broker egress logs. AC-D3 (`public`, C1): publish the measured compatibility table with missing cells marked. Runtime/model download permission is absent in this session, so AC-D2 remains open. T7 **supports**, T9 **supports** at the adapter boundary, T10 **supports** by keeping model installation outside C0. Round 1 schema/fixture; C1 runtime conformance after a suitable machine exists. OL-126 is supported by a contract and explicit live gate, not a falsely completed runtime matrix.

## 7. Part L5-E — optional durable-engine deployment attachments

**Boundary/alternatives.** An engine drives or wakes Heniochos work through R6's adapter; it never owns the run record or recovers external effects independently. No engine is a local-first or C1 server prerequisite. Prefer native execution for the smallest installation, DBOS where a Postgres team deployment wants a library, Temporal where the operator already wants its service, and later SDK-only extensions for other servers. R6's license and operations matrix remains authoritative evidence; L5 does not approve a non-OSI server distribution.

| Attachment | Process/storage layout | Credentials, recovery and telemetry | Live path |
|---|---|---|---|
| DBOS, C2 | optional adapter in the engine/driver process; separate DBOS database/schema and service role in the operator's Postgres cluster; ledger tables never treated as engine journal | stable executor ID saved in deployment config; restart the same ID for recovery; cross-executor handoff requires the Heniochos fence/compute-stop path; no Conductor, enterprise client or implied automatic failover; engine DB credentials through broker/custody | AC-E1: crash executor, same-ID restart and explicitly authorized different-ID recovery; no duplicate effect or stolen live run |
| Temporal, C2 | user-managed Temporal service plus persistence; worker satellite with its admitted native dependency; Heniochos Postgres separate logical DB/role; private task endpoints | mTLS/API secrets through S4; ledger leases and pinned code remain decisive; isolate engine maintenance/backup from the run ledger; telemetry inventory defaults off for external reporting | AC-E2: stop worker/service across a wait; resume under fence; kill stale compute; engine UI signal only wakes and cannot approve an action |
| Restate, C3 | user-managed server/data directory plus reachable private adapter endpoint; no bundled server; no local CLI dependency | explicit `DO_NOT_TRACK=1` in documented profile; closed structural driver payloads only; external egress denied unless named; licence review remains upstream | AC-E3: verify environment/config and capture egress during start/run/restart; no external usage reporting; journal mismatch parks rather than endless retry |

```ts
interface EnginePlacement { binding: EngineBinding; endpoint: ServiceEndpoint;
  executorIdentity?: string; journal: ProtectedLocator; credentials: CredentialHandle[];
  externalTelemetry: 'disabled' }
interface EngineSupervisor { reconcile(binding: EnginePlacement): Promise<EngineHealth>;
  recover(owner: ExecutorIdentity, proof: ComputeFenceProof): Promise<RecoveryReport> }
```

A standalone adopter supplies an R6-conformant adapter to its own supervisor and ledger; no reference server UI is required. Producers are the deployment supervisor and engine adapter, consumers the engine service and ledger recovery path. Persist only existing `engine.binding.bound/released`, executor identity and typed health/state facts; never prompt/error bodies, secrets or captured content in engine history, logs or search attributes. Engine credentials must not enter engine payloads.

```mermaid
stateDiagram-v2
  [*] --> attached: admitted adapter and service healthy
  attached --> waiting: driver slice releases lease
  waiting --> acquiring: engine wake or retry
  acquiring --> attached: ledger lease and compute fence verified
  acquiring --> parked: code mismatch or repeated no-progress recovery
  attached --> unavailable: engine or journal down
  unavailable --> acquiring: recovery with owner identity
  attached --> detached: recorded binding release
```

On engine outage, suspend the bound work and reconcile when the engine returns; do not simultaneously activate the native waker. Driver timeouts do not prove an external attempt stopped. Recovery must satisfy R3/S2 fencing/deadlines before retrying at-most-once work. Engine journal retention and Heniochos retention are separate configured policies. Resource limits add engine connections, worker slots, journal growth and private listener budgets; R6's burden comparison is qualitative, not a benchmark.

**Acceptance/tier.** `engineered` placement docs and typed binding; `fixture-verified` no captured payload/credential, duplicate wake and authority checks; `live-executed` AC-E1–E3 on each actual supported service with faults; `public` instructions only after the applicable licence and live gates. C2 adapters follow the self-host server and waker; Restate C3 remains user-managed. T1 and T7 **supports**; T10 **weakens** as optional operational breadth, kept out of C0/C1.

## 8. Verification ladder and operational budgets

Every matrix row in §3.1 has a concrete live path. The following common fixture makes those paths comparable; it is a proposed L7/X4 test contract, not a run completed in this unit.

1. **Engineered:** validate the deployment profile and manifest, enumerate roles, protected paths, transports, storage settings and backend capability gaps; publish the expected refusal matrix.
2. **Fixture-verified:** plant synthetic content/key markers; prove first-write encryption, no metadata leakage, private paths denied, wrong credentials/origin/proxy rejected, malformed release/helper refused, resources bounded, and same-store versus foreign-store cursor behavior. Exercise startup/drain/restore/GC/migration state transitions with injected failures.
3. **Live-executed:** on each promised OS/topology, install the admitted artifacts, run a harmless local task plus one governed tool command, kill engine/custody/store/transport at recorded boundaries, restart, verify ledger/head continuity and stale-effect fencing, erase one scope, restore an old backup and verify its declared escrow semantics. Use two principals for team, two observers for daemon, two competing engines for C2. Record raw transcript, versions/digests, environment, N and timing variance. Paid model/backend legs require their own authorization and budget preflight; a model stub can establish control-plane behavior but cannot close a model-runtime obligation.
4. **Public:** release only artifacts/topologies whose promised cells passed; publish known lower-tier/unsupported cells, setup/backup/recovery documentation, dependency notices and measurement bounds. Public Windows or signed-binary claims remain gated by the relevant live cell.

Resource expectation is a declared envelope, not an invented minimum machine: the profile supplies limits for active runs, uploads, client queues, sweep/GC batches and engine worker slots. Track RSS per role, CPU, open files/connections, ledger and object growth, pending uploads, custody epochs/ratchet backlog, parked/suspended runs, oldest notification, projection lag and p50/p99 **total** append. L7 measures saturation and recovery on the reference host. No throughput assertion is extrapolated from L1's tiny startup benchmark or from this one-client storage fixture.

## 9. Routed findings and observation dispositions

### 9.1 All thirteen routed findings

“Landed” below means this note supplies L5's design portion. Superseding CSV rows preserve the original `claim_or_contract` verbatim and other owners' responsibilities; an open/defer row is not closed merely because L5 finishes.

| Finding | L5 disposition and resolution anchor | Remaining routing |
|---|---|---|
| FND-L1-005 | Landed F1, §3.4: Node SEA optional C1, correct per-LTS recipe; ad-hoc signing insufficient | open; U2 CLI packaging surface remains |
| FND-L1-006 | Landed F1, §3.1/3.4: runtime platform tier is distinct from enforced sandbox tier | open; L3 third-party runtime notices |
| FND-L1-010 | accept: F1, §3.4 rejects a Bun-compiled first-party artifact; optional Bun library conformance preserved | no remaining L5 packaging choice |
| FND-L1-013 | Landed F1, §3.4: no Deno-compiled first-party artifact, no implicit runtime download | open; L3 archive/dependency policy |
| FND-K4-015 | Landed F7, §6: explicit endpoint/snapshot route; behavior still docs-level | open; OBS-K4-001 re-owned to L7; X1 offline wording |
| FND-R2-003 | Landed F2, §4.1: durability readback and fail-closed profile | open; L7 macOS cost, X3 target, coordinator annotation retained |
| FND-R2-009 | accept: §4.1 and §3.1 use one local engine and a Postgres team tier | accepted U4 §5.6 covers the other portion |
| FND-U4-009 | Landed F5, §4.3: restart retains, restored/clone/moved store changes StoreId | open; X1 reader descriptor/cursor schema |
| FND-S6-023 | Landed F8, §5.2: C0 protected files, C1 transactional SQL placement | defer; X1 events/fields and X3 logical admission source remain |
| FND-S4-023 | Landed F4, §5.1: S4-compatible lifecycle, no fallback secret file | defer; X3 verification choice, X4 tier and L6 identity preserved |
| FND-R4-005 | Landed F8, §5.2: sweep skips parked runs and deduplicated alerts persist | open; X1 kinds and S7 unpark UX |
| FND-R6-007 | Landed F9, §7: DBOS library beside Postgres, stable executor, no Conductor failover | open; L3 enterprise exclusion |
| FND-R6-011 | accept: F9, §7: later user-managed Restate beside server, `DO_NOT_TRACK=1`, no bundled server | no remaining L5 topology/telemetry decision; separate upstream licence/live gates remain |

### 9.2 Four obligations, none falsely satisfied

| Obligation | Evidence obtained / absent | Status and next owner |
|---|---|---|
| OBS-L1-002 | No Windows host, signing/PTY/helper run or N≥5 measurement; §3.4 and AC-A2 specify the path | **open**, L7 with X4 scheduling; preserve full original Windows evidence requirement |
| OBS-K4-001 | No runtime/model downloads or installations; §6 AC-D2 states all runtime×dialect cells and digests | **open**, L7 with X4 scheduling |
| OBS-R2-004 | Fixture N=5, 4000 measured groups and 5 rollback/GC probes; no durable object store or target-establishing threshold; sheet §10–11 | **open**, L7; repeat on durable backend with full reservation/race/crash protocol |
| OBS-S2-002 | No self-host public broker endpoint or paid E2B call; §5.1 preserves deny-all plus outbound relay default | **open**, L7 with X4 scheduling; full direct/tunnel/down/omitted-update probe still required |

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | Which topologies ship in spec 1, which later, and does Q-5 hold? | F1, §3.1/3.4, §7 | answered — C0 local-first package, C1 daemon/team and optional SEA; C2 fleet/sync/engine attachments, C4 cloud templates, SaaS excluded; O5 ratifies |
| 2 | Storage/sandbox backends and process layouts per topology? | §3.1, §§4–7 | answered — backend-neutral object seam and lower-tier/refusal states explicit; production blob threshold and content-bearing migration remain unresolved evidence/contract gates |
| A | Deliverable: topology matrix | §3.1 | met |
| B | Acceptance: each topology has live-verification path | §3.1 AC-A1–A6, §§4–7 AC-B/C/D/E, §8 | met as design paths; no deployed Heniochos result claimed |
| OL-025 / OL-085 | Test Q-5 as a hypothesis | F1/F2/F9, §1/§3 | answered — supported with single-binary qualification, pending O5 |
| OL-108 | Hosted SaaS out of spec 1 | §1/§3.1 | answered |
| OL-126 | Local/self-hosted models and offline use | F7, §6 | answered at engineered contract; runtime live obligation stays open |

## What I did not examine

1. Windows 11 24H2+, signtool, Bun ConPTY or a Windows enforcement/ACL helper: **observation obligation OBS-L1-002**, re-owned to L7; full sandbox Windows leg remains the existing Windows obligation, not claimed by this note.
2. Actual local model binaries, model weights and hardware sizing: **OBS-K4-001**, L7; no download authority in this recovery.
3. Durable S3 server live behavior, conditional requests, power-loss atomicity, multipart cleanup, listing pagination, concurrency and reservation/collector crash races: **OBS-R2-004**, L7. MinIO Docker Hub pull failed access denied and quay.io failed 401; these are environment failures, not product findings. The existing-image S3 fixture cannot replace that leg.
4. E2B public SOCKS5 endpoint's direct/tunnel/down/omitted-update behavior: **OBS-S2-002**, L7/X4; no public endpoint or paid calls authorized.
5. Public platform signing, notarization, complete SEA module graph, Linux/Windows installation and resource saturation: **deferred to L4/L7** through AC-A1–A4 and §3.4; accepted L1 results remain tiny/ad-hoc-signing evidence.
6. Machine-backup integration, real KMS key-version destruction, Windows roaming/ACL behavior and custody IPC crash tests: **deferred to L7 and L6**, AC-C1/C2 and existing custody obligations; no exclusion or crypto-erasure completion asserted from a path name.
7. Full cross-custody content migration and continuous offline sync: **convergence X1/X3 and verification L7**, F6/§4.3; metadata-only import is explicitly narrower.
8. Engine deployments, journal migrations, engine licence legal interpretation, production telemetry capture and cross-executor failover: **L3/L4 for dependency/license admission, L7 for AC-E1–E3, X4 for rounds**. Optional placements are source-based designs.
9. Hosted SaaS operation, managed cloud provisioning, new accounts and purchases: **out of scope** under Q-5; cloud-template AC-A6 is a future gated recipe.
10. Broad upstream repository audits: **out of scope** for a topology design; accepted anchors were reread, and new artifact claims are narrowly cited. No proprietary source was used.

## Open questions

No new operator ruling is needed now; no proposed §Q row. Q-5's refined confirmation goes through existing X3/O5 gates.

1. **X1/X3:** choose the cross-custody content-identity contract in F6/§4.3 (scope-key transfer with shared erasure domain or authenticated aliases with fresh target keys), and specify verification, erase fan-out and restore semantics; full-content migration remains blocked until it is fixture-verified.
2. **X3/X4/L6:** resolve FND-S4-023's server-secret verification conflict and tier. L5's lifecycle supports the S4 custody path; no choice is silently made for the router.
3. **X1/X3:** register StoreDescriptor/StoreId and deployment status facts; settle principal-caused trust stream and authoritative admission representation while preserving §5.2's placement.
4. **L7/X3:** measure a durable object backend and decide a threshold/byte cap against the full append target; this fixture establishes neither a production threshold nor the REQ-RUN-249 target.
5. **X1/L7:** clarify that offline mode permits only explicitly bound inference I/O while forbidding discovery/probe/catalogue traffic; complete the runtime×dialect live matrix with digests.
6. **S7/L7:** integrate the parked/suspended listing and unpark UX with the deduplicated operational alert path, including unavailable approvers and sink failure.
7. **L4/L7/X4:** place target signing/installation, Windows and public-broker obligations into the build rounds; label unsupported targets until their live evidence exists.
8. **L6/L7:** define verifiable backup exclusions and KMS destruction/escrow reports per deployment, and exercise restore/master regeneration and per-run CA teardown.

## Spec requirements emitted

All proposed, not product behavior; IDs belong only to L5. Acceptance layers state the required eventual evidence.

- REQ-PLAT-300 — Spec 1 provides a local-first C0 CLI/SDK composition and a C1 single-host team server, keeps cloud templates later and hosted SaaS out of scope · engineered → live-executed · C0/C1 · F1/F9
- REQ-PLAT-301 — First-party binaries are optional C1 Node SEA artifacts from the admitted reference LTS line with separately protected helpers, per-target signing and runtime notices · engineered → fixture-verified → live-executed → public · C1 · F1
- REQ-PLAT-302 — One local engine per home serializes SQLite writes and serves local clients while independent standalone homes remain possible · fixture-verified → live-executed · C0/C1 · F2
- REQ-PLAT-303 — Durable profiles read back and enforce SQLite WAL/FULL with macOS fullfsync or Postgres fsync/synchronous_commit on before admitting effect-capable runs · fixture-verified → live-executed · C0/C1 · F2
- REQ-PLAT-304 — Object-backed content is encrypted before upload and published only by a fenced SQL commit after acknowledgement, with reservation/collector locking preventing collection of live or in-flight content · fixture-verified → live-executed · C1 · F2/F3
- REQ-PLAT-305 — A deployed blob threshold and limits are justified on its durable backend using total append latency including upload/reservation and N≥5 measurements, never SQL-only latency · live-executed · C1 · F3
- REQ-PLAT-306 — StoreId survives an intact restart but restore, clone and destination-tier creation use a new identity and force foreign cursors to resync before replay · fixture-verified → live-executed · C0/C1 · F5
- REQ-PLAT-307 — Run transfer verifies every chain link and head, keeps run IDs/positions immutable, rejects divergent duplicates and explicitly labels omitted content as held elsewhere · fixture-verified → live-executed · C1 · F5/F6
- REQ-PLAT-308 — Cross-custody content import refuses until the selected key-transfer or authenticated-alias contract preserves immutable references and verifies erasure/provenance semantics · engineered → fixture-verified · C1/C2 · F6
- REQ-PLAT-309 — Remote listeners require verified TLS or a constrained trusted proxy, and all wire transports retain authentication, Origin and per-action authority checks · fixture-verified → live-executed · C1 · F4
- REQ-PLAT-310 — Custody readiness precedes engine/listener admission and custody loss fails closed without falling back to plaintext server-secret files or stale token verification · fixture-verified → live-executed · C0/C1, verification choice pending X3 · F4
- REQ-PLAT-311 — Each topology places keys and custody roots outside workload access and separately reports verified backup exclusion or escrowPending rather than inferring exclusion from location · fixture-verified → live-executed · C0/C1 · F4
- REQ-PLAT-312 — Supported backup exports exclude session/grant masters and restore regenerates their generations so pre-restore tokens convey no authority · fixture-verified → live-executed · C0/C1 · F4/F5
- REQ-PLAT-313 — Inspect-mode CA distribution is limited to the run placement's public trust bundle while private keys remain in custody and are destroyed at teardown · fixture-verified → live-executed · C1 · F4
- REQ-PLAT-314 — Admission state lives outside workspaces and sandbox profiles, with protected C0 records and transactional C1 SQL placement whose uncertainty refuses loading · fixture-verified → live-executed · C0/C1 · F8
- REQ-PLAT-315 — Engine startup performs a bounded roots-before-children sweep of eligible suspended runs under pinned bindings and exclusive fences, skips parked runs and never treats lease expiry as proof of stopped compute · fixture-verified → live-executed · C0/C1 · F8
- REQ-PLAT-316 — Parked and actionable suspended states remain listable without clients and C1 notifications deduplicate by committed state identity with bounded retries and visible failure · fixture-verified → live-executed · C0 listing/C1 notifications · F8
- REQ-PLAT-317 — Offline model plans bind immutable admitted capability/price snapshots with adapter/runtime/model identity and provenance; unknown capabilities/prices never become verified or zero by default · fixture-verified → live-executed · C0 engineered/C1 live · F7
- REQ-PLAT-318 — Offline execution performs no catalogue refresh, discovery probe, runtime/model download or cloud fallback and permits inference only to its explicitly authorized endpoint · fixture-verified → live-executed · C0/C1 · F7
- REQ-PLAT-319 — Local endpoint registration is explicit and broker-governed, with no implicit localhost/LAN scanning or generic metadata-service probing · fixture-verified → live-executed · C1 · F7
- REQ-PLAT-320 — Public local-runtime compatibility claims require the recorded runtime×dialect conformance matrix and binary/model digests · live-executed → public · C1 · F7
- REQ-PLAT-321 — Optional durable-engine profiles keep journal credentials/storage separate, retain ledger fences, recover DBOS by explicit executor identity and exclude Conductor from the first-party deployment · fixture-verified → live-executed · C2 · F9
- REQ-PLAT-322 — Documented engine profiles disable external usage telemetry by default and the Restate profile sets DO_NOT_TRACK=1 with a live egress verification cell · fixture-verified → live-executed · C2/C3 · F9
- REQ-PLAT-323 — Deployment readiness validates every required role and bounded run/upload/queue/maintenance limit, and exposes degraded state without silently weakening a profile · fixture-verified → live-executed · C0/C1 · F1/F4/F8
- REQ-PLAT-324 — Every published topology has an installation, fault, recovery, erasure and restore transcript on each promised platform and discloses unverified cells · live-executed → public · C0/C1 and later tiers as published · F1–F9
- REQ-PLAT-325 — Deployment validation, storage mobility, operations and snapshot distribution use public standalone seams adoptable without the reference agent or kernel · fixture-verified · C0/C1 · F1/F5/F7/F8
- REQ-PLAT-326 — C2 multi-engine control routes to the current fence holder and offline mirrors remain read-only until explicit transfer with confirmed compute fencing or deadline reconciliation · fixture-verified → live-executed · C2 · F5/F8/F9
- REQ-PLAT-327 — Import and restore do not confer source session, grant, device or admission authority merely by copying records · fixture-verified → live-executed · C1/C2 · F4/F5/F8

- REQ-PLAT-328 — A backup-restored store stays in read-only recovery hold until the former deployment is fenced and lost-history/effect outcomes are reconciled, with unknown irreversible work never automatically reissued · fixture-verified → live-executed · C1 · F5/F8

## Proposed register entries

These CSV fragments are proposals for the coordinator. Existing finding claim text is copied verbatim. Obligation re-ownership leaves all four open; the former owners' accepted notes are evidence references, not new assignments.

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-L5-001,docs/research/L1_ts_runtime_toolchain.md,Runtime/toolchain anchors §§2–5 and 7–9,Heniochos,2026-10-26T18:03:08Z–2026-10-26T18:27:24Z,accepted anchors reread,prior-program,Earlier source and measurement results are not rerun by L5; precise anchor log in progress.md
SRC-L5-002,docs/design/R2_ledger_design.md,Ledger storage/content and movement anchors,Heniochos,2026-10-26T18:03:08Z–2026-10-26T18:27:24Z,accepted anchors reread,prior-program,Earlier source and measurement results are not rerun by L5; precise anchor log in progress.md
SRC-L5-003,docs/design/S2_remote_sandbox_manifest.md,Placement egress and compute-fence anchors,Heniochos,2026-10-26T18:03:08Z–2026-10-26T18:27:24Z,accepted anchors reread,prior-program,Earlier source and measurement results are not rerun by L5; precise anchor log in progress.md
SRC-L5-004,docs/design/U4_server_api.md,Transport session authentication and sync anchors,Heniochos,2026-10-26T18:03:08Z–2026-10-26T18:27:24Z,accepted anchors reread,prior-program,Earlier source and measurement results are not rerun by L5; precise anchor log in progress.md
SRC-L5-005,docs/design/S4_credentials_egress.md,Custody hierarchy lifecycle and backups,Heniochos,2026-10-26T18:03:08Z–2026-10-26T18:27:24Z,accepted anchors reread,prior-program,Earlier source and measurement results are not rerun by L5; precise anchor log in progress.md
SRC-L5-006,docs/design/R4_recovery_fork_replay.md,Startup resume sweep and parked operations,Heniochos,2026-10-26T18:03:08Z–2026-10-26T18:27:24Z,accepted anchors reread,prior-program,Earlier source and measurement results are not rerun by L5; precise anchor log in progress.md
SRC-L5-007,docs/design/K4_model_plane.md,Local endpoints and offline snapshots,Heniochos,2026-10-26T18:03:08Z–2026-10-26T18:27:24Z,accepted anchors reread,prior-program,Earlier source and measurement results are not rerun by L5; precise anchor log in progress.md
SRC-L5-008,docs/research/R6_durable_engine_adapters.md,Durable engine operational floor and tiers,Heniochos,2026-10-26T18:03:08Z–2026-10-26T18:27:24Z,accepted anchors reread,prior-program,Earlier source and measurement results are not rerun by L5; precise anchor log in progress.md
SRC-L5-009,docs/design/S6_supply_chain_trust.md,Admission placement and event split,Heniochos,2026-10-26T18:03:08Z–2026-10-26T18:27:24Z,accepted anchors reread,prior-program,Earlier source and measurement results are not rerun by L5; precise anchor log in progress.md
SRC-L5-010,docs/research/P12_positioning_and_g1_readout.md,Non-goals and local-model scope,Heniochos,2026-10-26T18:03:08Z–2026-10-26T18:27:24Z,accepted anchors reread,prior-program,Earlier source and measurement results are not rerun by L5; precise anchor log in progress.md
SRC-L5-011,docs/planning/DECISIONS.md,Deployment runtime custody and operating rulings,Heniochos,2026-10-26T18:03:08Z–2026-10-26T18:27:24Z,accepted anchors reread,prior-program,Earlier source and measurement results are not rerun by L5; precise anchor log in progress.md
SRC-L5-012,docs/research/L1_artifacts/spike-runtime-toolchain.md,Single-binary packaging measurement §7.5,Heniochos,2026-10-26T18:03:08Z–2026-10-26T18:27:24Z,accepted anchors reread,prior-program,Earlier source and measurement results are not rerun by L5; precise anchor log in progress.md
SRC-L5-013,docs/design/L5_artifacts/spike-blob-threshold.md,Local blob placement and orphan fixture,Heniochos,2026-10-26T18:10:21Z,pg 8.16.3; s3rver 3.7.1; image IDs in sheet,measured-spike,N=5; non-durable S3 fixture; no production threshold; OBS-R2-004 remains open
SRC-L5-014,https://registry.npmjs.org/pg,pg fixture package,node-postgres,2026-10-26T18:29:43Z,pg@8.16.3 sha1 160741d0b44fdf64680e45374b06d632e86c99fd,official-docs,Registry metadata; exact package plus locked before-date transitives; no runtime-reference claim
SRC-L5-015,npm:s3rver@3.7.1:lib/stores/filesystem.js,Fixture write path and unsigned authentication,s3rver,2026-10-26T18:05:52Z–2026-10-26T18:07:24Z,s3rver@3.7.1 sha1 aa4ef573969f944d4fdfb0ddf28ccd7e980f9673,inspected-code,filesystem.js L277–314 and middleware/authentication.js L70–76 read; no fsync in this path; test-only
SRC-L5-016,https://raw.githubusercontent.com/jamhall/s3rver/v3.7.1/README.md,S3rver purpose and supported method subset,s3rver,2026-10-26T18:27:24Z,v3.7.1,official-docs,Introduction/method list reread; development fixture only
```

### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-L1-005,L1,minor,Node SEA via --build-sea (v25.5+) produced a working 139.8 MiB signed binary that starts as fast as plain Node (26.0 vs 26.2 ms); Node 24 needs postject (116.6 MiB); SEA is Stability 1.1 Active development,open,L5 F1 and §3.4 select optional Node SEA at C1 with per-LTS recipe; U2 still owns the CLI surface,L5; U2 (REQ-PLAT-111),docs/design/L5_deployment_topologies.md §9.1; docs/research/L1_ts_runtime_toolchain.md#F5
FND-L1-006,L1,info,Node v26.12.0 lists Windows x64 and macOS arm64 at Tier 1 and Windows arm64 at Tier 2; Node is MIT with bundled third-party licences (forge NOASSERTION),open,L5 §3.1/3.4 separates runtime platform support from sandbox enforcement; L3 notices portion remains,L3; L5,docs/design/L5_deployment_topologies.md §9.1; docs/research/L1_ts_runtime_toolchain.md#F6
FND-L1-010,L1,minor,"bun build --compile produced the smallest working binary (67.6 MiB, 0.15 s build), cross-compiles to eight targets including Windows, embeds bun:sqlite and .node addons",accept,L5 F1 and §3.4 decline Bun-compiled first-party distribution while preserving optional runtime conformance,L5 (REQ-PLAT-111),docs/design/L5_deployment_topologies.md §9.1; docs/research/L1_ts_runtime_toolchain.md#F10
FND-L1-013,L1,minor,"deno compile built a working 129.2 MiB binary (20.6 ms start-up) and cross-compiles to six targets, but downloads its base runtime from dl.deno.land unless DENORT_BIN is set; Deno claims over 75% of Node's test suite (2.8); Node-API needs local node_modules and --allow-ffi",open,L5 §3.4 declines Deno-compiled distribution and implicit base-runtime downloads; L3 archive policy remains,L3; L5 (REQ-PLAT-112),docs/design/L5_deployment_topologies.md §9.1; docs/research/L1_ts_runtime_toolchain.md#F13
FND-K4-015,K4,minor,"Ollama, llama.cpp server, vLLM and LM Studio expose OpenAI chat/responses and (three of them) Anthropic Messages routes per docs; usage and cache fields differ (llama.cpp timings.cache_n)",open,L5 §6 supplies endpoint and offline bindings; actual runtime matrix remains unrun in OBS-K4-001 and is re-owned to L7,K4 §6; REQ-KRN-323; L5; OBS-K4-001,docs/design/L5_deployment_topologies.md §9.1; docs/design/K4_model_plane.md#F15
FND-R2-003,R2,major,"Durable before visible needs SQLite WAL with synchronous=FULL (NORMAL can lose committed transactions on OS crash or power loss) plus fullfsync=ON on macOS, and Postgres synchronous_commit=on; L1's macOS FULL commit rate is consistent with commits that never wait for a drive flush",open,L5 §4.1 enforces readback durability settings; macOS cost target and coordinator annotation portions remain,L5; L7 (macOS leg); X3; coordinator (annotate L1 F3 reading),docs/design/L5_deployment_topologies.md §9.1; docs/design/R2_ledger_design.md
FND-R2-009,R2,minor,SQLite is a single-writer store: four local writers gained no throughput and paid 35-57 ms at p99; Postgres reached 3.0x one writer's throughput with four,accept,L5 §§3.1/4.1 select one local writer and Postgres team tier; accepted U4 §5.6 covers the other portion,L5; U4 part landed at U4 §5.6,docs/design/L5_deployment_topologies.md §9.1; docs/design/R2_artifacts/spike-ledger-store-bench.md; docs/design/U4_server_api.md §5.6
FND-U4-009,U4,minor,"Cursors need a store identity: a StoreId (UUIDv7) minted at ledger-store creation and exposed by LedgerReader, so a cursor from another store resyncs with store_changed",open,L5 F5 and §4.3 distinguish restart from restore/clone/move; X1 still owns StoreDescriptor and reader/cursor schema,L5; X1; REQ-DX-231; REQ-DX-232,docs/design/L5_deployment_topologies.md §9.1; docs/design/U4_server_api.md §5.3
FND-S6-023,S6,note,"Routing: S6 open question 3 (accept the trust.* event kinds with audit retention, say where principal-caused events such as admission and revocation live when no run causes them, and whether the admission store is its own store or a projection of those events) is addressed to the ledger unit, which is closed; FND-S6-013's landing names the same unit for events",defer,L5 §5.2 places C0 records and C1 transactional SQL state; X1 event vocabulary and X3 logical source remain unresolved,"X1 (trust.* kinds, retention classes and the ComponentInstance.admission field); X3 (where principal-caused events live and whether the admission store is a projection); L5 (store placement per deployment tier)",docs/design/L5_deployment_topologies.md §9.1; docs/design/S6_supply_chain_trust.md open question 3 and FND-S6-013; coordinator routing at S6 acceptance 2026-10-26T02:50:29Z
FND-S4-023,S4,major,"Cross-note with the server-API note: its REQ-DX-241 and §6.2 store a 256-bit server secret as a mode-0600 file beside the keystore, let the server sign and check HMAC session tokens itself, and place this at C1, while S4 §5.5, F21 and REQ-SEC-435 and REQ-SEC-436 make the server secret a purpose-tagged keystore master at C0 from which session keys are derived inside the custody process, with every request verified by an IPC MAC call and no session key in the router; S4's open questions do not route the change to the server note, which is closed",defer,L5 §5.1 supplies the S4-compatible custody lifecycle without hiding the conflicting router secret path; X3 X4 and L6 remain,X3 (which design holds; the router's verification path); X4 (C0 or C1 placement of the server-session master); L5 (custody process lifecycle on the server tier); L6 (server identity),"docs/design/L5_deployment_topologies.md §9.1; docs/design/U4_server_api.md §6.2 and REQ-DX-241; docs/design/S4_credentials_egress.md §5.5, F21, REQ-SEC-435, REQ-SEC-436; FND-S4-021"
FND-R4-005,R4,major,Run-level crash-loop parking: five resumes without a progress fact park the run; automatic resumers skip it; only a recorded unpark or a cancel moves it on,open,L5 §5.2 adds parked/suspended listing deduplicated alerts and skip-on-start sweep; X1 kinds and S7 unpark UX remain,X1 (ledger.run.parked and unparked kinds); S7 (unpark UX); L5 (alerting),docs/design/L5_deployment_topologies.md §9.1; docs/design/R4_recovery_fork_replay.md#f12
FND-R6-007,R6,minor,"DBOS without Conductor recovers only the restarting executor's own pending workflows; Conductor (proprietary, licence key) supplies cross-executor recovery and retention; Conductor receives inputs and outputs unless metadata-only mode (paid)",open,L5 §7 specifies stable DBOS executor identity beside Postgres and no automatic Conductor recovery; L3 enterprise exclusion remains,L3 (exclude @dbos-inc/dbos-enterprise); L5 (DBOS topology beside the server tier),docs/design/L5_deployment_topologies.md §9.1; docs/research/R6_durable_engine_adapters.md#22-dbos-transact
FND-R6-011,R6,minor,Restate is one self-contained server binary that pushes to registered endpoints and sends anonymized usage telemetry unless DO_NOT_TRACK=1; it fits only the self-host server tier,accept,L5 §7 places user-managed Restate at C3 beside the server and sets DO_NOT_TRACK=1; no server bundling or local-first dependency,"L5 (topology and telemetry default, REQ-RUN-519)",docs/design/L5_deployment_topologies.md §9.1; docs/research/R6_durable_engine_adapters.md#23-restate
FND-L5-001,L5,minor,Q-5 holds with C0 local-first packages and a C1 single-host team server; Node SEA is an optional C1 archive containing separately protected helpers,open,F1 and §3 derive the packaging qualification from accepted runtime and custody boundaries,X3; X4; O1,docs/design/L5_deployment_topologies.md F1; §3
FND-L5-002,L5,major,Changing a scope MAC key during cross-custody transfer changes the keyed digests in immutable events; full-content migration needs explicit key-transfer or authenticated-alias semantics,defer,F6 derives the conflict; §4.3 gates content-bearing import and keeps metadata-only import explicit,X1; X3; L7; O1,docs/design/L5_deployment_topologies.md F6; §4.3
FND-L5-003,L5,minor,The local PostgreSQL and development-S3 fixture establishes no production blob threshold or REQ-RUN-249 target; object upload plus reservation must count in total append latency,open,Five repetitions per cell show target misses; the fixture has no durable PUT or concurrent collector proof,L7; X3; O1,docs/design/L5_deployment_topologies.md F3; L5_artifacts/spike-blob-threshold.md
FND-L5-004,L5,minor,Offline model operation needs an immutable admitted snapshot and explicit inference endpoint while prohibiting discovery probes catalogue refresh downloads and cloud fallback,open,§6 resolves distribution and placement; X1 clarifies offline inference I/O and L7 supplies runtime live evidence,X1; L7; O1,docs/design/L5_deployment_topologies.md F7; §6
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-L1-002,"On Windows 11 24H2+: does Node SEA (with signtool), Bun compile, Bun.Terminal over ConPTY and a Rust helper behave as documented, and at what start-up and spawn cost?",L7 (Windows conformance; X4 schedules the host),When a Windows 11 24H2+ host is available,Windows run of the spike legs at N >= 5 per condition; sheet addendum,live-executed acceptance of REQ-PLAT-110 and REQ-PLAT-111 on Windows; REQ-SEC-111,L5 §3.4 and AC-A2 supply the path; no Windows run in this unit,open
OBS-K4-001,"Do Ollama, llama.cpp llama-server and vLLM (and LM Studio where available) behave as documented through the OpenAI-compatible and Anthropic dialect adapters: tool calls, reasoning control, usage and cache fields, abort, errors?",L7 (local runtime conformance; X4 schedules resources),When approved runtime and model binaries are available,"measured-spike sheet: each runtime x dialect on text, tool, reasoning, cache pair, length, abort, 404; N>=3; runtime and model digests recorded",OL-126 live discharge; REQ-KRN-323 C1 acceptance,L5 §6 AC-D2 supplies distribution and full runtime-by-dialect path; no local model run,open
OBS-R2-004,"For the server tier, which blob-size threshold between Postgres bytea and an S3-compatible object store keeps commit p99 within REQ-RUN-249, and what does upload-before-commit plus orphan collection cost?",L7,C1 server storage benchmark on a durable S3-compatible backend,"measured-spike sheet against a local S3-compatible store, N >= 5",REQ-RUN-245 threshold at C1,L5 F3 and artifact sheet supply fixture-only timings; repeat full reservation upload commit GC race and crash path before threshold selection,open
OBS-S2-002,"Does E2B's SOCKS5 egressProxy tunnel every outbound TCP connection of a sandbox to a broker endpoint reachable from E2B, fail closed when the endpoint is down, and leave no path around it?",L7 (public broker conformance; X4 schedules authorized paid leg),When a self-host public broker endpoint and paid-leg authorization exist,"Measured probe: direct egress, tunnelled egress, endpoint down, and an update that omits egressProxy, recorded against the broker's log",REQ-SEC-507,L5 §5.1 and §9.2 preserve the full public-tunnel live path; no E2B calls in L5,open
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
L5,inference_usd,0,USD,actual,Local-only design and fixture; no paid model/provider/cloud calls; STOP-PAID honored,2026-10-26T18:28:53Z
L5,elapsed_minutes,29.60,,actual,Recovery from first logged required read through final validation preparation,2026-10-26T18:32:44Z
```
