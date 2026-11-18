REVIEW CLEAN

All nine round-2 findings are applied correctly, each in the wording I proposed. I found nothing new that is broken.

1. **Resolver rule (finding 1).** Fixed at line 68: the member's parent is now the `scope` of a branch whose `kind` const is in `capability-kind.1.json`. The rule that the pointer resolves in at least one branch, and the definition of a path set, are both there. The cited path pattern is correct (authority.ts:39).
2. **Definition-layer premise (finding 2).** Applied at lines 78–79. policy.ts:331 and :354–356, and admit.ts:48–52 and :143–146, all match at fea35b9. The "SDK-built definition" in the ruling (line 27) agrees with line 79's premise and with the revisit triggers at line 96.
3. **REQ-SEC-201 (finding 3).** Removed from the ruling's basis (line 28) and listed as a counter-text (line 43).
4. **Versions and citations (finding 4).** The reference-part literal is added at lines 49 and 89 (reference-part.ts:78 is correct). The semver citation is now :112 and :117, which is correct. The ADR-108 wording is fixed, and ADR-186:34 is correct and added at lines 54 and 89.
5. **Six-name list (finding 5).** The list is kept in `contracts`, with both equality tests (line 76). That fits `authority`'s dependencies (package.json:30–36).
6. **Aliasing mutation (finding 6).** AC1 now puts the declared occurrence first in walk order, so the global seen-set mutation in AC3 fails a real test.
7. **Coordinator note (finding 7).** Applied at line 154.
8. **Resolver reach (finding 8).** Applied at line 80, and approval.ts:271–284 is correct.
9. **S3 sections (finding 9).** Line 36 now cites S3 §3.9 and S3 §3.5 correctly.

Every AC3 mutation can fail a real test:
- Dropping the skip fails AC1's main append.
- Widening the skip to the whole scope object fails the `stdout` and `args` variants.
- Widening it to the whole body fails the variant with `paths` at an undeclared position.
- Skipping another check fails on the exact `inline_media` and `inline_binary` codes.
- Going back to a global seen-set fails the aliasing variant, now that its order is fixed.
- A position on a non-authority kind fails in both the generator and the loader tests.

The Goal, the deliverables and the ACs agree with each other. It still fits the 400-line budget.