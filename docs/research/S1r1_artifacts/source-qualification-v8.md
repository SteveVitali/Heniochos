# S1r1 v8 selected-source qualification

Recorded: 2026-11-09T19:14:00Z. Preparation only.

**Scope.** This report supersedes `source-qualification-v7.md` only where it says so. Every v7 and v6 statement not mentioned here stands, with its evidence.

**The ruling.** DECISIONS Q-44 "Addendum 2026-11-09" scopes the supply rule for this hosted-runner spike only:
- Provider-preinstalled components form a declared platform surface, recorded at run time.
- The per-artifact authenticated age, hash and provenance requirement, and the Q-6 floor with its Q-47 exception, apply only to the adopted Node 24.22.1 archive.

**Evidence.**
- The v8 receipts are in `docs/planning/work/S1r1/recovery/v8/source-read-log-v8.jsonl`.
- The authorized content and inspection outputs are in `docs/planning/work/S1r1/recovery/content-review-v8/`.

| Gap | v7 state | v8 state | Basis |
|---|---|---|---|
| T1 provider identity and baseline | Unresolvable before the run under rotation | **Recorded at run time**: image identity and every declared family in `out/platform-surface.json`, re-verified unchanged before the session; results conditional on that image; the coordinator compares the set-up log after the run | Ruling (binding) |
| T3 selected compiler, Python, native and Git closure | Pre-run per-file correspondence unbindable | **Recorded at run time** (families, `ldd` closure, owned-stage maps); no installed-byte correspondence or age claim | Ruling (binding) |
| T5 action bundle and runner runtime | Judgment | **Recorded platform surface**: pinned checkout and upload-artifact bundles, `Runner.Worker` and its `externals/node24/bin/node`, worker maps | Coordinator disposition under the ruling |
| T2 authentication | OpenPGP for Ubuntu versus TLS for Node | **OpenPGP for Node** on the runner by the image `gpgv` against the pinned keyring before extraction; the Ubuntu side is moot (nothing adopted) | Ruling (binding) |
| T4 Node archive | Framing, tar format and digest unread | **Inspected**: xz single stream, one Block, LZMA2 64 MiB; GNU tar with 978 long names and 3 symlinks; `bin/node` `e32e2d16…` bound; parser narrowed to exactly those forms | Authorized inspection (`node-inspection-v8.md`) + inspected code |
| T6 PCRE2 10.42-4ubuntu2.1 | Judgment; scoped applicability PARTIALLY VERIFIED | **Disclosed platform-surface advisory** with its scoped applicability recorded; no adoption, upgrade, Q-47 exception or safety claim | Coordinator disposition under the ruling |
| T7 integrity chain | Implemented | Extended: `derive_resolution` also binds the OpenPGP receipt, the platform record and the acquisition maps | Inspected code |

## Adopted artifact: Node 24.22.1 linux-x64

| Check | Result | Evidence class |
|---|---|---|
| Digest | `6c172a9a…95e6`. The authorized GET (2026-11-09T18:44:53Z) matched the pin, which v5 took from `SHASUMS256.txt` and which the clearsigned `.asc` also carries | measured on this Mac (hash) |
| Publication and age | Dist index (v7 capture) gives 2026-10-20, flagged security. The `.asc` and `.sig` signatures were created 2026-10-21T10:35:25Z. `supply.json` keeps `publishedAt` 2026-10-21T00:00:00Z, the later date. Both are past the seven-day floor by 2026-10-28, so no Q-47 exception is needed. `acquire.py` re-checks the age at run time | official-docs + derivation |
| Authentication | OpenPGP on the runner: VALIDSIG primary key `5BE8A3F6C8A5C01D106C0AD820B1A390B168D356`, listed in the Node README at `ce7aaf1c` line 781 and in `nodejs/release-keys@481637f8` `keys.list` line 28 (v7 captures). On this Mac: metadata and left-16 quick checks only, with no verification | engineered (runner step, unexecuted); inspected public bytes |
| Trust anchor | The keyring is GitHub-served at a pinned commit, and the README is GitHub-served. They corroborate each other and nodejs.org, but are not independent of GitHub's TLS (unchanged v7 statement) | derivation |
| Member | `bin/node`, 126,879,696 bytes, `e32e2d16…cfafb`; ELF64 x86-64; PT_INTERP `/lib64/ld-linux-x86-64.so.2`; DT_NEEDED and GLIBC_2.28 in the inspection report | measured on this Mac (in-memory parse) |

## Platform surface

**Platform files.** No platform file carries a pre-run age, provenance or expected digest.
- The declared families, paths and query methods are in `spikes/S1r1-linux-enforcement/platform-surface-v8.json`.
- The inventory digests in `admission.json` stay as history only (`inventoryObservedSha256`).

**Unobserved before the run:**
- the presence of `gpgv`;
- the exact `Runner.Worker` path and its maps;
- the `_actions` bundle directories;
- the `ldd` closures;
- the libraries Node needs (`libstdc++.so.6`, `libgcc_s.so.1`, `libdl.so.2`, `libpthread.so.0`).

Each is recorded at run time or refused.

**Layout claims** come from actions/runner v2.338.2 source (GET 2026-11-09T18:52Z, SHA256s in the read log):
- `ActionManager.cs:1193`: `_actions/<owner>/<repo>/<ref>`;
- `HostContext.cs:377–433`: root = bin's parent; externals and Actions under Work;
- `Constants.cs:285–295`;
- `NodeScriptActionHandler.cs:129`: `externals/<node>/bin/node`;
- `StepHost.cs:81–104`: steps run through `ProcessInvoker`.

The inventory recorded runner version 2.338.2 from the set-up log. The runner that will run is unknown, and the version is recorded only in its set-up log.

## T6 scoped applicability (unchanged facts, new disposition)

- Of the nine historical active `ldd` roots, only `dbus-daemon` links `libpcre2-8.so.0`, and its libselinux path is gated off when SELinux is absent from the LSM list.
- Checkout's Git command set passes no grep pattern.
- See decision options v7 §5 for the evidence classes.

v8 adds Git and `git-remote-https` to the recorded closure, so the run will record whether either links PCRE2 on that image. That is a recording, not a safety claim.
