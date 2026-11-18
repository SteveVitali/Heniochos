# S1r1 v7 — hosted-image rotation, authentication standard and T5/T6 basis: options for one operator decision

Recorded: 2026-11-09T17:19:38Z. Preparation analysis only. No option is implemented, nothing was executed or acquired, both authorization gates stay false and STOP-PAID is unchanged. This document does not ask the operator anything; the coordinator decides whether and how to present it. Network receipts (GET only, stamped and hashed) are in `docs/planning/work/S1r1/recovery/v7/source-read-log-v7.jsonl`, with captures under `docs/planning/work/S1r1/recovery/v7/raw/`.

## 1. What rotation does to the current design

**Observed (official-docs and forge metadata, GET 2026-11-09T17:09:18Z–17:09:47Z).**
- `gh api -X GET repos/actions/runner-images/releases?per_page=30` (SHA256 `0146ee84…`) lists `ubuntu24/20261101.360`, published 2026-11-02T13:32:48Z, newer than the inventory image `20261026.354.1`. Its release notes report kernel `7.0.0-1017-azure` unchanged and image `20261101.360.1`, with the cached Node.js changed from **24.22.1 to 24.22.2** and one apt package (brotli) changed.
- The `ubuntu24/*` tags (`git ls-remote`, SHA256 `c6d8ecd1…`) show a release about weekly: 20260810, 0816, 0823, 0831, 0907, 0920, 0927, 1004, 1012, 1023, 1026 and 1101. No `ubuntu24/20261025.353` tag exists, so the setup log's historical string still has no public receipt.
- The runner-images README at the new tag commit `add4380b` says "We typically deploy weekly updates to the software on the runner images" (line 113). It says a pre-release exists while a deployment is in progress (line 105), that "image deployment takes 2-3 days", and that the image version used by a specific build is found in that build's `Set up job` log (line 198).
- The image readme at that commit lists cached Node.js `22.23.4` and `24.22.2` (lines 196–198), system Python 3.12.3 (line 28) and Git 2.56.0 (line 80). The toolset file selects the cached Node versions by the wildcards `22.*` and `24.*` (`toolset-2404.json` lines 28–34), so the cached patch release follows upstream at each image build.

**Derivation.** The image a job will run is known only at run time, from that job's own environment and set-up log. During a 2–3-day rollout, jobs may land on the old or the new image. Any receipt made before the run therefore describes an image that may already be superseded.

**Effect on T1, T3 and T5.**
- **T1 (provider identity and baseline).** `prepare.py` compares exact expected kernel, architecture, uid, imageOS and imageVersion, and per-file bytes, against a source-bound baseline (`prepare.py:50–59`), and refuses unless `provider-baseline-v6.json` is qualified. A baseline written before the run can match only by chance of landing on the image it describes. No currently allowed resolver can produce a qualified pre-run baseline for the image that will actually run. Historical receipts (inventory, readme at `ac85c719`) describe `20261026.354.1`, which is now superseded.
- **T3 (selected compiler/Python/native/Git closure, per-file correspondence).** The same applies. Package versions can change between images, as brotli did, and they are observable on the image that runs only at run time. Pre-run per-file qualification of installed members cannot be bound to the image that runs.
- **T5 (action bundle and actual runner runtime).** The runner version and its bundled Node 24 also change with provider updates, and checkout's `node24` runtime executes before any spike code can observe it. Provider runtime correspondence can only be recorded after the fact.

## 2. Binding rules versus judgment

| Item | Binding source | What is judgment |
|---|---|---|
| Venue | Q-44: a throwaway GitHub-hosted ubuntu runner, minutes at list price, no new account. The 2026-11-04 addendum approved one inventory run on the same platform class (checkout v7 action runtime). | — |
| Release floor | Q-6 seven-day floor; Q-47 reviewed security-release exception; Q22-2 keeps both fixed. | Whether the floor applies to provider-preinstalled host components, or only to adopted artifacts. |
| Runtime | Q-46: Node LTS reference, v24 floor. Recovery prompt line 49: "use exact admitted Node24/26, not an accidental runner PATH default22. A missing expected cache binary must refuse or use only the separately reviewed acquisition path." | — |
| Supply qualification | Line 49: "Qualify every actually selected runtime/build/dependency artifact by its own authenticated age/hash/provenance, and distinguish an already-installed host from an adopted runtime archive or third-party base." Line 161: Ubuntu archive metadata "authenticated … read-only". Line 33: full commit pins for actions. | Whether "every actually selected … artifact" includes every provider-preinstalled file, which the v5 review and v6 worker read it to include (T1/T3). The text also requires that an already-installed host be *distinguished* from an adopted archive, and does not say how the host is qualified. "Authenticated" names no mechanism; OpenPGP for Ubuntu/PPA is a v5/v6 interpretation. T5 (runner bundle correspondence) and T6 (PCRE2 advisory freedom) rest on reviewer or worker judgment. |
| Linux condition | Q22-1 A: "Linux enforcement from Node must be shown by X4's runner evidence, or A adds a Linux helper ADR." | — |
| Budget | Q-17 cap, Q-26 list-price accounting, USD 1 allocation with USD 0.9939976585 remaining. | Planning ceiling USD 0.25. |

Because "distinguish an already-installed host from an adopted runtime archive" is binding while the per-file pre-qualification of the host is interpretation, the rotation problem is a question of how to read an operator-level rule under a venue the operator chose. That makes it an operator decision, not a source correction.

## 3. Options

All options keep: both gates false until an exact C/W review and explicit approval; one ubuntu-24.04 job; no retry; no system or profile change; bwrap and srt excluded with typed refusals; the 447/0/16 census; and every observation open unless its own required evidence is produced.

### (A) Record and bind at run time

Treat the provider-preinstalled components (Python and the selected stdlib and extension modules, the compiler toolchain, Git, the loader and native libraries, D-Bus, shells, and the action runtime) as a **declared platform surface**. The run records the image identity and the per-file SHA256 of each selected component, and every result is explicitly conditional on that recorded image. Heniochos-adopted artifacts (today only the Node 24.22.1 archive) stay fully qualified before the run.

- **Source changes it would need.**
  - Replace the pre-run `provider-baseline-v6.json` gate (`prepare.py:46–60`) with a run-time `platform-surface.json` record. It lists fixed families and paths; for every selected file it gives path, resolved path, bytes and SHA256; it also gives the mapped regular files of each owned stage process (read from `/proc/self/maps` at fixed points), kernel, `ImageOS`/`ImageVersion`, `/etc/os-release`, the runner version environment, and the checkout action's runtime path and hash observed after checkout. A family or file that cannot be recorded is a typed refusal. There is no expected-value comparison and no age claim for platform files.
  - Change the `prepare.py` records loop (lines 69–82) so platform executables and libraries are recorded rather than compared to pre-run digests, while the adopted Node keeps its exact digest, age and provenance checks.
  - Change admission and manifest: `providerBaseline` becomes `{"mode":"record-at-run-time"}`; each result row and the summary carry the platform-surface digest; and the `unresolved` entries for T1/T3/T5 become an explicit `conditionalOnRecordedImage` statement.
  - Add a coordinator post-run step: retrieve the run's set-up log by GET (as for the inventory) and compare its image line with the recorded `ImageVersion`, with any disagreement preserved, never reconciled.
  - The Node path still needs the Node-only content inspection (T4: xz filter flags, tar format, `bin/node` digest), the v7 parser review, and a ruling on the authentication standard (§4).
- **Evidence it would yield.** Brief Q2: the Landlock ABI and Landlock-only FS/TCP/scope and refusal cells, measured on one recorded image. Q3: N≥5 control and Landlock start-up on that image, compared descriptively with the frozen macOS reference. Q1: AppArmor/userns facts and typed bwrap/srt refusals only, so it stays partial. Q4: proposed findings only if results warrant.
- **Evidence it would not yield.** Q5 and the L1 legs (omitted), bwrap/srt enforcement, the sandboxed broker hop (OBS-S4-003 stays open), and any claim about another image.
- **Q22-1.** It would supply Node-orchestrated Landlock enforcement evidence on the GitHub runner kernel. The restriction is applied by a launcher process that the Node controller spawns (`inputs/landlock.py`), which is evidence for a self-restrict-then-exec helper pattern on that kernel, not for in-process enforcement by Node. The condition names X4's runner evidence, so it stays open; S1r1's result becomes X4's input.
- **X4.** It inherits a template for image-conditional runner evidence and can close its S1r1 dependency after acceptance. X4 must still produce its own evidence on whatever image it runs.

### (A2) A plus the runner's cached Node

Use the image tool-cache Node (`/opt/hostedtoolcache/node/<exact>/x64/bin/node`) as a recorded provider component instead of acquiring the nodejs.org archive.

- **Check against the binding text.** Q-46 is satisfied by version (24 LTS). Line 49 explicitly anticipates a cache binary ("A missing expected cache binary must refuse…"), so A2 is admissible only with an exact version fixed in C and a typed refusal when it is absent.
- **The current image already breaks it.** `ubuntu24/20261101.360` replaced cached 24.22.1 with 24.22.2 (release notes; readme lines 196–198). A2 as named (24.22.1) would refuse on the current image. Pinning 24.22.2 (dist index: released 2026-10-27, not flagged as security, past the seven-day floor since 2026-11-03) is exposed to the next weekly rotation, and a refusal would still cost a rounded billed minute.
- **What it removes.** T4 (no archive download, xz/tar parsing or extraction), the T2 question for Node, the 180-second acquisition stage, `nodejs.org` egress and the 33,000,000-byte download.
- **What it adds.** The runtime under test becomes a provider build. Its packaging is the `actions/node-versions` release asset (24.22.1: `node-24.22.1-linux-x64.tar.gz`, 58,693,897 bytes, API digest `sha256:13c8f138…`, published 2026-10-21T14:43:51Z; GET 2026-11-09T17:17:46Z, SHA256 `c609136f…`), not the nodejs.org artifact. The same listing shows 26.13.0 published twice with different digests, so these assets are rebuilt. Correspondence of the cached `bin/node` with the official binary cannot be shown without an official member digest, which needs the same Node-only content inspection. The Node binary's identity, the most load-bearing component for Q22-1, drops from "adopted and qualified" to "recorded".
- **Source changes it would need.** Remove the acquisition step from the workflow and the `acquisition` mode from `session.py`. Set `supply.json` artifacts to none. `integrity.derive_resolution` would resolve a fixed cache path with exact-path/regular-file checks and refuse unless the exact version directory exists. Admission `executables.node` becomes a provider-cache record. Also change the session public roots and the manifest acquisition text.
- **Evidence.** As in A, but the Node identity is the provider's build, and overhead figures apply to that binary.

### (B) Keep strict pre-qualification

**Plainly: no currently allowed resolver exists.** Pre-run receipts cannot be bound to the hosted image that will run, and per-file member qualification would need content acquisition that is not authorized and still would not identify the image that runs.

Each route needs new authority:
- **A non-rotating host.**
  - A self-hosted runner on an operator-controlled Linux machine or VM. This is a new venue relative to Q-44 and possibly new hardware or an account.
  - Larger runners with custom images. This is a paid plan or account change, which needs Q-17 approval.
- **A digest-pinned container image inside the hosted job.** This is a new venue semantics: the userland would be the container's, not the distribution's default that brief Q1 asks about, and it involves Docker work on the runner and FND-S1-010's container caveats. It would also still need image provenance.
- **A verifier install**, for OpenPGP of Ubuntu/PPA and Node metadata. This is orthogonal: it authenticates metadata but does not identify the image that runs.
- **The optional finite Ubuntu content batch** (v6 proposal). It qualifies archive candidates, not installed members of the image that runs.

B yields nothing new until one of these is authorized.

### (C) No phase-2 run

Close the Linux leg as an open observation obligation for X4.

- **Source changes.** None to the spike. The note records Q1–Q3 as not answered (inventory facts only), and OBS-S4-003 would need re-owning from S1r1 to an unaccepted owner, which keeps it open.
- **Q22-1.** The condition is unchanged in wording (it already names X4), but it loses S1r1's input. X4 must produce Linux enforcement evidence facing the same rotation question, or A adds a Linux helper ADR.
- **Q-44.** Its interpretation that "X4 depends on S1r1 so the C0 Linux live path is measured before the live-core plan" would be defeated, so C amounts to amending an operator ruling's intent.
- **X4.** It inherits the measurement and the rotation decision, with no earlier risk reduction.

## 4. Authentication standard

**The inconsistency.** Ubuntu and PPA metadata are held to OpenPGP ("TLS and matching hashes are not OpenPGP authentication"; source-qualification-v6 §T2). The Node pin rests on a TLS-fetched `SHASUMS256.txt` (v5 capture SHA256 `fdfbffc9…`, reconfirmed by the v6 reviewer). The binding text says "authenticated" without a mechanism (lines 49 and 161).

**What an OpenPGP route for Node would require** (GET-only metadata, 2026-11-09T17:09:47Z–17:10:31Z):
- **The signed checksum file.**
  - `https://nodejs.org/dist/v24.22.1/SHASUMS256.txt.asc` (3,449 bytes, SHA256 `458c81e9…`) is a clearsigned copy that contains the pinned line `6c172a9a…  node-v24.22.1-linux-x64.tar.xz`.
  - Its signature packet *declares* a v4 issuer fingerprint `5BE8A3F6C8A5C01D106C0AD820B1A390B168D356`, EdDSA, SHA-256, created 2026-10-21T10:35:25Z. This is a local parse of public bytes, **not** a signature verification.
  - A detached `SHASUMS256.txt.sig` (119 B) is listed in the v6 dist-index capture and was not fetched.
- **The release-key sources.**
  - The Node README at the v24.22.1 commit `ce7aaf1c` documents `gpgv --keyring=<nodejs-keyring.kbx> --output SHASUMS256.txt < SHASUMS256.txt.asc` (lines 96–115) and lists that fingerprint among the active releasers (line 804).
  - `nodejs/release-keys` at `481637f8` (`git ls-remote` HEAD) lists it in `keys.list` (line 28), and holds `gpg-only-active-keys/pubring.kbx` (21,011 bytes, git blob `bae91a9c…`; metadata only, content not fetched).
  - Both sources are served by GitHub, so they corroborate each other but are not independent of GitHub's TLS.
- **A verifier.**
  - The bounded discovery found none on this Mac (v6 `verifier-discovery.json`; the v6 reviewer's `type -a`/keg/`mdfind`/Python-module checks). That is not proof that none exists anywhere.
  - On the runner, `gpgv` is a nominal Ubuntu package (noble-updates index lists `gpgv 2.4.4-2ubuntu17.6`); the inventory did not observe its presence.

**Options for one consistent standard.**

| Standard | Node | Ubuntu/PPA | New authority or source change |
|---|---|---|---|
| S1: TLS origin plus publisher digest, everywhere | `SHASUMS256.txt` over TLS (as today) | InRelease→Packages digest chains over TLS (as retained) | A ruling that this is what "authenticated" means. No tooling. Weakest, but uniform. |
| S2: OpenPGP everywhere, verified before the run | `.asc` against a pinned release-keys keyring | InRelease against an independently authenticated archive key | A reviewed verifier on the Mac (none found; an install needs new authority) and authenticated key material. |
| S3: OpenPGP for adopted artifacts; platform recorded (pairs with A) | `.asc` verified on the runner by the platform `gpgv` (recorded as platform surface) against a keyring pinned in C, before extraction | No Ubuntu package is adopted (bwrap excluded), so none is needed | Add the `.asc` (text) as a second `nodejs.org` fetch; bring the pinned keyring into C under the Node-only content scope; add an owned `gpgv --status-fd` step that requires `VALIDSIG` with the pinned fingerprint, then match the archive line. |

S3 is coherent only together with A, because the verifier is then part of the declared platform surface, as Python already is. S1 needs no new code but must be recorded as a limitation that applies to Node and Ubuntu alike.

## 5. T5 and T6: basis and scoped applicability

- **T5 basis: judgment.** The binding action requirement is full commit pins (line 33), which is met (checkout `3d3c42e5…` v7.0.1, upload `cf430e03…` v7.0.2). Bundle-to-runtime correspondence extends line 49 by reviewer or worker judgment. Under A it becomes a recorded platform component.
- **T6 basis: judgment.** No binding rule requires an installed host library to be free of advisories. Q-47 governs early adoption of security releases, and no adoption is proposed. Observed `10.42-4ubuntu2.1` is well past the floor. Successor `.2` clears the floor at 2026-11-10T19:10:27.796Z, but adopting it would need an install, which is not authorized.

**T6 scoped applicability, by evidence class.** It makes no safety claim, implies no upgrade and assumes no Q-47 exception.

| Question | Finding | Evidence class |
|---|---|---|
| Which active components link PCRE2? | Of the nine historical active ldd roots (all rc 0), only `/usr/bin/dbus-daemon` lists `libpcre2-8.so.0` (through `libselinux.so.1`). `python3`, `gcc`, `ld`, `as`, `dbus-send`, `bash`, `sh` and `true` do not. | measured-spike (inventory 41803735747; `active-closure-v6.json`) |
| | Git, used by checkout's platform phase: not in the inventory's ldd set. The PPA `git` stanza Depends on `libpcre2-8-0`. | official package metadata (`git-ppa-metadata-v6.json`), not observed linkage |
| | Node `bin/node` and `/usr/bin/env`: linkage unobserved. | — (unread) |
| Can the D-Bus path reach PCRE2 matching or JIT? | D-Bus `bus/selinux.c` sets `selinux_enabled` from `is_selinux_enabled()` in pre-init (capture lines 243–252), and `bus_selinux_full_init` and the other entry points return early `if (!selinux_enabled)` (line 271 and later). libselinux `enabled.c` requires an SELinux mount and configuration. The observed LSM list has no selinux. libselinux `regex.c` calls `pcre2_compile`/`pcre2_match`, with no DFA or JIT call seen. | inspected-code (v6 captures) + measured-spike (LSM list); PARTIALLY VERIFIED: Ubuntu patches and the installed binary are unread |
| Does checkout invoke `git grep` or another PCRE2 path? | The command set defined in the pinned checkout `git-command-manager.ts` (SHA256 `39ba33fe…`) is `version`, `init`, `remote add`, `config` (`--local`/`--get`/`--get-all`/`--unset`/`--name-only --get-regexp`), `-c protocol.version=2 fetch`, `checkout`, `log -1 --format=%H`, `rev-parse`, `branch`, `tag --list`, `clean`, `reset`, `sparse-checkout`, `lfs` and `submodule`; LFS and submodules are disabled in the workflow. A grep of that file for `grep` returns nothing. Git 2.56.0 `grep.c` compiles PCRE2 and probes or uses JIT only inside `compile_pcre2_pattern` (JIT probe lines 285–289, `pcre2_jit_compile` line 358), reached from `compile_regexp` for grep patterns (lines 492–560). `config --get-regexp` uses POSIX `regcomp` in the inspected `builtin/config.c`. | inspected-code + derivation; PARTIALLY VERIFIED: revision.c, the provider's Git config, hooks and patches, and the actual binary are unread |
| Advisory scope | CVE-2026-86145 concerns `pcre2_dfa_match`; no DFA call appears in the inspected callers. CVE-2026-89157 concerns `pcre2_pattern_convert` on 32-bit builds; the runner is x86_64. Three further advisories timed out in v6 and are unknown. | official-docs (v6 captures) + measured-spike (architecture) |

**Derivation (bounded).** On the inspected call paths, PCRE2 JIT is not reached by the probe's active path. The libselinux path is expected to be disabled, and checkout's selected Git commands pass no grep pattern. This is a scoped applicability statement for the recorded call paths only. It is not a security disposition, and it would need re-recording on the image that runs (under A).

## 6. Recommendation

The worker recommends **(A) record and bind at run time**, with **S3** as the authentication standard, or with S1 recorded as a limitation if the operator prefers no new verifier step. The **Node-only content inspection** (v7 proposal) is the next separately authorized scope.

Reasons:
- Rotation is a property of the venue that Q-44 selected, and A is the only option that yields Linux Landlock evidence in that venue within the remaining USD 0.9939976585.
- It is honest, because every result is bound to the recorded image.
- It keeps the strict standard where Heniochos actually adopts an artifact.

A2 removes T4 but weakens the identity of the runtime under test and has already been overtaken by rotation (24.22.1→24.22.2). B needs a new venue, plan or install. C defers the same question to X4 and departs from Q-44's intent.

The worker does not ask the operator. The minimum focused decision is one ruling: how provider-preinstalled components are qualified under weekly rotation (A/A2/B/C), paired with the authentication standard (S1/S2/S3). The Node-only content inspection is a necessary but separate scope.
