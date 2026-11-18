#!/usr/bin/env python3
"""Read exact source objects; generate bounded, LF-only byte-comparison evidence."""
import csv
import hashlib
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parent
CLONE = pathlib.Path.home() / "heniochos-audits/huggingface__OpenEnv"
PINS = (
    "c696fe24f754d40dfed5f93a0c3c0fbd53d08c6c",
    "21fbb0ecb2a3e74110b59cf38a1b195decc75c88",
)
PATHS = (
    "src/openenv/validation/graders/__init__.py",
    "src/openenv/validation/graders/runtime/__init__.py",
    "src/openenv/validation/graders/runtime/basic.py",
    "src/openenv/validation/graders/runtime/network.py",
    "src/openenv/validation/graders/static/__init__.py",
    "src/openenv/validation/graders/static/manifest.py",
    "src/openenv/validation/runner.py",
    "rfcs/008-environment-auto-validation.md",
    "tests/test_validation/test_runtime_execution.py",
)
rows = []
for pin in PINS:
    for path in PATHS:
        data = subprocess.check_output([
            "git", "-c", "gc.auto=0", "-C", str(CLONE), "show", f"{pin}:{path}"
        ])
        blob = hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()
        stamp = subprocess.check_output(["date", "-u", "+%FT%TZ"], text=True).strip()
        rows.append(["huggingface/OpenEnv", pin, path, blob,
                     hashlib.sha256(data).hexdigest(), len(data.splitlines()), stamp])
with (ROOT / "source-file-comparison.csv").open("w", newline="", encoding="utf-8") as f:
    writer = csv.writer(f, lineterminator="\n")
    writer.writerow(["repository", "pin", "path", "git_blob", "sha256", "lines", "measured_at"])
    writer.writerows(rows)
equal = sum(rows[i][3:6] == rows[i + len(PATHS)][3:6] for i in range(len(PATHS)))
print(f"Compared {len(PATHS)} exact file pairs: {equal} identical; {len(rows)} rows; LF CSV.")
if equal != len(PATHS):
    raise SystemExit(1)
