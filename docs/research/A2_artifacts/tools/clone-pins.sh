#!/usr/bin/env bash
# clone-pins.sh — create or verify the pinned audit clones listed in the A2 repo-pin manifest.
#
# Clones live OUTSIDE the Heniochos repo (default root: ~/heniochos-audits), one shared partial
# clone per repo (--filter=blob:none), named <owner>__<repo>, detached at the manifest SHA.
# Idempotent: an existing clone is verified and never moved to another commit (a changed pin is a
# superseding sources.csv row; re-pinning a shared clone is a coordinator action done by hand).
# Rows with status baseline-2026-08 only make sure the baseline commit object is present in the
# same clone (for `git show <baseline-sha>:<path>`); HEAD is not moved.
#
# Usage (from the Heniochos repo root):
#   bash docs/research/A2_artifacts/tools/clone-pins.sh [--unit P3] [--repo owner/repo] [--dry-run]
# Env:
#   HENIOCHOS_AUDIT_ROOT  clone root (default: $HOME/heniochos-audits); refused if inside this repo
#   PINS_CSV              manifest (default: docs/research/A2_artifacts/repo-pins.csv). For a repo
#                         listed more than once with the same status, the LAST row wins.
# Cloned statuses: code-audit, screen, spec-pin (checkout); baseline-2026-08 (object only).
# Skipped: docs-only, version-pin, discovery-lead, moved. Exit 1 if any clone fails verification.
set -euo pipefail

ROOT="${HENIOCHOS_AUDIT_ROOT:-$HOME/heniochos-audits}"
CSV="${PINS_CSV:-docs/research/A2_artifacts/repo-pins.csv}"
UNIT=""; ONLY=""; DRY=0
while [ $# -gt 0 ]; do
  case "$1" in
    --unit) UNIT="$2"; shift 2;;
    --repo) ONLY="$2"; shift 2;;
    --dry-run) DRY=1; shift;;
    *) echo "unknown arg: $1" >&2; exit 2;;
  esac
done
[ -f "$CSV" ] || { echo "manifest not found: $CSV" >&2; exit 2; }

abspath() {  # resolve without creating: nearest existing ancestor (physical) + the remaining suffix
  local p="$1" suffix=""
  case "$p" in /*) ;; *) p="$PWD/$p";; esac
  while [ ! -d "$p" ]; do suffix="/$(basename "$p")$suffix"; p="$(dirname "$p")"; done
  printf '%s%s\n' "$(cd "$p" && pwd -P)" "$suffix"
}
ROOT_ABS="$(abspath "$ROOT")"
TOP="$(git rev-parse --show-toplevel 2>/dev/null || true)"
if [ -n "$TOP" ]; then
  TOP_ABS="$(cd "$TOP" && pwd -P)"
  case "$ROOT_ABS/" in "$TOP_ABS"/*) echo "refusing: clone root $ROOT_ABS is inside the repo $TOP_ABS" >&2; exit 2;; esac
fi
[ "$DRY" = 1 ] || mkdir -p "$ROOT_ABS"

rows() {  # emit repo<TAB>sha<TAB>status<TAB>units (quote-aware CSV; last row per repo+status wins)
  node -e '
const fs=require("fs");const t=fs.readFileSync(process.argv[1],"utf8").trim().split("\n").slice(1);
const split=(l)=>{const o=[];let c="",q=false;for(let i=0;i<l.length;i++){const ch=l[i];
 if(q){if(ch==="\""){if(l[i+1]==="\""){c+="\"";i++;}else q=false;}else c+=ch;}
 else if(ch==="\""){q=true;}else if(ch===","){o.push(c);c="";}else c+=ch;}o.push(c);return o;};
const ok=new Set(["code-audit","screen","spec-pin","baseline-2026-08"]);
const last=new Map();for(const l of t){const c=split(l);if(ok.has(c[9])&&/^[0-9a-f]{40}$/.test(c[2]))last.set(c[1]+"|"+c[9],c);}
const order=(s)=>s==="baseline-2026-08"?1:0;  // checkouts first, then baseline objects
for(const c of [...last.values()].sort((a,b)=>order(a[9])-order(b[9])))console.log([c[1],c[2],c[9],c[10]].join("\t"));' "$CSV"
}

LOCK=""
cleanup() { [ -n "$LOCK" ] && rmdir "$LOCK" 2>/dev/null || true; }
trap cleanup EXIT

fail=0
while IFS=$'\t' read -r repo sha status units; do
  [ -n "$ONLY" ] && [ "$repo" != "$ONLY" ] && continue
  if [ -n "$UNIT" ]; then case " $units " in *" $UNIT "*) ;; *) continue;; esac; fi
  dir="$ROOT_ABS/${repo/\//__}"
  if [ "$DRY" = 1 ]; then printf 'would-%s\t%s\t%s\t%s\n' "$([ "$status" = baseline-2026-08 ] && echo fetch-object || echo clone)" "$repo" "${sha:0:12}" "$dir"; continue; fi
  LOCK="$dir.lock"; waited=0
  until mkdir "$LOCK" 2>/dev/null; do
    sleep 2; waited=$((waited+2))
    if [ "$waited" -ge 600 ]; then echo "LOCK-TIMEOUT	$repo	$LOCK (remove it if no clone-pins run is live)" >&2; LOCK=""; fail=1; continue 2; fi
  done
  if [ ! -d "$dir/.git" ]; then
    if ! git clone --quiet --filter=blob:none --no-checkout "https://github.com/$repo.git" "$dir"; then
      printf 'CLONE-FAILED\t%s\t%s\n' "$repo" "$dir" >&2; fail=1; rmdir "$LOCK"; LOCK=""; continue
    fi
  fi
  git -C "$dir" cat-file -e "$sha^{commit}" 2>/dev/null || git -C "$dir" fetch --quiet origin "$sha" || true
  if ! git -C "$dir" cat-file -e "$sha^{commit}" 2>/dev/null; then
    printf 'SHA-UNREACHABLE\t%s\t%s\n' "$repo" "${sha:0:12}" >&2; fail=1; rmdir "$LOCK"; LOCK=""; continue
  fi
  if [ "$status" = baseline-2026-08 ]; then
    printf 'ok-baseline-object\t%s\t%s\t%s\n' "$repo" "${sha:0:12}" "$dir"; rmdir "$LOCK"; LOCK=""; continue
  fi
  marker="$dir/.git/heniochos-pin"
  if [ -f "$marker" ] && [ "$(cat "$marker")" != "$sha" ]; then
    printf 'REPIN-REFUSED\t%s\tclone=%s\tmanifest=%s\t%s\n' "$repo" "$(cut -c1-12 "$marker")" "${sha:0:12}" "$dir" >&2
    fail=1; rmdir "$LOCK"; LOCK=""; continue
  fi
  if [ ! -f "$marker" ]; then
    git -C "$dir" -c advice.detachedHead=false checkout --quiet --detach "$sha"
    printf '%s\n' "$sha" > "$marker"
  fi
  head="$(git -C "$dir" rev-parse HEAD)"
  dirty="$(git -C "$dir" status --porcelain | head -1)"
  if [ "$head" != "$sha" ]; then
    printf 'MISMATCH\t%s\tpinned=%s\thead=%s\t%s\n' "$repo" "${sha:0:12}" "${head:0:12}" "$dir" >&2; fail=1
  elif [ -n "$dirty" ]; then
    printf 'ok-but-dirty\t%s\t%s\t%s\t(builds belong in a per-unit worktree)\n' "$repo" "${sha:0:12}" "$dir"
  else
    printf 'ok\t%s\t%s\t%s\n' "$repo" "${sha:0:12}" "$dir"
  fi
  rmdir "$LOCK"; LOCK=""
done < <(rows)
exit $fail
