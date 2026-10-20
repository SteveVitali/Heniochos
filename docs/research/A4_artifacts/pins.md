# A4 pins and input hashes

Recorded 2026-10-20T20:12:12Z. Local-only inputs are identified by repository HEAD and file SHA-256 so a later reader with access can confirm the same bytes. Public pages are identified by the release tag or revision shown on the page at fetch time (see the note's sources.csv fragment).

## Repository HEADs

| Input | Path | HEAD | Commit date |
|---|---|---|---|
| HarnessHarness | local-only-docs/HarnessHarness | `7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec` | 2026-10-20T13:15:22-04:00 |
| Coding-agent-harness study | local-only-docs/coding-agent-harness-study | `098da71c8dbdcaf43de2b9cf5724307573ec31d5` | 2026-09-09T03:13:38-04:00 |
| Rhēma | /Users/stevenvitali/Rhēma | `59cd35b4f7ee02b0301ed68ec769984ba873d40e` | 2026-10-20T15:55:37-04:00 |
| Enargeia | /Users/stevenvitali/Enargeia | `811f97fd3ef75df15d07ddc00ec05b8553b053f0` | 2026-10-20T16:09:39-04:00 (HEAD at read time was `b72dd30e578c9eb609f763a4965849dbce4998d5`; `git diff b72dd30 811f97f -- docs/1_meta_plan.md` is empty) |
| Episteme | /Users/stevenvitali/Episteme | `a3d05b027bd70f031abd86ad30d9a7e53eabfc32` | 2026-10-07T19:11:20-04:00 |
| Eleutheria | /Users/stevenvitali/Eleutheria | `c965d6fbfd5879a6aa57ac6cf0be5c964ffd26ff` | 2026-10-20T13:26:14-04:00 |

## File SHA-256 (files cited by line in the note)

```
971babe92a7c2e48e6387c6951a88efca2ea55fbf0171a704e391623e0239ad8  HarnessHarness/README.md
bc1337250efbd151de4fd574eaff14aaecb654375b414de88f6ed7ec895e0934  HarnessHarness/AGENTS.md
aad3583fb71884a538c27a09454c1687e02e95d60087dedab9f780eb24e1b1cd  HarnessHarness/docs/3_MetaHarness_Meta_Plan_and_Research_Ledger.md
74b35fce6988b21edbf55304512724f5dc282087f76c3b4ce3753aac9a8be54b  HarnessHarness/spec/READINESS_REPORT.md
1e68cb1d3ddde00b90407a24763a297206241c9635e1312abb01cf959a51897d  HarnessHarness/spec/CANONICAL_SPEC.md
c71bd7ff70f037ab2a688766ac9a36c856b6a3640276c2166da2717894c22354  HarnessHarness/docs/build/OPERATIONAL_READINESS.md
135324046c497f2ac97f00b8c98a0330cf1cbf65776d2f65266e69e3117c9c4b  HarnessHarness/docs/build/CAPSTONE_GAP_ANALYSIS.md
2b8051b770b4deb5e09168571b1a9633b5c20de18971ae83c45430c99612695e  HarnessHarness/docs/tickets/00_MANIFEST.md
dd313ebf8cea4c3382e5449507c88fe24dcef78d4802c5073720d7028a4bf7ff  HarnessHarness/docs/build/BACKLOG.md
1117df3ba9d3c757cae9d5fd947fd3f0e30582939026c1a274feef68d40bb800  HarnessHarness/research/decisions/ADR-0050.md
29918c550f645775fc42f1f9108badff5087c59d3c41be24fb377903d55939c4  coding-agent-harness-study/README.md
be3da82571d16368553f67431b4534193bdcd8702d5083ef570c8274fa01096d  coding-agent-harness-study/research/00-scope.md
b236a39c2db7f3abf3f486875b28af10b3e3489716f94d06994f05948c2a128b  coding-agent-harness-study/research/02-comparison-matrix.md
5aab1128902fce945d6a59cec8bac752a716b64e380479b911414cefea380b29  coding-agent-harness-study/research/03-opencode.md
d0ba6208c13035779c29ae4e0a9f19a176cc6cc72aa078b40bb677db5b26db1d  coding-agent-harness-study/research/04-goose.md
b97b0b2a5ac67d1b3d39cb794739d61e0f8aae2253e0ae790458de814855a85d  coding-agent-harness-study/research/12-final-synthesis.md
4d768ca116d7a7f954c847faa42f64237dd9d3e742ac19d2397aba219b39e284  Enargeia/docs/1_meta_plan.md
5abd82cd76f28409c04cb83304483044e4c48441f04bcbd37ec597790ca715df  Eleutheria/docs/research/_meta/GAP_ANALYSIS.md
332f2bb11aa9fd6cab5dee98c912ecea53251f37b6b445433892b73fd5912ef7  Episteme/docs/build/planning/2026-09-30_planning-ledger.md
8899e31cf57b03274465f19ad8513e7e92fdb17976c1cc25872115ff4fd57284  Episteme/AGENTS.md
0f45758c0c59abcacae1ebb69776d6a8622968c76d1e03e29dc266d1829c7c2b  Rhēma/docs/2_research-and-design-ledger.md
651a6a856863a65e22cc264516feb31dcd64ac196d0b2a0005565cdcdc4cf3a9  Rhēma/docs/5_round2-ledger.md
7cb5afcf446f303e2c72720c3dd8b212c6e48374b005e43ed890d488d69b3cfa  Rhēma/docs/adr/ADR-016-browser-journey-acceptance.md
795114798c3bb91245ed1776e03f06392c51583d64ba9b5dc472628ff0638150  Rhēma/docs/adr/ADR-015-research-integrity-unverified-delivery.md
a41b1eebae662eec2be069a15db45814e446fddcab3c8c3515585845bca60837  Rhēma/AGENTS.md
```

## Measurement

- HarnessHarness Rust line count: `find crates -name '*.rs' | xargs cat | wc -l` at the HEAD above → 622,389 (run from local-only-docs/HarnessHarness, 2026-10-20).
- Review-finding lens counts (F6): lens prefixes of rows L121–L180 of spec/READINESS_REPORT.md → contradiction 21 + editorial 9 = 30; completeness 20 + dag 14 = 34; traceability 3 + lcd 6 = 9; total 73.
