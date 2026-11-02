# Finite coverage and remaining evidence

47cases:17positive body/interaction examples and30deliberately invalid derived graphs. Every negative names a positive complete baseline and exact mutations in negative-derivations.json; actual multi-constraint failures are disclosed. Positive legacy pre-use refusal preserves the caller-supplied target without asserting that its untrusted intent resolves.

| Case | Baseline | Actual constraint set |
|---|---|---|
| initial-once | initial-once | none; finite positive |
| initial-run | initial-run | none; finite positive |
| initial-standing | initial-standing | none; finite positive |
| ordinary-mediated | ordinary-mediated | none; finite positive |
| ordinary-caller | ordinary-caller | none; finite positive |
| later-persistent-effect | later-persistent-effect | none; finite positive |
| c1-persistent-run | c1-persistent-run | none; finite positive |
| c1-persistent-standing | c1-persistent-standing | none; finite positive |
| new-once-next-round | new-once-next-round | none; finite positive |
| standing-new-run-old-terminal | standing-new-run-old-terminal | none; finite positive |
| initial-deny | initial-deny | none; finite positive |
| system-deny | system-deny | none; finite positive |
| stale-submission | stale-submission | none; finite positive |
| unknown-marker-once-held | unknown-marker-once-held | none; finite positive |
| duplicate-operation-alias | duplicate-operation-alias | none; finite positive |
| foreign-run | initial-run | J4-run |
| foreign-principal | initial-standing | CURRENT-principal, J4-principal |
| foreign-tool | initial-standing | J4-tool |
| changed-args-same-effect | initial-once | J2-target, J3-once |
| changed-intent | initial-run | J2-target, REF-current, REF-resolve |
| changed-request | initial-run | OP-alias, OP-commitment |
| reused-consumed-once | new-once-next-round | CHRONOLOGY-current, J1-origin, ONCE-no-reuse |
| revoked-grant | initial-run | J4-revocation |
| expired-grant | initial-standing | CURRENT-expiry, J4-expiry, STANDING-current |
| missing-authority-facts | ordinary-mediated | ENFORCED-fields |
| old-reader | initial-run | REV-negotiation |
| original-terminal-new-use | initial-standing | J4-terminal |
| caller-in-mediated-profile | ordinary-caller | MODE-fixed |
| caller-forged-authority-fields | ordinary-caller | CALLER-closed |
| caller-as-mediated-reference | ordinary-caller | GROUP-C, MODE-fixed, REF-current, REF-enforced |
| standing-outside-pattern | initial-standing | J4-pattern, SOURCE-args-requirements |
| origin-rewritten | c1-persistent-run | CHRONOLOGY-current, GRANT-joins, J1-origin, J2-target |
| c1-missing-lineage | c1-persistent-run | J2-target, REF-current, ROUND-lineage |
| persistent-uses-old-authorization | initial-run | CURRENT-facts, J2-target, REF-current |
| old-v2-answer-receipt | initial-run | REV-native |
| old-v2-issuance | initial-run | REV-native |
| caller-missing-provenance | ordinary-caller | CALLER-closed |
| duplicate-marker-alias | initial-run | GROUP-C, SLOT-unique |
| missing-facts-use-refused | missing-facts-use-refused | none; finite positive |
| legacy-public-result-refusals | legacy-public-result-refusals | none; finite positive |
| import-missing-admission | standing-new-run-old-terminal | IMPORT-admission |
| import-foreign-holder | standing-new-run-old-terminal | IMPORT-admission, IMPORT-holder, J2-target |
| import-expiry-widened | standing-new-run-old-terminal | IMPORT-admission, IMPORT-bounds, J2-target |
| import-origin-revoked | standing-new-run-old-terminal | IMPORT-origin-current, STANDING-current |
| import-finite-uses | standing-new-run-old-terminal | GRANT-joins, IMPORT-finite-uses, J1-origin, J2-target |
| import-receiving-revoked | standing-new-run-old-terminal | J4-revocation, STANDING-current |
| import-origin-expired | standing-new-run-old-terminal | IMPORT-origin-current, STANDING-current |

## Prose or future evidence only

- Consumed human-presence and presence verifier/nonce contention: canonical only; no finite consumed-presence graph.
- B issuance refusal and full conflict/revocation/cancel matrix: canonical/prose; no B-refusal finite graph.
- Source-grant finite consumption, caller-deny, once-egress forwarding and actual broker ports: uninstantiated branches.
- Cross-run standing repeated concurrent imports and policy revocation serialization: finite bounds/refusal shapes only; actual atomic storage/current authentication unexecuted.
- All37historical crash expectations remain unexecuted; no restart/torn-write/backend/target/crypto/public-adopter run.
- Native old-v3 record migration and genuine released schemas: specified MR26r4; finite unsupported cases use old-v2 source tags, not actual running old clients.

The two bounded check reports are local measurements, not exhaustive schema conformance or actual security evidence. The public fixture MAC key is test data.
