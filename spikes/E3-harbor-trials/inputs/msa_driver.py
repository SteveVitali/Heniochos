# THROWAWAY (E3 spike). Hosts mini-swe-agent 2.4.6 as a subprocess control arm.
# Boundary: one JSON request on stdin, one JSON result line on stdout (prefixed "E3RESULT ").
# Uses the shipped DefaultAgent, the shipped `mini.yaml` templates and the shipped DockerEnvironment;
# the only changes are the image, the container's run_args (internal network, spike labels, no --rm)
# and the model route (api_base = the broker, api_key = a per-trial session token).
import json
import sys
import time
from pathlib import Path

import yaml
from minisweagent.agents.default import DefaultAgent
from minisweagent.config import builtin_config_dir
from minisweagent.environments.docker import DockerEnvironment
from minisweagent.models import get_model

req = json.loads(sys.stdin.read())
mini = yaml.safe_load((builtin_config_dir / "mini.yaml").read_text())
agent_cfg = {k: v for k, v in mini["agent"].items() if k != "mode"}
agent_cfg.update(step_limit=req["step_limit"], cost_limit=req["cost_limit"],
                 wall_time_limit_seconds=req["wall_s"], output_path=Path(req["traj"]))
env = DockerEnvironment(image=req["image"], cwd=req["workdir"], timeout=120,
                        run_args=req["run_args"], env=mini["environment"]["env"])
env.cleanup = lambda: None  # the host runner verifies, then removes the container itself
model_cfg = {k: v for k, v in mini["model"].items()}
model_cfg["model_kwargs"] = {**model_cfg.get("model_kwargs", {}), "api_base": req["api_base"],
                             "api_key": req["token"], "max_tokens": req["max_tokens"]}
model = get_model(req["model"], model_cfg)
agent = DefaultAgent(model, env, **agent_cfg)
t0 = time.time()
exit_status, submission, err = None, None, None
try:
    info = agent.run(req["instruction"])
    exit_status, submission = info.get("exit_status"), info.get("submission")
except Exception as e:  # noqa: BLE001 - recorded, not swallowed: exit_status carries the class name
    exit_status, err = type(e).__name__, str(e)[:300]
print("E3RESULT " + json.dumps({
    "exit_status": exit_status, "submission_len": len(submission or ""), "error": err,
    "container_id": env.container_id, "n_calls": agent.n_calls, "cost": agent.cost,
    "wall_s": round(time.time() - t0, 3)}), flush=True)
