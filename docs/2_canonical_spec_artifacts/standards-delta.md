# O1 pre-drafting standards and landscape delta

**Unit:** O1 (synthesis) · **Recorded:** 2026-11-10 · **Procedure:** CONVENTIONS §10 (delta procedure, steps 1–4), with the acceptance qualification FND-X5-018 and obligation OBS-002 (the changelog fetch for every row that moved).

**Stamp.** Delta-check runs 2026-11-10T14:48:47Z–14:52:19Z; changelog captures 2026-11-10T14:53:05Z–14:59Z; targeted reads to 2026-11-10T15:01:22Z. Every network read went through the shell only (`gh api` GET, `git ls-remote`, `npm view`, plain `curl` GET with no credentials), and each one is captured with its stamp and SHA256 in `docs/planning/work/O1/net/index.tsv` (single reads, ids `NR-*`) and `docs/planning/work/O1/net/cl-index.tsv` (one changelog capture per moved repository). No WebFetch, WebSearch, browser, clone, install or paid call was used.

## 1. What was run

| Run | Command (repository root) | Window | Output SHA256 |
|---|---|---|---|
| NR-001 | `node docs/planning/tools/delta-check.mjs --standards` (87 A2-manifest rows plus 19 probes) | 14:48:47Z–14:52:19Z | `d1391ac786306851e49cd22e4edcc3de6eeab2928d4aa00e7b3fd4780619d0d8` |
| NR-002 | `PINS_CSV=docs/planning/work/O1/out/register-pins-for-delta.csv node docs/planning/tools/delta-check.mjs --status register-pin` (99 register-only or superseding pins, built by `docs/planning/work/O1/gen/regpins.mjs` from the current `sources.csv`; X5 had 93) | 14:48:47Z–14:52:17Z | `87ee1e50b452d0fe7856a44a312132ebe7f28b0b88e080b3376b8b338f3d93b6` |
| changelogs | `node docs/planning/work/O1/gen/changelogs.mjs`: for every moved row, the releases published after the pin's commit date (tag, date, body), or, where there is none, the compare commit subjects pin…default branch | 14:53:05Z–14:59Z | per capture in `cl-index.tsv` (178 captures) |
| paginated (Phase 2) | `node docs/planning/work/O1/gen/changelogs-paged.mjs`, page-by-page GETs NR-021 to NR-024, then `node docs/planning/work/O1/gen/cl-complete.mjs`: the six rows the first pass capped (vercel/ai on both rows, cline/cline, trycua/cua and agentclientprotocol/registry at 100 releases; openai/codex at 250 compare commits) are re-fetched completely back to their pins | 2026-11-10T16:10Z–16:16:43Z | per capture in `cl-index-paged.tsv` and `cl-index-complete.tsv` |
| screen | `node docs/planning/work/O1/gen/cl-screen.mjs`: a keyword screen of every capture in twelve contract categories (breaking, security, licence, sandbox, approval, protocol, OTel, durable, eval, hosting, deprecation, archive) | local | `docs/planning/work/O1/out/cl-screen.json` |
| targeted | MCP schema commits (NR-003…NR-006), the ACP v2 migration guide (NR-010), Zed v1.27.0 `acp.rs` and `flags.rs` (NR-011…NR-013), Vercel Workflow HEAD `interfaces.ts` and `AGENTS.md` (NR-014…NR-016), Mastra `run-recovery.md` at `@mastra/core@1.82.0` (NR-017, NR-018), the Daytona repository record (NR-019), the Bun v1.4.4 release notes on bun.com (NR-020), five `npm view … time` captures, and OTel GenAI model files at both commits (NR-otel-*) | 14:53:20Z–15:01:22Z | `net/index.tsv` |
| dispositions | `node docs/planning/work/O1/gen/delta-dispositions.mjs` (judgments in `gen/delta-overrides.json`) | local | `standards-delta.csv` `4f84ef477274599c4531b7837765a1ab04ac809ab92937c73c9447cae478df67` |
| OTel diff | `node docs/planning/work/O1/gen/otel-diff.mjs && node docs/planning/work/O1/gen/otel-attr-diff.mjs` | 14:56:27Z–14:56:54Z | `otel-mapping-diff.csv` `85430e733e46b171cbddba45a56a09eb2e1e0795e0d2094d3f69494d0e338a18` |

## 2. Counts and dispositions

The row-level record is [`standards-delta.csv`](standards-delta.csv): 205 rows (87 A2-manifest rows, 99 register pins, 19 standards probes). Every row carries the X5 2026-11-04 disposition beside the new one, its changelog capture path and SHA256, and its keyword-screen counts.

| Source | Rows | Unmoved | Moved | No impact | Addendum to an accepted note (finding to O1) | New finding |
|---|---:|---:|---:|---:|---:|---:|
| A2 manifest | 87 | 8 | 79 | 82 | 1 | 4 |
| Register pins | 99 | 16 current values only | 83 | 93 | 3 | 3 |
| Standards probes | 19 | 10 | 9 | 16 | 0 | 3 |
| **Total** | **205** | **34** | **171** | **191** | **4** | **10** |

**Delta count for the front matter: 171 moved rows, all dispositioned.** Every one of the 162 moved repository rows has a changelog capture covering its whole window back to its pin (the FND-X5-018 gap is closed: X5's 49 manifest rows and 69 register rows dispositioned "no impact" without one are all among them). In the first pass six captures were capped: vercel/ai (both rows), cline/cline, trycua/cua and agentclientprotocol/registry at 100 releases, and openai/codex at 250 of its 943 commits. Phase 2 re-fetched them by pagination, and the complete sets are what the screen and the dispositions use.
- vercel/ai: 1,907 releases back to 2026-10-21T13:29:53Z, the oldest after the pin.
- openai/codex: 40 releases and 945 commit subjects.
- The other three rows: 121, 121 and 176 releases. The 9 moved probe rows are covered by their own reads.

The 10 new-finding rows and 4 addendum rows reduce to five new O1 findings and three X5 findings carried:
- **FND-O1-001 — MCP.** Two schema commits landed on 2026-11-06, and only one of them touches the released revision.
  - 38353251fab3 edits `schema/2026-07-28/*` after that revision's release: a Tool doc comment plus a composition-input example. They warn that type constraints placed inside `oneOf` branches are not enforced for a branch that does not match, so `properties` belong at the schema root.
  - c9b51b3a02f3 touches only `schema/draft` and the draft docs. It restores optional `_meta` on server-initiated input requests and results. The negotiated revision stays 2026-07-28 (REQ-ARCH-1103); the tool-schema lint carries the `oneOf` warning (spec §9.3, round 1).
- **FND-O1-002 — ACP.** v1.16.0 / schema-v1.30.0 (2026-11-09) stabilize a client-supplied system prompt; v2 is still draft (schema-v2.0.0-alpha.14, prerelease; the migration guide NR-010 still says "v2 as a whole is still labeled draft"). `@agentclientprotocol/sdk` 2.5.0 is inside the floor until 2026-11-16T12:35:20Z. For the generic ACP client (H1) it adds an `append-system` delivery route at schema ≥ 1.30.0; for the ACP agent role (H2) a client-supplied system prompt is untrusted instruction input with recorded provenance (spec §9.7, §12.4; round 2).
- **FND-O1-003 — OTel GenAI (OBS-X5-001).** From the T1 pin 547934afa90a to HEAD e6658f14c9d9 there are 53 commits, 20 of them after X5's read, and the schema URL is unchanged (`gen-ai-dev/1.42.0-dev` in `model/manifest.yaml` at both commits; the core dependency moved from 1.44.0 to 1.45.0). The breaking fragments that touch the T1 mapping:
  - #571 folds `invoke_workflow` into `gen_ai.invoke_agent.internal` and removes `gen_ai.workflow.name` (T1 row 30, C2);
  - #634 requires structured values for JSON-schema attributes (the T1 content attributes);
  - #636 renames the execute-tool span type;
  - #490 adds `gen_ai.{system_instructions,input.messages,output.messages,tool.definitions}_ref` (REQ-ARCH-1102).

  There is still no cost attribute (Q-55). `otel-mapping-diff.csv` gives the attribute-by-attribute table at both commits. The spec re-pins the mapping at e6658f14c9d9 as `heniochos/otel-genai@2` (REQ-ARCH-1101; spec §11.1). Exporter conformance stays a round-2 obligation, so OBS-X5-001 stays open with O6.
- **FND-O1-004 — AG-UI.** `spec/1.0` is unchanged since X5 (a1a30759aeaf; `schema.json` untouched). SDK release notes of 2026-11-05 deprecate `THINKING_*` events for `REASONING_*` and tighten strict decoding; `@ag-ui/core` 1.0.4 is inside the floor until 2026-11-12. This is no impact at the spec level; the note goes to U3's optional C1 profile (round 2).
- **FND-O1-005 — Bun.** The bun-v1.4.4 notes (read on bun.com, because the GitHub body is an install stub) list security fixes in TLS, WebSocket, the database clients and the package manager. `minimumReleaseAge` gains units and per-version exclusions (`minimumReleaseAgeExcludes`), so L1 refresh condition (g), Bun half, fires. The notes make no statement that Bun bundles its own SQLite on macOS, so condition (c), macOS-SQLite half, is not evidenced. This feeds Bun conformance at C1 (Q-46): the Q-47 exception can map onto per-version exclusions (spec §13.1, round 2).
- **Carried from X5.**
  - The OpenEnv rename: the spec names `openenv/OpenEnv` (FND-X5-001).
  - LangSmith SDK archival: it stays surveyed prior art only (FND-X5-001).
  - Inngest's sandbox-runner surface and licence mismatch: these go into any C2 Inngest adapter review (FND-X5-014).

**What is unchanged and load-bearing.**
- MCP 2026-07-28 is the newest final revision; SDKs 1.32.2 and 2.4.0 are unchanged since X5.
- A2A v1.0.1 and the specification directory are unchanged.
- Agent Skills (217be548739f) and AGENTS.md (d001185d792e) are unchanged.
- The Open Agent Spec is at 26.3.1.
- Zed v1.27.0 still gates ACP v2 behind `acp-beta` with a v1 fallback.
- Vercel Workflow HEAD a8030caa601c still makes the in-band fence opt-in for spec 9 (REQ-ARCH-1108).
- Mastra 1.82.0's `run-recovery.md` still lists COR-1354 under Known gaps.
- Node v26.13.0 LTS cleared the floor at 2026-11-04T16:57:41Z.
- The complete vercel/ai set shows `@ai-sdk/provider` still on 4.0.x, so the AI SDK provider-spec major trigger (OBS-K4-006) has not fired. `@ai-sdk/provider-utils` 5.0.74 raises its Undici minimum to 7.29.1 for CVE-2026-84961, which round-1 dependency admission takes into account.
- The Daytona main repository is archived (last push 2026-07-24) and no Daytona backend is in spec 1.
- The Windows MXC backend that sandbox-runtime 0.0.82 adds is round-2 design input for REQ-SEC-111 only.

**Positioning.** No release note screened for the five closest incumbents (Mastra 1.82.0, Omnigent v0.21.0, Qwen Code v0.27.x, Cloudflare agents 0.33.0, the AI SDK) claims a closed leg of the conjunction. The nearest movement is still Qwen Code's managed-agent journal with its Hosted Harness. Code at the new pins was not read (OBS-P12-003 stays open). No delta challenges a G1 or G2 answer or a fixed ruling.

## 3. Limits

- Release notes and commit subjects were screened by keyword over the complete window of every moved row (after the Phase 2 pagination), and read in full only where a contract or fixed ruling could move. A "no impact" row means no such change at release-note depth. It is not a code-level re-audit, and every accepted claim stays bound to its original pin.
- The OTel table covers registry attributes and operation values mechanically; span-level changes are taken from the changelog fragments.
- Captures under `docs/planning/work/O1/net/` are WIP evidence (gitignored). Their SHA256s are recorded here and in the indexes.
