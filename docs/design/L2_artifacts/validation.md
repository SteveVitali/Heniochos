# L2 recovery validation

Recorded: 2026-11-01T20:51:19Z
Primary note SHA-256: `b48a5146641f8746b7b008c17b7ea77298f5290765b9b60f6c72268cdbbc4a5e`

These are static planning-packet checks, not runtime conformance or acceptance. No installs, Python ecosystem execution, Docker or paid calls.

## citations

Command: `node docs/planning/tools/check-citations.mjs docs/design/L2_python_interop.md --allow stanfordnlp/dspy@661b2f1a25218f3b44aa125384d11d5508316ecb`

Completed: 2026-11-01T20:51:08Z; exit 0; PASS.

```text
OK	harbor-framework/harbor@96ff9c6db90c:src/harbor/models/task/config.py#L580-L607	
OK	harbor-framework/harbor@96ff9c6db90c:src/harbor/models/task/verifier_mode.py#L15-L31	
OK	harbor-framework/harbor@96ff9c6db90c:src/harbor/models/trial/error_policy.py#L14-L48	
OK	harbor-framework/harbor@96ff9c6db90c:src/harbor/models/trial/result.py#L117-L128	
OK	harbor-framework/harbor@96ff9c6db90c:src/harbor/verifier/verifier.py#L167-L193	
OK	harbor-framework/harbor@96ff9c6db90c:src/harbor/verifier/verifier.py#L295-L306	
OK	UKGovernmentBEIS/inspect_ai@e3310b753cd2:src/inspect_ai/_eval/task/task.py#L88-L125	
OK	UKGovernmentBEIS/inspect_ai@e3310b753cd2:src/inspect_ai/log/_log.py#L565-L575	
OK	UKGovernmentBEIS/inspect_ai@e3310b753cd2:src/inspect_ai/log/_log.py#L1322-L1345	
OK	UKGovernmentBEIS/inspect_ai@e3310b753cd2:src/inspect_ai/agent/_bridge/sandbox/bridge.py#L52-L91	
OK	UKGovernmentBEIS/inspect_ai@e3310b753cd2:src/inspect_ai/util/_sandbox/environment.py#L203-L214	
OK	PrimeIntellect-ai/verifiers@c5fd0582ed76:verifiers/v1/tasksets/harbor/taskset.py#L1-L15	
OK	PrimeIntellect-ai/verifiers@c5fd0582ed76:verifiers/v1/tasksets/harbor/taskset.py#L391-L418	
OK	PrimeIntellect-ai/verifiers@c5fd0582ed76:verifiers/v1/tasksets/harbor/taskset.py#L420-L448	
OK	PrimeIntellect-ai/verifiers@c5fd0582ed76:verifiers/v1/tasksets/harbor/taskset.py#L456-L474	
OK	PrimeIntellect-ai/verifiers@c5fd0582ed76:verifiers/v1/tasksets/harbor/taskset.py#L743-L755	
OK	stanfordnlp/dspy@661b2f1a2521:dspy/predict/flex/flex.py#L19-L44	
OK	stanfordnlp/dspy@661b2f1a2521:dspy/predict/flex/bridge.py#L91-L104	
OK	stanfordnlp/dspy@661b2f1a2521:dspy/predict/flex/bridge.py#L130-L161	
OK	stanfordnlp/dspy@661b2f1a2521:dspy/primitives/local_interpreter.py#L47-L61	
OK	stanfordnlp/dspy@661b2f1a2521:dspy/primitives/local_interpreter.py#L187-L217	
OK	stanfordnlp/dspy@661b2f1a2521:dspy/primitives/local_interpreter.py#L265-L294	
OK	stanfordnlp/dspy@661b2f1a2521:dspy/teleprompt/gepa/gepa.py#L399-L421	
OK	stanfordnlp/dspy@661b2f1a2521:dspy/teleprompt/gepa/gepa.py#L545-L561	
OK	stanfordnlp/dspy@661b2f1a2521:dspy/teleprompt/gepa/gepa_utils.py#L208-L239	
OK	stanfordnlp/dspy@661b2f1a2521:dspy/teleprompt/gepa/gepa_utils.py#L301-L310	
OK	OpenHands/software-agent-sdk@0996c33916c2:openhands-agent-server/openhands/agent_server/conversation_router.py#L360-L382	
OK	OpenHands/software-agent-sdk@0996c33916c2:openhands-agent-server/openhands/agent_server/conversation_router.py#L408-L437	
OK	OpenHands/software-agent-sdk@0996c33916c2:openhands-agent-server/openhands/agent_server/sockets.py#L106-L125	
OK	OpenHands/software-agent-sdk@0996c33916c2:openhands-agent-server/openhands/agent_server/sockets.py#L134-L168	
OK	OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/agent/acp_agent.py#L1606-L1623	
OK	OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/agent/acp_agent.py#L3093-L3104	
check-citations: 32 unique citation(s), 0 failure(s)
```

## csv

Command: `node docs/planning/tools/coordinator/csvcheck.mjs docs/design/L2_python_interop.md L2`

Completed: 2026-11-01T20:51:08Z; exit 0; PASS.

```text
sources.csv: 18 rows; superseding 0 []; new 18
findings.csv: 15 rows; superseding 7 [FND-P4-007 FND-P4r1-007 FND-K7-003 FND-E3-008 FND-L3-003 FND-L3-009 FND-I2-001]; new 8
observation-obligations.csv: 5 rows; superseding 3 [OBS-K4-003 OBS-I2-001 OBS-L3-004]; new 2
resource-log.csv: 3 rows; superseding 3 [L2 L2 L2]; new 0
```

## landing

Command: `node docs/planning/tools/coordinator/landcheck.mjs docs/design/L2_python_interop.md L2`

Completed: 2026-11-01T20:51:08Z; exit 0; PASS.

```text
landcheck: 0 row(s) name done units (references in parentheses can be fine; landings that assign work must not)
```

## own_terms

Command: `rg -i -l -f local-only-docs/confidentiality-terms.txt docs/design/L2_python_interop.md docs/design/L2_artifacts docs/planning/work/L2 --glob '!node_modules/**' --glob '!out/**' --glob '!.venv/**'`

Completed: 2026-11-01T20:51:08Z; exit 1; PASS.

```text
(no output)
```

## confidentiality

Command: `bash docs/planning/tools/confidentiality-sweep.sh`

Completed: 2026-11-01T20:51:19Z; exit 0; PASS.

```text
clean (50 terms; contents, paths, commit messages, refs)
```

## secrets

Command: `node --env-file=.env docs/planning/tools/secrets-sweep.mjs`

Completed: 2026-11-01T20:51:08Z; exit 0; PASS.

```text
secrets-sweep: 642 file(s), 4 env value(s) checked, 0 hit(s)
```

## structural_and_evidence

Command: `python3 docs/planning/work/L2/validate.py (local assertions)`

Completed: 2026-11-01T20:51:19Z; exit 0; PASS.

```text
PASS: five closing sections; no duplicate headings; 30 unique requirements inside 700–799; 32 primary citations covered by 23 fresh file reads; CSV artifacts equal note blocks; all inherited claims/history and required observation evidence/readout/blocks/status preserved.
```
