# Heniochos founding brief (paraphrased)

- **Mode:** frozen. Amend only by a dated addendum at the end, never by rewriting.
- **Form:** a faithful *paraphrase* of the operator's instructions from the founding session on 2026-10-20, per operator decision Q-16. No verbatim operator text is committed.
- **Companion:** [0_landscape_and_scope.md](0_landscape_and_scope.md) (landscape survey and scope clarification). Decisions: [planning/DECISIONS.md](planning/DECISIONS.md).

## 1. Ambition

Build a new open-source agent framework that competes with the current generation of agent harnesses:

- *Harnesses:* Claude Code, Codex, opencode, Qwen Code, DeepSeek Harness, goose, the Zed agent, OpenHands (app and SDK), the Pydantic AI harness, pi-mono, cline, mini-swe-agent, and any others on the market.
- *Possible overlap with orchestration and agent-application frameworks:* LangChain, LlamaIndex, Haystack, Botpress, Dify, Helix, Onyx, Typesense, Inkeep, LangGraph, CrewAI, Microsoft Agent Framework, Pydantic AI and DSPy, among others.

The aim is a **one-stop-shop open-source repository**. Instead of a sprawl of distinct projects, frameworks and repos, a single ecosystem should cover the whole lifecycle end to end, ideally in a single language. TypeScript is the likely choice, but the language is to be decided later. The ecosystem includes, at minimum:

1. a general-purpose agent harness;
2. observability and tracing;
3. evaluation and experimentation;
4. sandboxing;
5. durable execution;
6. complex multi-agent orchestration;
7. whatever else a complete ecosystem needs. Discovering those missing pieces is part of the work.

## 2. Method

1. **Clarify before planning.** Before any planning or meta-planning, establish exactly what to build, why, and where it fits in the existing ecosystem.
2. **Survey the landscape.** Make a first pass over the open-source projects named above. Discover and add related projects that were missed, favouring open-source ones that can be inspected directly.
3. **Use prior internal research for context.** Sources: the HarnessHarness research and documents, the (somewhat stale) coding-agent-harness study, and internal documentation from a proprietary prior project that included a custom agent platform and dedicated harness documents.
4. **Confidentiality.** Material from that proprietary prior project may be reviewed for architectural context and comparative harness research. It must **never be cited or referenced** in Heniochos documents or source code that enter version control. Heniochos is entirely separate from that project and has no connection to it.
5. **Pass structure.**
   - *First pass:* deep web research plus analysis of the local research corpus. It produces a concise landscape overview, clarifies what to build and why, and maps overlaps. It is opened in the Zed editor for operator review.
   - *Second pass:* run on a more capable model configuration. Review and augment the first pass with additional research, raise anything unclear interactively (with recommendations, alternatives and context), then draft the meta-plan.
6. **What the meta-plan must do.** It is the input to the next many-subagent research, synthesis and design pass. It must define the research and synthesis task ledger rigorously and systematically, so the program produces everything needed to later write the canonical design and implementation spec. That spec is consumed downstream by the build orchestration skills: `decompose-spec` and `orchestrate-build` drive end-to-end ticket chains through `implement-spec`.
7. **Prior examples.** Use earlier structured meta-plan → canonical-spec programs for inspiration: MetaHarness, Rhēma, Eleutheria, Episteme, and others.

## 3. Operator working style

- Raise anything unclear or needing attention **interactively**, with recommendations, alternatives and relevant context.
- The operator accepted the first-pass recommendations on the open scope questions (Q-1 to Q-15) **as working hypotheses**, to be confirmed at ratification.
- Further fixed directions from the second pass are Q-16 to Q-20 (see DECISIONS.md).
