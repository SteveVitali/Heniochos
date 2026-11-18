#!/usr/bin/env bash
# A1 — confidentiality sweep (proposed procedure; read-only).
#
# Run from the repo root before every commit and before any push:
#   bash docs/planning/tools/confidentiality-sweep.sh
#   CONF_TERMS="local-only-docs/confidentiality-terms.txt:<extra gitignored list>" bash …   # several lists
#   bash … --staged      # pre-commit mode: also sweep the added lines of the staged diff
#
# Term lists are gitignored and stay on this machine. The sweep therefore runs locally
# (pre-commit / pre-push / coordinator acceptance / O4), never in hosted CI.
# Output names locations only (surface + file + line number, or commit id / ref name).
# It never prints matched text, so the output can be pasted into notes and reports.
# Exit: 0 clean · 1 hits · 2 setup error (a missing or empty term list is an error, never a pass).
set -uo pipefail

IFS=':' read -r -a LISTS <<< "${CONF_TERMS:-local-only-docs/confidentiality-terms.txt}"
pat=$(mktemp)
trap 'rm -f "$pat"' EXIT
for t in "${LISTS[@]}"; do
  [ -r "$t" ] || { echo "setup error: term list not readable: $t" >&2; exit 2; }
  sed -e '/^[[:space:]]*$/d' -e '/^#/d' "$t" >> "$pat"   # blank lines would match everything; '#' lines are comments
done
[ -s "$pat" ] || { echo "setup error: no terms loaded" >&2; exit 2; }

hits=0
report() { echo "HIT $*"; hits=1; }

# Lockfiles (operator ruling, DECISIONS Q-23 2026-11-12 sweep addendum): integrity and checksum hashes are computed,
# opaque values, so a term match lying wholly inside one is a chance match. In lockfiles only, those tokens are masked
# before matching; package names, versions, URLs and every other file and surface stay fully swept.
LOCK_RE='(^|/)(pnpm-lock\.yaml|package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|Cargo\.lock)$'
LOCK_SPEC=(':(glob)**/pnpm-lock.yaml' ':(glob)**/package-lock.json' ':(glob)**/npm-shrinkwrap.json' ':(glob)**/yarn.lock' ':(glob)**/Cargo.lock')
EXCL_SPEC=(); for s in "${LOCK_SPEC[@]}"; do EXCL_SPEC+=(":(exclude,glob)${s#:(glob)}"); done
mask_hashes() {
  sed -E -e 's#(sha1|sha256|sha384|sha512)-[A-Za-z0-9+/]{16,}={0,2}#\1-MASKED#g' \
         -e 's#"[0-9a-f]{40,128}"#"MASKED"#g' -e "s#'[0-9a-f]{40,128}'#'MASKED'#g" -e 's@#[0-9a-f]{40,128}@#MASKED@g'
}

# 1. Contents of tracked files and untracked-but-not-ignored files (what the next commit could add).
while IFS= read -r -d '' f; do
  [ -f "$f" ] || continue
  if printf '%s\n' "$f" | grep -Eq "$LOCK_RE"; then
    while IFS= read -r ln; do report "content $f:$ln"; done \
      < <(mask_hashes < "$f" | grep -niaf "$pat" | cut -d: -f1)
  else
    while IFS= read -r ln; do report "content $f:$ln"; done \
      < <(grep -niaf "$pat" -- "$f" | cut -d: -f1)
  fi
done < <(git ls-files -z --cached --others --exclude-standard)

# 2. File and directory paths.
while IFS= read -r n; do report "path (ls-files line $n)"; done \
  < <(git ls-files --cached --others --exclude-standard | grep -nif "$pat" | cut -d: -f1)

# 3. Commit messages on every ref, and ref names (branches, tags, remotes).
while IFS= read -r c; do
  git log -1 --format=%B "$c" | grep -qif "$pat" && report "commit-message $c"
done < <(git rev-list --all)
while IFS= read -r r; do report "ref-name $r"; done \
  < <(git for-each-ref --format='%(refname)' | grep -if "$pat")
while IFS= read -r r; do
  git for-each-ref --format='%(contents)' "$r" | grep -qif "$pat" && report "tag-message $r"
done < <(git for-each-ref --format='%(refname)' refs/tags)

# 4. Optional pre-commit mode: added lines of the staged diff.
if [ "${1:-}" = "--staged" ]; then
  n=$(git diff --cached -U0 -- . "${EXCL_SPEC[@]}" | grep '^+' | grep -v '^+++' | grep -cif "$pat" || true)
  m=$(git diff --cached -U0 -- "${LOCK_SPEC[@]}" | grep '^+' | grep -v '^+++' | mask_hashes | grep -cif "$pat" || true)
  [ "${n:-0}" -gt 0 ] && report "staged-diff added-lines=$n"
  [ "${m:-0}" -gt 0 ] && report "staged-diff lockfile added-lines=$m"
fi

# 5. local-only-docs must never be tracked.
[ "$(git ls-files -- local-only-docs | wc -l | tr -d ' ')" = "0" ] || report "tracked local-only-docs entries exist"
[ -z "$(git log --all --format=%H -- local-only-docs | head -1)" ] || report "local-only-docs appears in history"

if [ "$hits" -eq 0 ]; then echo "clean ($(wc -l < "$pat" | tr -d ' ') terms; contents, paths, commit messages, refs)"; fi
exit "$hits"
