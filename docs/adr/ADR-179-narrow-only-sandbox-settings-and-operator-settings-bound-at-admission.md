# ADR-179: Narrow-only sandbox settings layers, and settings bound at admission (OQ-07 #3)

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T46
- **Requirement ids:** REQ-SEC-107, REQ-POS-605, REQ-SEC-112 (shared decision SD-094; OQ-07 #3; gap MAP-MC R5)
- **Spec:** §7.1 (default and refusal, Q-41); §3.4.1 (INJ-04f); S1:519, :524; manifest § Decomposition decisions, OQ-07 ("#3 operator-layer settings are recorded through the existing admission records, and mid-run changes are refused"); ADR-131 (T30's layer precedence), ADR-137 (the weakening refusals), ADR-139 (the operator layer)

## Context

REQ-SEC-107 accepts destination grants, writable-path grants and weakening knobs only from user or operator scopes. Repository-controlled configuration may tighten but never widen. T30 settled this for `policy@1`: a widening layer is rejected whole with `widening_layer` (ADR-131). The sandbox has settings of its own, for the network, destinations and writable paths, and SD-094 asks for the same rule over them. OQ-07 #3 rules that operator-layer settings are recorded through the existing admission records, and that mid-run changes are refused. T31 bound the operator layer in `authority` and asked T46 to refuse a mid-run change with the same code (ADR-139). INJ-04f expects a typed refusal recorded on the run in both branches, with and without an unsafe acknowledgement.

## Decision

- **Layers.** `resolveSettings(layers)` takes `{ scope, settings }` inputs for `operator`, `user` and `repository`. The scope decides; the order in the list does not. Settings hold `network` (`none` or `broker`), `destinations` (`host:port`), `writable` (absolute paths), `weaken` (`sandbox.weaker-mode@1` values) and `deny.{destinations, writable}`. Any other key is `config_invalid`, and an unknown scope is T30's `layer_unknown`.
- **Narrow-only.**
  - A repository layer that grants a destination or a writable path, sets the network to `broker`, or carries a weakening knob is refused whole: `widening_layer`, with the setting's path.
  - A repository layer may deny destinations and writable paths, and may set the network to `none`.
  - An operator or user layer's weakening knob is refused at C0 with T31's `presence_verifier_not_admitted`, as `resolvePolicy` refuses `sandbox.weaken` in every layer.
- **Resolution.**
  - Grants are the union of the operator and user grants, less every layer's denials. A denial covers its subtree.
  - The network is `none` if any layer says so, `broker` only when a granting layer says so and no layer says `none`, and absent when no layer sets it. Absent means the profile governs.
  - The settings are frozen, with their digest.
- **Applying a tightening.** `narrowProfile` narrows the admitted profile:
  - a `none` network removes a broker;
  - each denied writable path joins `fs.write.deny`;
  - both credential lists are added to `fs.forbid`.

  Settings never add a grant: granting is authority's compile (T49). The backend probes, and sets up, the narrowed profile.
- **Bound at admission (OQ-07 #3).** The resolved settings, and the operator layer `authority` bound (its digest and `workspaceInclude`, as `OperatorBinding`), are copied into the frozen admission record. That record is recorded on the run before `admit` returns. No other fact the sandbox records carries them, and the sandbox has no setter. `changeSettings` refuses an operator-layer change `operator_setting_mid_run` (T31's code) and any other change `settings_mid_run`. The next admission binds new settings.
- **Weaker modes in both branches (INJ-04f; MAP-MC R5).** All three paths refuse `presence_verifier_not_admitted`, whether or not an unsafe acknowledgement came:
  - a profile extension asking for a weaker mode;
  - a settings knob asking for one;
  - `sandbox.weaken({ mode, acknowledgement })`, where `mode: none` is a command outside the sandbox.

  The `weakening-refused` fact (mode, whether an acknowledgement came, the refusal) is recorded before the answer, and before any probe or setup, so nothing runs. A request naming no weaker mode is `invalid_params`, recorded as well. If the recorder fails, the request is still refused.

## Consequences

- T64's AC8 composes these refusals over the kernel. T49 compiles grants that the settings then narrow. T47 reads the destination settings for egress.
- A user layer's grants are not required to lie within an operator layer's grants. T30's user-within-operator rule is for `policy@1` grants. Here the profile, compiled from those grants, bounds what a setting can reach.

## Alternatives considered

- **Reusing `policy@1` for the sandbox settings.** Its members are T30's closed set, and adding to them would widen a document T30 owns.
- **Dropping a widening entry and keeping the rest of the layer.** ADR-131 rejected this, because a layer's valid tightenings would be lost alongside its widening.
- **A `none` network by default, narrowing a broker profile when no layer sets one.** That would silently drop a granted broker, which is the silent no-op REQ-POS-811 forbids.

## Revisit trigger

- C1 admits a presence verifier, so weakening knobs become grantable.
- T49 compiles destinations or writable paths into the profile in a form these settings must match.
- A tenant administrator layer is separated from the machine operator (ADR-139's trigger).
