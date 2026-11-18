# ADR-135: SR-11 record — REQ-POS-1302's grant clause is superseded by REQ-SEC-211's floor-change rule

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T30
- **Requirement ids:** REQ-POS-1302, REQ-SEC-211
- **Spec:** §8.1; P11:690; S3:1462; manifest § Decomposition decisions, SR-11 records (POS-1302 → SEC-211)

## Context

REQ-POS-1302 says the default floor denies `git push`, force-push and history rewrite "unless an explicit grant allows them", and that no runtime input lowers it. REQ-SEC-211, the design row, says only an operator-scope policy can change the floor, at admission, recorded. A grant cannot lift the floor at all (S3 §3.5: no approval, request, repository layer or participant setting lifts it). The manifest records the conflict under SR-11, design governs.

## Decision

REQ-POS-1302's clause "unless an explicit grant allows them" is superseded by REQ-SEC-211's floor-change rule. A grant of any origin, including an operator grant that names `git push` exactly, never permits a floor-denied call. Only an operator layer's `floor.lift` at admission removes `floor/git-push` or `floor/history-rewrite` for that run, and the lift is recorded in the bound floor and its digest (ADR-132). The rest of REQ-POS-1302 holds as stated: the default floor denies the three, and no runtime input lowers it (AC4's ten inputs).

## Consequences

- Both ids are stamped in the PR. The AC3 and AC4 evidence covers REQ-POS-1302 through REQ-SEC-211's mechanism (the A-AC co-location).
- The spec reconciliation (REC.2) carries this record.

## Alternatives considered

- **Honouring an explicit grant.** It would let an approval, a definition request or a repository layer lift the floor, against REQ-SEC-201 and REQ-SEC-211.

## Revisit trigger

An amendment changes REQ-SEC-211's change rule, or the operator rules otherwise.
