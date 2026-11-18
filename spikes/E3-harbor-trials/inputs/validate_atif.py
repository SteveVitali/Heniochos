# THROWAWAY (E3 spike). Validate TS-produced ATIF files with Harbor 0.24.0's reference Pydantic
# model, and convert mini-swe-agent's native trajectories with Harbor's own converter.
# Input: JSON list of {"kind": "atif"|"msa", "path": ...} on stdin. Output: one JSON line per file.
import json
import sys
from pathlib import Path

from harbor.agents.installed.mini_swe_agent import convert_mini_swe_agent_to_atif
from harbor.models.trajectories import Trajectory

for item in json.loads(sys.stdin.read()):
    p = Path(item["path"])
    try:
        data = json.loads(p.read_text())
        if item["kind"] == "msa":
            t = convert_mini_swe_agent_to_atif(data, session_id=p.parent.name)
            Path(str(p).replace("msa.traj.json", "msa.atif.json")).write_text(json.dumps(t.to_json_dict(), indent=1))
        else:
            t = Trajectory.model_validate(data)
        print(json.dumps({"path": str(p), "ok": True, "schema": t.schema_version, "steps": len(t.steps)}))
    except Exception as e:  # noqa: BLE001 - the error class and message are the result
        print(json.dumps({"path": str(p), "ok": False, "error": f"{type(e).__name__}: {str(e)[:400]}"}))
