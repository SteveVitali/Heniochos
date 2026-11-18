# T2 source-read map

Written: 2026-10-26T20:02:42Z using `date -u +%FT%TZ`.

This is an anchor inventory and reproducibility hash list, not evidence of reading every line of each source. Local source text was read only at the anchors below. No raw web page copies, credentials or proprietary inputs are retained.

| Source | Read anchors | SHA-256 of local file at inventory time |
|---|---|---|
| `docs/design/R4_recovery_fork_replay.md` | sections 3.8; 4.3-4.9; 5.2-5.5; 5.7-5.9; 6; OQ10 | `fb69822081a91472323691f8215951614ed59b57eda1d2f9401249ca0bee2e64` |
| `docs/design/T1_otel_mapping.md` | F2/F16; sections 3.3; 3.5-3.8; 5; OQ8 | `2f1997c97750760ec24474e954ade5cba347003f7bc9f8aa8f7c19da144693e3` |
| `docs/design/R2_ledger_design.md` | sections 4.3-4.5; 6 | `89c293b1547d9ed85ee735eecc7507bea7bf9552cdfa3c466c853d8cadc2200e` |
| `docs/design/U4_server_api.md` | sections 3-6; 8.1-8.2 | `b49e01dbcfb6701bf412f03ec412d4d1c58eaf9a66499472f223095a4c6b3263` |
| `docs/design/U1_sdk_packages.md` | section 4 public conventions and standalone seams | `814717aa79bed293c0a161ec2f719afb13bbb599ae28df0be03cfda901da3652` |
| `docs/design/U2_reference_agent_cli.md` | sections 3.3-3.5; 4.2-4.3; 5.2 | `aae4609d2b218396796bd7564c69e5f3c44c6e94e57d9274c25608685465c168` |
| `docs/design/S3_authority_capabilities.md` | basis vocabulary; sections 4.7; 9.3 | `ff5526f62581b6038b6cbd545736da2f0ab10b334f17fe2d7915f2b54aa04fb3` |
| `docs/design/S4_credentials_egress.md` | sections 5.10-5.11; 8.6-8.7 | `f2777f45ae39c44239aaf5ccd071fa6d31897099f4ef2ccb0a5ecb6662b8d486` |
| `docs/design/E2_experiment_engine.md` | sections 3.3-3.4; 4.4-4.5; 5.2 | `d23938349ed03c98a51dd48a74c4030195289194f4eb649738589262017b8c64` |
| `docs/design/K2_context_compaction.md` | F16; sections 4.7; 5.2-5.3; 6.3-6.5 | `c4560412622a2062832835b395f87e0647c920188f6a69ee70386acd63221195` |
| `docs/design/R5_scheduling_triggers.md` | section 6 operational status and wake capability | `f41706ea17b06528dbc4aee9b12cb8c06af46ce0079f164e04a169dfa13be95c` |
| `docs/research/P1_mastra_voltagent.md` | F15/F20 | `e4418c9098fba41fcf2675917292397f05fc0f931865fcf698ac502240b1fddc` |
| `docs/research/P1r1_mastra_evented_persistence.md` | F7/F8 | `9485000c222940fe24c3a04e4531dd5e4fc0fe96bb3b633d1f1994bb25bbaa5f` |

Local read window: 2026-10-26T19:41:37Z–2026-10-26T19:44:29Z. Hash command: Python 3 `hashlib.sha256(Path(path).read_bytes()).hexdigest()` over each explicitly listed file; hashes identify versions, not runtime behavior.

| Web source | Fetch stamp | Scope / limit |
|---|---|---|
| [VoltOps tracing overview](https://voltagent.dev/observability-docs/tracing/overview/) | 2026-10-26T19:43:51Z | Waterfall/node views and metadata filters; docs only; service not exercised |
| [VoltOps read-only observability MCP](https://voltagent.dev/observability-docs/mcp/) | 2026-10-26T19:43:26Z | Read-only tool and token interface; no enforcement verification or account access |
| [What does a good trace look like](https://langfuse.com/docs/observability/best-practices) | 2026-10-26T19:43:59Z | Trace tree and per-generation display; no blanket content capture recommendation adopted |
| [Responsive Timeline](https://langfuse.com/changelog/2026-08-28-responsive-timeline) | 2026-10-26T19:43:26Z | Fit/pan/zoom documented; no UI or performance test |
| [Your First Traces](https://arize.com/docs/phoenix/tracing/tutorial/your-first-traces) | 2026-10-26T19:43:51Z | Grouping Operations and Viewing Your Traces sections; no tutorial code executed |
| [Using the Playground](https://arize.com/docs/phoenix/prompt-engineering/how-to-prompts/using-the-playground) | 2026-10-26T19:43:51Z | Comparing Prompts; no implication of historical-world replay |
| [View traces](https://docs.langchain.com/langsmith/view-traces) | 2026-10-26T19:43:51Z | Trajectory/Turns/Details; current page does not document arbitrary trace comparison |
| [How to compare experiment results](https://docs.langchain.com/langsmith/compare-experiment-results) | 2026-10-26T19:43:59Z | Experiment comparison and two-experiment diff; not arbitrary execution replay |
| [Manage a trace (compare-traces redirect)](https://docs.langchain.com/langsmith/manage-trace) | 2026-10-26T19:42:49Z | Requested compare-traces redirected here; no feature-removal inference |

Discovery-only indexes/search results were not used as behavioral evidence. The inaccessible guessed Phoenix visualize and Langfuse trace-view URLs were replaced by the successfully fetched sources above. The LangSmith compare URL redirect is a navigation observation, not proof of feature removal. No competitor accounts, live APIs, Docker, model/provider calls or runtime downloads were used.

Supplemental read window: 2026-10-26T20:04:26Z–2026-10-26T20:05:04Z: T1 F2 and §3.5 full mapping table; K2 F16 full finding; S3 §3.9 event table and closed basis list. These confirm the inherited source claims, not a new code audit.
