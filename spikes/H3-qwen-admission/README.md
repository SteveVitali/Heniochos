# THROWAWAY H3 Qwen admission candidate

Admission download/extraction completed once under exact coordinator approval; two separately approved read-only boot wrappers failed in supervision, then the approved correction recorded a version-only SIGABRT with no output. No actual daemon/provider evidence. Not product code, not a workspace member, no imports outside this tree. Owner H3; question: can the exact Qwen0.25.3 bundled runtime start without optional packages under existing macOS isolation? Paid budget: none; STOP-PAID stays. No credentials used or requested. No npm installation, lifecycle scripts, optional helper downloads, model/system-runtime download or automatic repair. The exact one Qwen package archive was separately authorized. `out/` is ignored.

Coordinator reviews script+hashes, then explicitly authorizes each phase. Original phase commands from repository root: download/extract have already run once; do not repeat. The startup phase below remains **not authorized**:

```
python3 spikes/H3-qwen-admission/admit.py download --coordinator-reviewed
python3 spikes/H3-qwen-admission/admit.py extract --coordinator-reviewed
python3 spikes/H3-qwen-admission/admit.py startup --coordinator-reviewed
```

Phase1 is capped download of one registry artifact, with redirects rejected before follow and registry SHA-1/SHA-512 verified. Phase2 verifies digest and path-safe bounded extraction; required dependency changes refuse. The400MiB cap covers admission staging, not a hard runtime filesystem quota. Phase3 remains separately UNAPPROVED: mutable HOME/workspace writes have no hard quota, and no child invocation is configured but actual child census is unmeasured. Phase3 uses existing Node, isolated HOME/workspace, explicit environment with no credentials and network denied, calls only version and serve help. No daemon listener, prompt, provider call or child execution is started. This import/help gate is explicitly weaker than an actual daemon-hosting probe; later loopback listener, child binary reuse and recorded/live-model experiments need separate reviewed commands and authorization.

Missing optional native modules fail and stop; no fetch fallback. Only process group created by this script is stopped. Output retained as digest, byte count and bounded error classes, never raw daemon tokens. Evidence must be copied into `docs/design/H3_artifacts/` before deleting this tree. See that directory's evidence-and-execution-plan.md for staged controls and unresolved paid-output bound. See durable admission and boot-failure receipts; further diagnostic or runtime execution needs separate review.
