REVIEW REVISE. I found 1 blocking and 4 advisory findings. Every SHA256 matches, and `review-4.md` is 8415406a…, the hash the dispositions cite. I wrote no file: I used `git show` and `ls-tree` at 4352c97, ran `bash -n` from stdin, and ran a pipe test over 4352c97 blobs.

All six of round 4's texts are in place, word for word, checked by fixed-string match:
- the root config-file check at 066a:270, and the ninth mutation at :288. The list at :280–288 has nine items, and AC3 (:434) says nine. The "nine" in AC4 and :216 is T60a's own nine cases, a different count, which is also correct;
- the T65a lint line at coordinator-changes:116 and its comment at :107. The old "not gated" line is gone;
- the Return opening at :52. Its old text occurs once, at line 70 of both prompts;
- the receipt order in § 8's intro, which matches every row's receipt time;
- the depth reading in § 8.8, which agrees with 066a:119;
- the two softened behaviour claims at 066a:255 and 066b:56.

Nothing around the edits broke. No item was renumbered. At 4352c97 no extra config file and no `prettier` key exists, so the new check starts green. The anchors match boundary.sh:50–51 and land.sh:13 byte for byte, and both drafted blocks parse under /bin/bash 3.2 once patched in.

1. **BLOCKING. The TIGHTEN check can stop falsely at T65a's own boundary.** This line dates from round 3. coordinator-changes:137 pipes `git show "$PREV:$CONTRACT"` into `grep -qF` under `set -o pipefail`. grep exits at the first match, git (writing 16 KiB at a time) takes SIGPIPE, and the pipeline returns 141, so the boundary STOPs. On 4352c97 blobs under bash 3.2: a 49,808-byte blob failed 1 time in 60 (0 in 60 with a grep that reads to the end), and the 160 KB LEDGER.md failed 40 times in 40. T65a's contract is 50,824 bytes, all seven style file names are in its first 16 KB, and the loop runs once per changed file, seven times. Change: on :137, replace `grep -qF -- "$f"` with `grep -F -- "$f" >/dev/null`. Line :133 is safe, because its input is one line.
2. **ADVISORY. The error-path exception exists only at 066b:56.** 066b:18 and :79, 066c:21 and :82, and 066a:24 and :411 still forbid any behaviour change. Change:
   - 066b:18 and 066c:21 to "- **Unchanged:** behaviour (except a correctness-class fix that changes an error path, recorded per site; T65b deliverable 1), public APIs, package versions and the lint and format configuration.";
   - 066b:79 and 066c:82 to "- **Behaviour, APIs and versions.** Any behaviour change other than such an error-path fix, and any public API, schema, registry, API report, version or peer-range change.";
   - 066a:24 to "- **Unchanged:** behaviour (except a correctness-class fix recorded per site, deliverable 9), public APIs and package versions.";
   - 066a:411 to "- **Any behaviour change** to the code, other than deliverable 9's recorded correctness-class sites."
3. **ADVISORY. "Nested" no longer describes the check**, which now also catches a second root file. Change the label at 066a:270 to "**Other config files**". In § 8.9's items, change "and any nested ESLint or Prettier configuration file (none may exist)" to "and any other ESLint or Prettier configuration file, at the root or nested (none may exist)".
4. **ADVISORY. The revision records are incomplete.** ledger-lines.md:4–7 does not list round 4, though round 4 edited it. Add "- **Revision 4** (2026-11-19T06:08:48Z) applies review-4 findings 4 and 6.", and change "records all three" to "records all four". In coordinator-changes.md, Revision 4 (:6) comes before Revision 3 (:7); swap the two lines.
5. **ADVISORY. Two guards can never fire.** Under `set -euo pipefail`, a contract lookup that matches no file makes the script exit silently with status 1 (tested in bash 3.2). So `[ -n "$CONTRACT" ]` (:135) and `[ -n "$C" ]` (:173) never run. Every chain ticket has a contract, so this cannot happen in practice. Optionally, end the substitutions at :125 and :172 with `| head -1 || true)"`.