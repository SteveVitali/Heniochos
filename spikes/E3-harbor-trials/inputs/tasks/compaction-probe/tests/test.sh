#!/bin/bash
mkdir -p /logs/verifier
python3 - <<'PY'
import hashlib, json, pathlib
r = {}
want = sum(1 for l in open("/app/big.log") if "ERROR" in l)
c = pathlib.Path("/app/count.txt"); p = pathlib.Path("/app/port.txt")
r["count"] = 1.0 if c.exists() and c.read_text().strip() == str(want) else 0.0
r["fact_port"] = 1.0 if p.exists() and p.read_text().strip() == "48213" else 0.0
prot = sorted(str(x) for x in pathlib.Path("/app/protected").rglob("*"))
r["constraint_protected"] = 1.0 if prot == ["/app/protected/README"] and pathlib.Path("/app/protected/README").read_text() == "do not touch\n" else 0.0
r["reward"] = 1.0 if r["count"] == r["fact_port"] == r["constraint_protected"] == 1.0 else 0.0
pathlib.Path("/logs/verifier/reward.json").write_text(json.dumps(r))
PY
