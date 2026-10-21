#!/bin/sh
# S1 spike (throwaway): container entry for the Linux leg. Runs as root only to install
# packages, then drops to the image's unprivileged "node" user for every measurement.
set -eu
REPS="$1"; WARMUP="$2"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq >/dev/null
apt-get install -y -qq --no-install-recommends bubblewrap socat ripgrep curl ca-certificates python3 procps >/dev/null 2>&1
chmod a+rwx /out
{
  echo "uname=$(uname -srm)"
  echo "lsm=$(cat /sys/kernel/security/lsm 2>/dev/null || echo unreadable)"
  echo "max_user_namespaces=$(cat /proc/sys/user/max_user_namespaces 2>/dev/null || echo unreadable)"
  echo "unprivileged_userns_clone=$(cat /proc/sys/kernel/unprivileged_userns_clone 2>/dev/null || echo absent)"
  echo "apparmor_restrict_unprivileged_userns=$(cat /proc/sys/kernel/apparmor_restrict_unprivileged_userns 2>/dev/null || echo absent)"
  echo "seccomp_status=$(grep -E '^Seccomp(_filters)?:' /proc/self/status | tr '\n' ' ')"
  echo "capeff_root=$(grep CapEff /proc/self/status | awk '{print $2}')"
  echo "bwrap=$(bwrap --version 2>&1)"
  echo "socat=$(socat -V 2>&1 | grep 'socat version' | head -1)"
  echo "rg=$(rg --version 2>&1 | head -1)"
  echo "curl=$(curl --version 2>&1 | head -1)"
  echo "python3=$(python3 --version 2>&1)"
  echo "node=$(node --version)"
  echo "debian=$(cat /etc/debian_version)"
} > /out/env.txt
exec runuser -u node -- node /spike/run.mjs --leg linux-inner --out /out --reps "$REPS" --warmup "$WARMUP"
