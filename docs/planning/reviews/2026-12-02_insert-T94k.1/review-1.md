REVIEW REVISE: T94k review round 1 (read at 7e1c450). All ten START hashes matched. 3 blocking and 6 advisory findings.

1. **Blocking: one placement per server, but `mcpToolbox` takes one placement.** `mcpToolbox(servers, deps)` hands the same `McpClientDeps` and its one `placement` to every `connectServer` (tools-mcp/src/client.ts:99–112, :567–590), which reads that placement's `exec` and `credentials` (:299–319). Draft :160 and :166 cannot both hold. Replace :166's first sentence with: "The late admission calls `mcpToolbox([server], deps)` once per configured server, in order, each `deps` with that server's own `McpPlacement` (its decided start's stamping `exec`, its minted credentials); a `refused` answer refuses the run `unsupported_requirement`, and the run's end closes the connections already made." Add to the stop list at :228: "…or a server's own placement cannot be given through `McpClientDeps` without a `tools-mcp` change."
2. **Blocking: `skill.script`'s exact-call check needs a requirement no export builds.** The plane takes a proposal's requirements from the definition's `authority.requires(args)` before the kernel decides (tools/src/requirements.ts:101–110; intake.ts:320, :348). `scriptEffect` refuses unless they equal `[intent.requirement]` and its `timeoutMs` (instructions/src/scripts.ts:244–258). That requirement is built by the module-private `intentOf` (:126–170: argv with the mount-joined path, `cwd`, `network: "none"`), which `instructions` does not export (index.ts:93–102). So "data over `instructions`' exports" (:136) is not true of `requires`.
   - Add at :142: "the `skill.script` definition's `requires(args)` returns `intentOf`'s exact requirement; at 7e1c450 no `instructions` export builds it."
   - Add a stop case at :227: "…or that requirement cannot be built without restating `intentOf` in `sdk`."
   - The coordinator rules the form: a narrow additive `instructions` export (sized `export-added`, minor), or `sdk` restating it with a case that fails closed on drift.
3. **Blocking: collision with T94j's per-dispatch `mint` and `revoke`.** T94j's deliverable 3 (its :147–148) mints at every effect dispatched through T94d's plane and revokes at its settle. `revoke` forgets the placement's route token and policy (egress/src/client.ts:681–687), and MCP calls run through that plane (:170).
   - Add at :170: "An MCP call's dispatch neither loads, mints nor revokes its server's placement, which keeps its start's credentials until the connection's close; the ADR names how T94j's wrapper tells it apart (`provenance.kind`, `coding-run.mjs:370`)."
   - Add a test at :175: "two MCP calls record no `secrets.placement.*` for the server's placement; only its start and close do."
   - Add the same point to ledger-lines § 8 :191.
4. **Advisory: the kernel member (hunt 2).** It is the narrowest typed form. Every alternative either reprints `KernelDeps`, `KernelAdmission` or `AdmissionAnswer`, or is a seam that ends `failed/seam_fault` (seams.ts:5). It ends through the existing facts at table.ts:120–126 via `ending(handle(…))`, as kernel.ts:1688 does.
   - Size it honestly at :100: "`KernelAdmission` prints whole, so the gate sizes `signature-changed` (semver.mjs:175–181), 0.x's breaking minor (:16–18); `sdk`, its only dependent at 7e1c450, moves its peer range."
   - Pin :97: "a member that throws or answers untyped ends `refused/enforcement_unavailable`, as the pre-header seam's fault does (kernel.ts:776–796)."
   - :95's "once per fresh run" contradicts :99 and :169. Pin it to fresh runs and drop "deliverable 1's member or" at :169.
   - AC1's "turn closed before the terminal" holds only if the member runs after `openTurn` (kernel.ts:2244–2246). `kept` is fixed at :1123, before `drive`, so name the call point.
5. **Advisory: the store check's cause.** :114 refuses "through deliverable 1, with the cause the ADR names", but the member answers only two causes (:95; ruling 0, point 1). Write: "`checkAdmissionStore` runs in the pre-header seam over the profiles authority probes (run-admission.ts:123–144), refusing `definition_invalid`; if it needs `RunAuthority.compile()`, it refuses `unsupported_requirement` in the late admission."
6. **Advisory: `secret.use` (hunt 6).** No case injects a credential: the stub dials nothing (:205), and a script's requirement is `network: "none"` (scripts.ts:155). But :175 mints for a credentialed route whose start decides no `secret.use`. Add to Notes, per ruling 0 point 5: "For the coordinator: no case here sends a credentialed request; the MCP start's decided requirements hold no `secret.use`, so under T94l's egress form (REQ-SEC-447, spec:2176) a credentialed server's request needs a grant this ticket does not mint (T117's LV-07 leg)."
7. **Advisory: skills' records.**
   - `read` and `script` return `trust.load.*` drafts (skills.ts:742–756, :797–803, :831–833), which D-T81-5 places in the loading run's group; :136 commits none. Add: "each read's and script's load facts commit on the run's writer under `trust`, in the call's settle group."
   - Name `skill_loaded`'s producer (T94g § 8: `compact`'s instance).
   - Name the surface record made when an activation adds the skill tools; `read` and `script` need an activation (skills.ts:716–719, :790–792).
   - Mark for REC.2 the tool-result reading of D-T81-5's "body or resource … `skill_loaded`".
   - Add a repeated-invocation case (K5:245).
8. **Advisory: the records.**
   - The chain row and the Plan extensions line are well formed.
   - The filled PHASE LOG line (cut 1, my sample values) is 1,866 bytes. Ruling 0's additions leave about 180 bytes.
   - Ledger-lines :128's "the cell before a bare `OPEN`, where D-T94-1's notes are" is wrong at 7e1c450: D-T94-1's, D-T54-4's and D-T67-3's coordinator notes end their status cells. Write "at the end of its row's status cell".
   - D-T81-4 and ruling 0's new kind-D row must not both own the record. D-T81-4's note should name the kind-D row as its successor.
9. **Advisory: size.** 1,985, 1,745 and 1,575 add up correctly. The kept 1,745 is 5 under the read budget, and findings 1–3 and 7 add about 80–120, so the plan-check cut (D-T67-3's `sdk` binding, about 170) is likely.

**Routing (hunt 1).** Every item is held or routed by name. T94h's "closes at T94l" is superseded by ruling 0 for T94i (T94m), as the draft has it. Nothing is orphaned; the only double claim is finding 8's.

**Host safety (hunt 7)** holds.

**Validator.** 36 GiB free. Pristine 7e1c450: 0 violations, 52 warnings. With stubs 95e–95j and the insert applied (cut 1): exit 0, 0 violations, 55 warnings. The three new warnings:
- `reqindex` on 095k, the expected form A line, which matches ledger-lines § 7 exactly;
- `nextTicket` 'T94k' not the lowest unlanded row, because the stubs have not landed;
- `clock` (BM-CLOCK-01), because my sample `updatedAt` stamp was later than the clock.

**Lines ruling 0 changes:**
- **Point 1:** :20, :47 (fill ruling 0's path and SHA256), :89, :95, :100, :106 (add "a mutant that admits fails"), :214, :224, :244, AC1 :258–260, AC11 :299, :367–368; ledger-lines :35, :50, :143.
- **Point 2:** :22, :156–158, :225, :238, AC9 :290, AC10 :293, :369; ledger-lines :35, :50 (add "opens one REC.2 row"), :151.
- **Point 3:** :25, :192, :197, :200, :212 (to "1 to 6"), :239, AC6 :277 (to T94m), :292, :305, :328, :370, :397–399 (drop the T94n alternative); the [cut 1] fills; § 8 :179–180 firm.
- **Points 4 and 5:** :136 and :160–162 stand, subject to findings 2 and 3; Notes gain finding 6.

**Operator-only:** none.

**Writes.** One `mktemp -d` scratch directory (`X.AqGHRx`) holding the archive, the stubs, `apply.py` and two reports; it is now deleted. Nothing else was written. Not hash-pinned by START, I also read `BUILD/inserts/T94h/ledger-lines.md` (934a59ea…a442) for hunt 1's T94h notes, and grepped `BUILD/inserts/T94l/095l_T94l__content-release-and-governance.md` (1f5d62b0…f518) for T94k.