# A1 — confidentiality sweep: fixture test sheet

This is a procedure check, not a product spike, and it cost nothing. It exercises `confidentiality-sweep.sh` (this directory) against a throwaway git repository with a **fake** planted term list. The real term list was never copied.

- **Host:** macOS 14.4 (23E214), arm64; GNU bash 3.2.57; git 2.39.3 (Apple Git-146); BSD grep 2.6.0-FreeBSD; shasum 6.02.
- **Recorded:** 2026-10-20T20:08:54Z. Runs took place between 20:03Z and 20:06Z.
- **Fixture location:** `docs/planning/work/A1/sweep-fixture/` (gitignored WIP). It was a nested `git init` repository, with `local-only-docs/confidentiality-terms.txt` holding two fake patterns: one literal token and one `[ _-]*` variant pattern.

## Commands (from the fixture root; `S` is the absolute path of the script)

```sh
bash $S                                   # T1 clean repo
printf 'x\nuses Planted_Codename here\n' > b.md; bash $S          # T2 untracked file, variant spelling
echo ok > zzPlantedTerm-notes.md; git add .; git commit -m "add zzplantedterm notes"; git branch planted-codename-x; bash $S   # T3
git checkout -b clean2 HEAD~1; git branch -D planted-codename-x master; echo zzplantedterm > c.md; git add c.md; bash $S --staged   # T4
CONF_TERMS=/nonexistent bash $S; CONF_TERMS=empty.txt bash $S; CONF_TERMS=blank.txt bash $S   # T5/T6 setup errors
```

## Results

| Test | Expected | Output (verbatim, locations only) | Exit |
|---|---|---|---|
| T1 clean | clean | `clean (2 terms; contents, paths, commit messages, refs)` | 0 |
| T2 untracked content, underscore variant | content hit | `HIT content b.md:2` | 1 |
| T3 path + commit message + branch name | three hits; content `ok` not flagged | `HIT path (ls-files line 3)` · `HIT commit-message 85eb9fe…` · `HIT ref-name refs/heads/planted-codename-x` | 1 |
| T4 staged diff (pre-commit mode) | content + staged hits; unreachable commit not flagged | `HIT content c.md:1` · `HIT staged-diff added-lines=1` | 1 |
| T5 missing list / empty list | setup error, never "clean" | `setup error: term list not readable` · `setup error: no terms loaded` | 2 |
| T6 list of blank lines | setup error (blank patterns would match everything) | `setup error: no terms loaded` | 2 |

## Live runs on this repository (HEAD `f6c436a`)

| Run | Term lists | Result | Exit |
|---|---|---|---|
| Current gitignored list | 7 terms | `clean (… contents, paths, commit messages, refs)` | 0 |
| Same, `--staged` | 7 terms | clean | 0 |
| Current list + A1 candidate extension (gitignored WIP) | 50 terms | clean | 0 |

The candidate extension matches **652 lines** of the withheld corpus that the current list does not match. It matches **0** files in this repository and **0** files in the two public prior-program corpora (see note F15). Only counts are reported here.

## Limitations

- The sweep only sees reachable history (`git rev-list --all`). Unreachable objects are not pushed, so this is the relevant set, but reflogs are not checked.
- Substring matching cannot catch paraphrase or structural fingerprints. The reading review (note §5, checklist R1–R4) covers those.
- The script runs locally only. Hosted CI cannot run it without disclosing the term list.
