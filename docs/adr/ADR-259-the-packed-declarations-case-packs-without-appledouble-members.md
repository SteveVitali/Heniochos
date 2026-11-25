# ADR-259: The packed-declarations case packs without AppleDouble members

- **Status:** Accepted
- **Date:** 2026-11-25
- **Ticket:** T77a
- **Rulings:** coordinator ruling 3 for T77a, under the operator's answer for host-caused fixes inside T77a (addendum 7, "Fix inside T77a (Recommended)"). It amends T9's REQ-POS-325 case in `tooling/test/api-report.test.mjs`, not its assertion.
- **Requirement ids:** REQ-POS-325 (packed reports and declarations equal the committed ones), as that case holds it at fixture layer. No requirement's meaning changes.
- **Spec:** none names the case's stand-in packer.

## Context

Since the 2026-11-25 resume, every file a process on the build host writes carries `com.apple.provenance`: a shell `echo`, the toolchain's Node and `/bin/cp` alike. `xattr -cr` cannot remove it. Files written on 2026-11-21 lack it. This followed the XProtect update and reboot of 2026-11-23 that ADR-258 records.

T77a's gate run 4 failed `tooling/test/api-report.test.mjs` › "over the composed build, the packed reports and declarations equal the committed ones (REQ-POS-325)" on both Node lines. The finding was `packed-declarations-differ` at `packages/contracts/dist/._index.d.ts` and `dist/run/._index.d.ts`. The case passed in gate run 2 on 2026-11-21, and neither it nor `tooling/api` changed.

**The diagnosis** (coordinator ruling 3, step 1; a temporary test reusing the case's helpers, deleted after one run):
- **No `._*` file is on disk.** The fixture's `dist/` holds `index.d.ts` and `run/index.d.ts` only: after the fixture is written, after `writeApi`, and in the stage copy.
- **The case's stand-in packer synthesizes them.** It is the system `/usr/bin/tar -czf` that the case runs over its stage. For each file with an extended attribute it writes an AppleDouble member (`._package`, `package/._dist`, `package/api/._run.api.json`, …), which the harness's own tar reader (`describeArtifact`) lists. macOS `tar -tzf` folds those members back into metadata when listing, so a listing with the system tar shows none.
- **`COPYFILE_DISABLE=1` is honoured.** The same `tar -czf` with it writes no `._*` member.
- **A real pack is not affected.** A temporary copy of the built `packages/contracts` (package.json, dist, api, LICENSE, NOTICE, every file carrying the attribute) was packed with the toolchain's `pnpm pack --pack-destination`. The tarball had 223 entries and no `._*` member, with or without `COPYFILE_DISABLE`: pnpm writes its tarball with its own tar, not the system one. So the build does not publish AppleDouble members on this host.

## Decision

The case's stand-in packer runs the system `tar` with `childEnv({ COPYFILE_DISABLE: "1" })`, as the repo's shared helper `tgz` (`tooling/test/repo.mjs`) and `archive.test.mjs` already do. So the stand-in matches `pnpm pack`, which writes no AppleDouble member. The equality assertion, `checkPacked`, and everything in `tooling/api` are unchanged. The members are prevented at the stand-in, not filtered from what the check reads.

## Consequences

- The case is green again on this host, and it still fails a packed report or declaration that differs (its stale-pack half is unchanged).
- **Same-class children that pass today.** `tooling/test/licence-fixtures.mjs:84` and `tooling/test/lv11.test.mjs:27` also run `tar -czf` without `COPYFILE_DISABLE`. They passed in gate run 4, so they are not changed here. The LEDGER finding names them.
- The release gate's pack check re-measures real packs on the release host (the LEDGER finding; owner the release-gate ticket, with T121).

## Alternatives considered

- **Excluding `._*` entries in `checkPacked` or `describeArtifact`:** that would weaken the publication check and hide a real defect if one appeared. Refused by ruling 3.
- **Stripping the attribute before packing:** not possible, because `xattr -cr` does not remove `com.apple.provenance`.
- **Switching the stand-in to `pnpm pack`:** a larger change to T9's case, beyond this fix.

## Revisit trigger

- The release host's pack check finds an AppleDouble member in a real tarball: the pack harness then gains the prevention and a no-`._*` test, as ruling 3's other branch describes.
- One of the two same-class tar children above starts failing.
