#!/usr/bin/env bash
# Local-input integrity manifest (read-only). Promoted from docs/research/A1_artifacts/hash-local-inputs.sh
# (frozen original) by operator ruling Q-60 (2026-11-10): the confidentiality term list is reported by
# presence and term count only, never by digest or byte length, so the output cannot confirm guessed terms.
#
# Run from the Heniochos repo root:
#   bash docs/planning/tools/hash-local-inputs.sh            # top-level corpora
#   bash docs/planning/tools/hash-local-inputs.sh --key      # plus key files of the named corpora
#
# Never writes anything (it only runs find/shasum/git read commands).
# Top-level entries of local-only-docs/ that are NOT on the NAMED allowlist are
# printed under an opaque label ("withheld-<n>") with a file count and an
# aggregate hash only. Their names and inner paths are never printed, so the
# output can be pasted into committed notes and audit reports (O4).
#
# Aggregate hash = SHA-256 of the LC_ALL=C-sorted "sha256  ./relative/path" manifest
# of every regular file in the directory, excluding .git/ and .DS_Store.
set -euo pipefail

ROOT="local-only-docs"
NAMED=" HarnessHarness coding-agent-harness-study confidentiality-terms.txt "

agg() {
  ( cd "$1" && find . -type f -not -path './.git/*' -not -name '.DS_Store' -print0 \
      | LC_ALL=C sort -z | xargs -0 shasum -a 256 ) | shasum -a 256 | cut -d' ' -f1
}
count() {
  find "$1" -type f -not -path '*/.git/*' -not -name '.DS_Store' | wc -l | tr -d ' '
}
gitpin() {
  if [ -d "$1/.git" ]; then
    local head dirty
    head=$(git -C "$1" rev-parse HEAD)
    dirty=$(git -C "$1" status --porcelain | wc -l | tr -d ' ')
    printf 'git=%s dirty_entries=%s' "$head" "$dirty"
  else
    printf 'git=none'
  fi
}

echo "# root=$ROOT generated_at=$(date -u +%FT%TZ)"
n=0
named_lines=""
withheld_lines=""
while IFS= read -r e; do
  [ "$e" = ".DS_Store" ] && continue
  p="$ROOT/$e"
  case "$NAMED" in
    *" $e "*) label="$e" ;;
    *) n=$((n + 1)); label="withheld-$n" ;;
  esac
  if [ -d "$p" ]; then
    if [ "${label#withheld-}" != "$label" ]; then
      line="$label dir files=$(count "$p") aggregate_sha256=$(agg "$p") git=withheld"
    else
      line="$label dir files=$(count "$p") aggregate_sha256=$(agg "$p") $(gitpin "$p")"
    fi
  else
    if [ "$e" = "confidentiality-terms.txt" ]; then
      # Q-60: never a digest or byte length of the term list; presence and term count only.
      line="$label file present terms=$(grep -c . "$p" | tr -d ' ')"
    else
      line="$label file sha256=$(shasum -a 256 "$p" | cut -d' ' -f1) bytes=$(wc -c < "$p" | tr -d ' ')"
    fi
  fi
  case "$label" in
    withheld-*) withheld_lines="$withheld_lines$line"$'\n' ;;
    *) named_lines="$named_lines$line"$'\n' ;;
  esac
done < <(cd "$ROOT" && LC_ALL=C ls -1A)
printf '%s' "$named_lines" "$withheld_lines"

if [ "${1:-}" = "--key" ]; then
  echo "# key files of named corpora (sha256  path)"
  for f in \
    HarnessHarness/README.md \
    HarnessHarness/AGENTS.md \
    HarnessHarness/docs/README.md \
    HarnessHarness/docs/1_harness_engineering_frontier_report.md \
    HarnessHarness/docs/2_Harness_Engineering_Genealogy_Anatomy_2026_Frontier_v2.md \
    HarnessHarness/docs/3_MetaHarness_Meta_Plan_and_Research_Ledger.md \
    HarnessHarness/spec/CANONICAL_SPEC.md \
    HarnessHarness/spec/READINESS_REPORT.md \
    HarnessHarness/research/LEDGER.md \
    HarnessHarness/research/TEMPLATES.md \
    HarnessHarness/docs/build/OPERATIONAL_READINESS.md \
    HarnessHarness/docs/build/LEDGER.md \
    HarnessHarness/docs/build/BUILD_INDEX.md \
    HarnessHarness/docs/tickets/DEFERRALS.md \
    coding-agent-harness-study/README.md \
    coding-agent-harness-study/METHODOLOGY.md \
    coding-agent-harness-study/PROMPT.md \
    coding-agent-harness-study/research/00-scope.md \
    coding-agent-harness-study/research/02-comparison-matrix.md \
    coding-agent-harness-study/research/11-evidence-ledger.md \
    coding-agent-harness-study/research/12-final-synthesis.md \
    ; do
    if [ -f "$ROOT/$f" ]; then shasum -a 256 "$ROOT/$f"; else echo "MISSING  $ROOT/$f"; fi
  done
  echo "# sub-tree aggregates of named corpora"
  for d in HarnessHarness/docs/adr HarnessHarness/research/decisions HarnessHarness/spec/sections \
           HarnessHarness/research/dossiers HarnessHarness/research/synthesis HarnessHarness/research/registers \
           HarnessHarness/crates coding-agent-harness-study/research; do
    if [ -d "$ROOT/$d" ]; then echo "$d files=$(count "$ROOT/$d") aggregate_sha256=$(agg "$ROOT/$d")"; else echo "MISSING $d"; fi
  done
fi
