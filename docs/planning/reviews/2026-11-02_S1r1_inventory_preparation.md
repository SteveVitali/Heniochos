# Linux inventory preparation review

Recorded: 2026-11-02T01:10:53Z. Reviewer: `01a199ca-5b46-70d3-8d28-38e430cd5768`; review stamp2026-11-02T01:08:47Z. Runtime verified GPT-6 Astra/xhigh/full access/approval never. **9 PASS / 0 PARTIAL / 0 FAIL**, preparation only. S1r1 remains in-progress; no operator approval, workflow push or execution has occurred.

The initial prototype review remains **3 PASS / 3 PARTIAL / 3 FAIL**. Its source SHA193297a23e8b6b9b7ec9b170d97a886b2655f3cfc02977892c81dcbce542dc90 and workflow SHAe9e57018d12e596c4b861f8dae5a58e3566f7facea02efa34c676ed198b3ee7e remain historical. The revised source fixes Python startup isolation, ambient Git execution, bounds checked after operations and the cancellation-time allowance.

## Exact proposed action

Private throwaway branch `codex/spike-s1r1-inventory`, first push only. Local source commit C: `be5caae64037bbefdda68ce3fc298c7a1d927502`; workflow-only child W: `eefb7dfb76ec61c06759ef8f2c7752bf5eb5e9cd`. C adds only `spikes/S1r1-linux-enforcement/inventory.py`; W adds only `.github/workflows/s1r1-inventory.yml`. Checkout binds literal C. C has no workflow or seeded output in the new spike tree; W is clean. The rolling program branch receives no workflow.

Inventory SHA256: `88ddefda30802eb7c6c736d9f6213300be9c011b90dd097ca3bd7cf91f69dae3`. Populated workflow SHA256: `5b4f48379fd50cb3751b518ad74968ec5a5cce45c0041bfdafaa4d1976495e23`.

One Ubuntu24.04 job, attempt1, five-minute timeout; fixed provider metadata only. Proposed allowanceUSD0.10, including eleven rounded billed minutes and at most1MiB retained seven days. No retry, acquisition, compilation, sandbox measurement, host restriction change or automatic second phase. Timeouts are not a hard provider billing cap.

## Independent verdicts

1. **PASS.** Exact branch creation/attempt1/single job and two-commit binding independently verified.
2. **PASS.** Exact action tags/pins/age and selected credential-removal source verified; full bundle/runtime closure not audited.
3. **PASS.** Finite metadata only; -I -S -B startup correction verified; C contains no measurement or output source.
4. **PASS.** Checkout commit output replaces ambient Git; BASH_ENV disabled and env-i child allowlist verified.
5. **PASS.** Pre-read and pre-hash count gates, bounded captures, partial records and honest timeout stop evidence verified.
6. **PASS.** Useful fixed substrate inventory; installed metadata unauthenticated and future package admission unqualified.
7. **PASS.** Narrow combined1MiB JSON artifact set and seven-day retention; missing upload remains missing evidence.
8. **PASS.** Current pricing/cancellation arithmetic0.0660614 within proposed0.10; no provider hard billing cap.
9. **PASS.** Exact C/W substitutions and clean tree verified; scoped operator approval and prepush checks still required.

## Source and evidence boundary

Reviewer independently read complete revised177-line source, populated57-line workflow, C/W tree metadata and exact changes; official GitHub trigger/payload, action release/tag metadata, selected checkout source and upload behavior; Python startup options/site; GNU Bash startup; dpkg-query control-path; current GitHub pricing, storage and cancellation docs. Selected source behavior is not a complete action-bundle/dependency audit. No inherited whole-repository or runtime audit is claimed.

Official sources: [push events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#push), [push payload](https://docs.github.com/en/webhooks/webhook-events-and-payloads#push), [pinned checkout](https://github.com/actions/checkout/blob/3d3c42e5aac5ba805825da76410c181273ba90b1/src/git-source-provider.ts#L275-L300), [pinned upload](https://github.com/actions/upload-artifact/blob/cf430e030ddbb5b0abf93d22962f4752f3646cd9/action.yml), [Python](https://docs.python.org/3.12/using/cmdline.html), [site](https://docs.python.org/3.12/library/site.html), [Bash](https://www.gnu.org/software/bash/manual/html_node/Bash-Startup-Files.html), [dpkg-query](https://manpages.debian.org/bookworm/dpkg/dpkg-query.1.en.html), [pricing](https://docs.github.com/en/billing/reference/actions-runner-pricing), [storage](https://docs.github.com/en/billing/concepts/product-billing/github-actions), [cancellation](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-cancellation).

Provider substrate trust is explicit. Installed manifests/hashes do not authenticate package archives or publication age. Shell/static/object ldd targets can yield incomplete records and exit97 while retaining useful partial data. Missing artifacts or descendant-stop receipts remain missing evidence. Original Linux obligations, future package qualification and final unit acceptance remain outstanding.

Local source/workflow staged sweeps and full unpushed patch/message grep passed; secret sweep677files/4configuredvalues/0hits. Budget preview0.10 passes against theUSD1 allocation; reserveUSD58.9920819778 remains above40. Immediately before any push, coordinator must receive scoped operator approval, recheck exact C/W and absent remote branch, current budget/pricing, required sweeps and local STOP-PAID. A gitignored veto is local, not remote revocation.
