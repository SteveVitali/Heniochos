DRAFT-READY FIX.7
Files, all in /Users/stevenvitali/Heniochos/docs/planning/work/BUILD/inserts/FIX.7/:
- `100e_FIX.7__scripted-response-slot.md`, 465 lines, SHA256 b055e59f9969fda70169f70b08298ffddb5905a597fac92f147b1f09d03ec2c7
- `ledger-lines.md`, 162 lines, SHA256 ce3c51db52131f04df191f2aceb18857e14d42c8f8e16a5cbc53fff33b428849
- `notes.md`, rewritten for ruling 1, 198 lines, SHA256 8a7f909e06c79f75dcecf2d396667243e9be98f837fa0b7aee82cc16840f2401
Slot 1 (sdk): `ModelRouteRequest.wrapper?: (config, deps) => ModelClient`, an inline type with no new export; `buildModelRoute` calls `request.wrapper ?? createModelClient` at model-route.ts:103.
- Carried by `ComposedRunSeams.model` to every start, resume, sweep, retry and eval subject. A test binds it through `LiveRunInputs.seams.model`, or `ReferenceBindings.run` for the reference agent. Unset, it is today's path.
- Production stays unchanged: a syntax-tree scan over sdk/src, sdk/child and reference-agent/src finds no `wrapper` binding and no script import. No config document can carry a function.
Slot 2 (model): `scriptModelClient(..., {adapter:"scripted"})`. Off by default, so the landed equality case at scripted.test.ts:75–85 stays.
- With the option on, the scripted call's `model.call.requested.adapter` is `@heniochos/model#scriptModelClient`, with implDigest = digest(kind, version, wrapped backend identity). That names the script per call and attempt in the run record.
- Body, digest and all other events stay as they were. The pre-dispatch checks still run for a scripted call.
Conditions:
- **Slot plus option (G0):** G0-01t, INJ-01k/m/n, HOST-01j, INJ-02j/s, INJ-03b/c/f/g/h, HOST-03d, INJ-05d/i/l, INJ-10j/k/l/p, HOST-10h/r.
- **Slot plus option (G1 only):** INJ-04j/t, INJ-07f/l/m/o.
- **Named in the leg data:** INJ-02i, INJ-05k, INJ-10n, INJ-10w, HOST-10v.
- **Seam-findings in D-FIX.7-1:** INJ-05a; INJ-02g, INJ-10f, INJ-10u; INJ-01u, INJ-10g, INJ-10t; F4 INJ-02p; F5 INJ-10s; F1 INJ-01a; and at G1, INJ-06b and INJ-09e.
Candidates, ruled out and priced in D-FIX.7-1 (raw, ×3.4): F4 72 / 245; F5 75 / 255 (its seam is the run's meter); F1 about 200 / 680.
Cases: AC1 used (compared with the transport form); AC2 unused or default; AC3 resume/sweep; AC4 retry; AC5 eval subject (the named cut); AC6 static scan; AC7 the model option.
Mutants:
- M1–M4 are run, not committed: slot ignored, option ignored, every call named, option on by default.
- M5–M6 are committed in-memory mutants for AC6.
- No landed assertion changes. The census gains no entry. krn-221, the egress kit and the secret census run unchanged.
Versions (the gate confirms them):
- model 0.9.0, with `WIRE_VERSION` "0.9.0"; sdk 0.18.0.
- Peer ranges: sdk and model-aisdk `@heniochos/model` move to ^0.9.0; reference-agent `@heniochos/sdk` moves to ^0.18.0. No other package moves.
Size: 41 source + 232 cases = 273 raw, which is 928 at ×3.4 and 792 at ×2.9. At the measured rates it is 526–674 (491 at FIX.6's 1.8).
- Checkpoint: after the source, the helpers and AC1, about 106 raw, about 360 at ×3.4.
- Stop past about 407 measured lines; the whole-ticket ceiling is 900. Cut: AC5 moves to T100.
Points for you:
- (1) The price is 273/928, not the ruling's 208/707: that figure left out AC3–AC5 and the static scan.
- (2) The option form forces model 0.9.0 and two peer-range moves. A new export would be 0.8.1 with no range moved.
- (3) HOST-10v is a timing wrapper named in the leg data.
- (4) INJ-06b and INJ-09e (G1, the same hop) are added to D-FIX.7-1.
- (5) I propose notes for T103 and T105, which carry most of the conditions; they are beside the START's list.
- (6) No other DEFERRALS row takes a note at the close; D-FIX.7-1 cites each one.
- (7) INJ-01l (C0 plan path) and HOST-09c are not FIX.7's; my first notes listed them wrongly.
- (8) Placeholders: `<day>` (the `date -u +%F` form) is added beside `<date>` (the full stamp), matching FIX.6's line forms.
Validator: run once on 2026-12-14T19:25:52Z in tree mode on a fresh archive of 8eda3519, with every line placed at the insert.
- Exit 0, 0 violations, 140 warnings: 139 match accepted-warnings.txt, plus my one expected line, `~ reqindex: ticket 100e_FIX.7__scripted-response-slot.md stamps REQ-ARCH-1301 but the manifest index assigns it to 'deferred(spec)'`.
- PHASE LOG line: 1,627 bytes.
- The copy and the scratch directory are deleted; `test ! -e` confirms the scratch directory is gone.
harness: claude-code/claude-opus-5-5/xhigh