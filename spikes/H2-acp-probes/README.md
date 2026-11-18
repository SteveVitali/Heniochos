# H2 throwaway no-model ACP probe

Private, exact-pinned, script-disabled application packages; no product imports or workspace membership. Uses existing Node and macOS sandbox-exec. All participant network is denied, HOME/workspace isolated, environment allowlisted, process/request/output capped. Sends initialize/new/load/resume/fork only, never a prompt or authentication request. No credentials or subscription login.

Run from repo root: `node spikes/H2-acp-probes/run.mjs [claude-v1|claude-off-v2|claude-on-v2|codex-v1]`. Diagnostic: `node spikes/H2-acp-probes/sandbox-check.mjs`. See `docs/design/H2_artifacts/spike-acp-capabilities.md` for exact install/repair commands, failures, result matrix, closure admission and limitations. `out/` and `node_modules/` are ignored. Delete this tree without losing retained design evidence.
