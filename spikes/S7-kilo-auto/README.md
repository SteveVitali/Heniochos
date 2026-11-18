# S7 Kilo approval diagnostic — THROWAWAY

Owning unit S7. Question: does exact Kilo CLI v7.8.15 approve a doom_loop ask after three repeated tool calls under --auto?

This diagnostic did **not** answer that question. It ran the pinned source entrypoint with the existing Bun 1.4.3, `--no-install`, `--no-env-file`, an isolated HOME/workspace and explicit nonsecret environment. Startup failed on missing yargs. Zero provider calls or tool behavior trials occurred. No runtime/application/dependency download or install was performed. The matching packaged application was under the seven-day floor; no security exception was requested.

Budget: local $0; STOP-PAID applies. Credentials: none, provided no. No subscription login, real provider, Docker or system mutation. The exact audited source is `Kilo-Org/kilocode@5cc65d1212b00609f9bba7bd25780aa5e64f516d`, externally read at the A2 clone; its source is not copied into product or imported by another spike. The existing runtime is `/Users/stevenvitali/heniochos-audits/_tools/L1/bun-v1.4.3/bun-darwin-aarch64/bun`.

From repo root: `node spikes/S7-kilo-auto/probe-source.mjs`.

`package.json` is private, no dependencies/workspaces, so no lockfile is needed. Child timeout15s, output1MiB. All generated HOME, workspace and output are under ignored `out/`; child exited1 and no owned process remained. The probe imports Node built-ins only and launches the externally pinned application subject as a test input. It does not authorize expanding installation scope or a provider run. Durable evidence is `docs/design/S7_artifacts/spike-kilo-auto.md`; deleting this tree loses no cited result.
