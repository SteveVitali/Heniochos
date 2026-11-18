# P2 artifact — reading record for arXiv 2608.25512 (Cordis paper)

**Paper:** Yifan Shi, Wei Zhang, Tianyi Cui, *A Programming Paradigm for Spatiotemporal Composability*, arXiv:2608.25512v1 [cs.PL], submitted 2026-08-26 (abstract page states 92 pages, 1 figure, 2 tables; affiliations Peking University and DeepSeek-AI).
**Fetched:** `https://arxiv.org/abs/2608.25512` (abstract page) and `https://arxiv.org/pdf/2608.25512v1` (PDF), 2026-10-20T21:36:55Z.
**PDF digest:** sha256 `390775dbc9debdcf2ed1b076eed013387ca057630be3cb594617b2b742e48cf0`, 2,284,543 bytes, 92 pages.
**Source availability:** the arXiv e-print endpoint returns the same PDF (no LaTeX source). The companion repository `cordiverse/paper@0d43a6f18004` holds only `.gitattributes` and `README.md` (forge listing 2026-10-20T21:49:31Z).
**Extraction method:** macOS PDFKit text extraction into `/tmp` (outside the repository). Page numbers below are the PDF's printed page numbers. The extracted text was not committed.

## What was read

| Pages | Section | Read? | What it establishes for P2 |
|---|---|---|---|
| 1 | Abstract | yes | Two dimensions: temporal composability (revert a component's side effects on removal) and spatial composability (declare and reactively manage inter-component dependencies). Revertible effects plus reactive coeffects, unified in one context type ("context paradigm"). Implemented in Cordis. |
| 2–3 | Contents | yes | Section map used for this table. |
| 4–6 | §1 Introduction (1.1 dimensions; 1.2 motivating examples incl. 1.2.2 self-evolving agent harnesses; 1.2.3 coarse-grained workaround; 1.3 contributions) | yes | Motivation names agent harnesses that modify their own components while serving. Restart-based reconfiguration is the "coarse-grained workaround". |
| 7–56 | §2 Preliminaries, §3 revertible effects and reactive coeffects, §4 calculus and metatheory | **no** (skimmed headings only) | Formal definitions and theorems (e.g. Theorems 70, 73, 80 referenced from §5). Not needed to answer the unit questions; P2 relies on §5's own statements of what the implementation does. |
| 57–58 | §5 intro, §5.1 core library, Table 2 | yes | Theory-to-implementation map: `ctx.effect`, `ctx.get/set`, `ctx.isolate`, `ctx.intercept`, fiber fields, lifecycle states. |
| 59–60 | §5.1.1 effect tracking (Algorithm 1) | yes | Every context mutation flows through `ctx.effect`; inverses composed LIFO; dispose fires at most once; **that an inverse actually reverts its effect is an obligation on the author, not verified by the runtime** (p. 59). |
| 60–61 | §5.1.2 coeffect operations (Algorithms 2–3) | yes | Provision is a tracked effect; `notify` refreshes dependents; a binding counts only while its provider is ACTIVE, so withdrawal is visible one step before it happens. |
| 61–64 | §5.1.3 component lifecycle (Algorithms 4–5) | yes | Inertial state machine (reload/unload run to completion before reacting); provider identity by fresh uid; `unload` waits for notified dependents before disposing (the "guard on L-Unload"). A provider that overwrites its own binding in place is not observed. |
| 64 | §5.1.4 context access (Algorithm 6) | yes | Proxy-mediated property access enforces the declared dependency set at the point of use; `ctx.get(key)` is a store lookup that "never fails" and does not enforce the declaration. |
| 64–67 | §5.2.1 declarative configuration (Definition 81, Algorithm 7) | yes | Entries (id, url, isolate, intercept, config, disabled); incremental reconciliation dispatched per changed field; managed realms (local vs global). |
| 67–69 | §5.2.2 HMR (Algorithms 8–10) | yes | Three phases; Algorithm 10 is described as transactional with rollback from backup. |
| 69–70 | §5.3 Koishi case study | yes | Over 4000 community plugins on Cordis v3; threats to validity: single ecosystem, single language, observational; no overhead or productivity measurement. |
| 70–71 | §6.1 system boundary | yes | Effects outside the boundary (emissions: bytes written, datagrams sent) are untracked; recovery needs withholding (output commit) or compensation. |
| 71–72 | §6.2 service multiplexing | yes | Exclusive binding vs service broker; broker absorbs provider swaps without reloading consumers. |
| 72–73 | §6.3 access control and sandboxing | yes | Dependency declarations act as capability requests; **untrusted components need an external sandbox** because language-level checks are moot against code with host-runtime access. |
| 73–74 | §6.4 language independence | yes | Node's module registry and Proxy are the TypeScript realizations; ES modules have no public eviction API (footnote 6). |
| 74 | §6.5 mutual dependencies | yes | Cycles leave components permanently inactive; "predictable from the dependency declarations alone, so a runtime can report it". |
| 75 | §6.6 dependency typing and versioning | yes (to p. 75 end) | Linking is nominal by key; interface drift and key collision are open; Cordis currently relies on package-manager peer dependencies. |
| 76–82 | §6.7, §7 related work, §8 conclusion | **no** | Out of the unit's questions. |

## Paper-to-code checks made in P2

| Paper statement | Code at `cordiverse/cordis@df4431eb4308` | Outcome |
|---|---|---|
| `ctx.effect` LIFO inverses, fire at most once (p. 59–60) | `packages/core/src/fiber.ts#L275-L337` | consistent |
| `unload` drains dependents before disposing (p. 63, Line 25) | `packages/core/src/fiber.ts#L445-L470` | consistent; same logic at release tag v4.0.0-rc.11 (`git show v4.0.0-rc.11:packages/core/src/fiber.ts`, lines 457–474) |
| Proxy access enforces declarations; `ctx.get` does not (p. 64) | `packages/core/src/reflect.ts#L93-L124`, `#L177-L187` | consistent; the paper presents the proxy as a capability mediator (p. 72) while the unchecked `ctx.get` remains available to every component |
| HMR reload is transactional with rollback (p. 69, Algorithm 10) | `packages/hmr/src/index.ts#L396-L423` (module-cache rollback on import failure), `#L489-L502` (no rollback when a re-applied plugin fails to start) | partially consistent: the guarantee covers import failures only |
| `unload` "reverts all tracked effects in LIFO order" (p. 62, §5.1.3) | `packages/core/src/fiber.ts#L453-L463` (`Promise.all` over the reversed disposer list), `packages/core/src/utils.ts#L27-L31`, test `packages/core/tests/service-dispose.spec.ts#L214-L236` | partially contradicted: reverse *start* order, concurrent completion across sibling effects; LIFO is sequential only inside one effect (recovery worker, 2026-10-20; note F23) |
| Cycles can be reported at load (p. 74) | no cycle reporter found in `packages/core/src` or `packages/loader/src` by `grep -rn -i cycle` | the paper says "can", not "does"; not a contradiction |
