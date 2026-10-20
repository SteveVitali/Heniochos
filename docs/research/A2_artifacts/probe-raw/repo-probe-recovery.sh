#!/usr/bin/env bash
# A2 recovery: read-only GitHub metadata probe. Input: repo list on stdin (owner/repo, # comments).
# Output (stdout): TSV. Uses `gh api` only; never prints credentials.
set -u
printf 'requested\tfull_name\tdefault_branch\tarchived\tlicense\tlanguage\tpushed_at\thead_sha\thead_date\tlatest_release\trelease_date\tprobed_at\tdescription\n'
while read -r repo; do
  [ -z "$repo" ] && continue
  case "$repo" in \#*) continue;; esac
  meta=$(gh api "repos/$repo" --jq '[.full_name,.default_branch,(.archived|tostring),(.license.spdx_id // "none"),(.language // "-"),.pushed_at]|@tsv' 2>/dev/null)
  if ! printf '%s' "$meta" | grep -q '/'; then
    printf '%s\tNOT_FOUND\t\t\t\t\t\t\t\t\t\t%s\t\n' "$repo" "$(date -u +%FT%TZ)"; continue
  fi
  desc=$(gh api "repos/$repo" --jq '(.description // "") | gsub("[\t\n]";" ") | .[0:140]' 2>/dev/null)
  full=$(printf '%s' "$meta" | cut -f1); br=$(printf '%s' "$meta" | cut -f2)
  head=$(gh api "repos/$full/commits/$br" --jq '[.sha,.commit.committer.date]|@tsv' 2>/dev/null)
  printf '%s' "$head" | grep -Eq '^[0-9a-f]{40}' || head=$(printf 'HEAD_UNRESOLVED\t-')
  rel=$(gh api "repos/$full/releases/latest" --jq 'if .tag_name then [.tag_name,.published_at]|@tsv else empty end' 2>/dev/null || true)
  [ -z "$rel" ] && rel=$(printf 'none\t-')
  printf '%s\t%s\t%s\t%s\t%s\t%s\n' "$repo" "$meta" "$head" "$rel" "$(date -u +%FT%TZ)" "$desc"
done
