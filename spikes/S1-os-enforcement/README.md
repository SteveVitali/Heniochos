# spikes/S1-os-enforcement — THROWAWAY

> **Throwaway spike.** Not product code. Nothing outside this directory may import, require,
> reference in a build config, or copy code from it. It may be deleted at any time without loss:
> the durable result is the measurement sheet
> `docs/research/S1_artifacts/spike-os-enforcement.md`.

- **Owning unit:** `S1` (`docs/research/S1_local_sandbox.md`)
- **Question:** Does OS-level enforcement driven from a TypeScript/Node process deny a write outside the workspace and a direct network egress on macOS (Seatbelt, srt) and Linux (bubblewrap, Landlock, srt in a local container), and what does it add to process start-up latency?
- **Budget:** local only, $0; no paid legs.
- **Credentials (names only):** none. The spike reads no `.env` and passes every child an explicit environment allowlist (`PATH`, `HOME`, `LANG`, `TMPDIR`).

## Layout

```
spikes/S1-os-enforcement/
  README.md        this file
  package.json     "private": true, name "@spike/s1-os-enforcement", exact-pinned deps, no workspaces
  package-lock.json committed (reproducibility)
  run.mjs          single entry point; writes to out/
  inputs/          seatbelt-deny.sb, seatbelt-net.sb (hand-written SBPL), landlock_probe.py
                   (ctypes Landlock self-restriction then exec), linux-entry.sh (container entry)
  out/             raw outputs (gitignored by the repo .gitignore)
```

## Run

```sh
# from the repo root
cd spikes/S1-os-enforcement && npm ci --ignore-scripts && cd -
node spikes/S1-os-enforcement/run.mjs --leg mac   --reps 20 --warmup 3   # macOS host
node spikes/S1-os-enforcement/run.mjs --leg linux --reps 20 --warmup 3   # needs Docker; image node:24-bookworm-slim
```

The Linux leg starts three short-lived containers named `s1-spike-<profile>-<pid>` with `--rm`
(default Docker seccomp; `seccomp=unconfined`; `seccomp=unconfined` + `systempaths=unconfined`),
installs `bubblewrap socat ripgrep curl python3` inside them as root, then measures as the
image's unprivileged `node` user. No `--privileged`, no added capabilities.

## Rules

1. Secrets only via environment variables; never as CLI arguments, never logged, never in `out/`
   files that will be copied; child processes get an explicit env allowlist. (This spike uses none.)
2. Hard caps in code: 30 s timeout per child process, 20 min per container.
3. Participants (hosted harnesses) authenticate with API keys from `.env` only, never with a
   personal subscription login. (None here.)
4. Before copying anything from `out/` into `_artifacts/`, redact headers and run
   `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` (default scope: every
   file a commit could pick up). It prints file and variable names only.
5. The owning worker writes only this tree, its note, its `_artifacts/` and its WIP path. The
   coordinator decides at acceptance whether to commit the tree (with its lockfile; `out/`,
   `node_modules/` and `.venv/` are gitignored). Deleting the tree must lose nothing a note needs.
