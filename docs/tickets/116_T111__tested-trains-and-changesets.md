# T111 — Tested trains and changesets

- **Sequence:** 116 of 148 · **Phase:** 1b · platform · **Kind:** skeleton
- **base_branch:** current checkout
- **Depends on:** T94, GATE-G1
- **Gate status:** none
- **Live stage:** offline-only
- **Size budget:** 700 changed lines excl. generated/fixtures (the plan's value; the extend round re-checks it)

> Skeleton only — the body is written after **GATE-G1**. Do not implement this file until
> then; it carries no run line. The round-1b `decompose-spec mode=extend` run writes the body
> after the operator dispositions GATE-G1's readout (pre-authorized under OQ-18).

## Scope (one line)
independent semver over the MS-3 API reports, exact SDK re-export check, tested-train manifest unsigned at C0, changesets and train notes with tag checks, Contracts 1.0 precedence

## Spec §§
- [§13.3](../2_canonical_spec.md#s13-3) — Licence, governance, releases, versioning and naming (L4; Q-11; Q-15)

## REQ coverage
4 ids, exactly as `req-index.csv` indexes them to T111 (role in brackets):
- [REQ-PLAT-608](../2_canonical_spec.md#req-req-plat-608) [impl]
- [REQ-PLAT-609](../2_canonical_spec.md#req-req-plat-609) [impl]
- [REQ-PLAT-610](../2_canonical_spec.md#req-req-plat-610) [release]
- [REQ-PLAT-611](../2_canonical_spec.md#req-req-plat-611) [impl]
