REVIEW CLEAN

All five round-2 changes are in the revised contract (SHA256 2a963db9…f2fe), and nothing new broke.

1. **Index-signature fix:** the Candidates rule now requires an object type literal with at least one named property, and the AC1(a) fixture includes "a source that is only an index signature". That stops `AccountVector`'s print from naming unrelated string maps such as `env`, `allowlist` and `levels`.
2. **Root fix:** AC1(b) now reads "No non-root node that is not a name…".
3. **Flattened-union fixture:** AC1(a) includes a union source that also appears flattened inside a larger union, which tests the exception deliverable 1 defines.
4. **AC6 wording:** it now records "the measurements in the Goal".
5. **Comparison fallback:** AC1(b) allows a token-for-token comparison, recorded in the ADR, if byte-for-byte fails on re-substituted nodes.

The shared `beforeAll` note now sits under AC1 and covers AC1(b), AC2 and AC4. That fits the 120 s timeout in AC4.

**Nothing new broke:**
- The tightened rule keeps every type AC3 names as a candidate, because `RecordRef`, `StreamRef`, `EventRef`, `RunRef`, `StoreScope` and `Quantity` all have named properties. AC3 and the size goal still match it.
- The branded types (`EventSeq`, `Ordinal`) remain candidates.
- Fit is unchanged: about 400 of the 500 counted lines, with the fixture registry counted as fixtures.
- The rest of the file matches the previous round. The header, sections, AC layers and the universal AC still meet the template, and Requirement IDs contains no REQ token, so the validator raises no warning.