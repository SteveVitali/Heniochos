// T74 AC5's kit cases (REQ-ARCH-811; X2:903; ADR-249): a release action under a run's grants or an
// optimizer's approval is refused with its own typed reason, distinct from any run-grant decision, even
// when the run's grants would permit the command; one under a release authority is refused because C0
// performs no release; an ambiguous outcome is held pending an authoritative read and never retried.
import {
  PUBLICATION_ACTIONS,
  authorizePublication,
  reconcilePublication,
} from "@heniochos/authority";
import type { Scenario } from "@heniochos/testkit";
import { G, operator } from "./admission-support.js";
import { KIT_CONFIG, execOf, smallestAdopter } from "./adopter.js";

const codeOf = (r: { readonly ok: boolean; readonly error?: { readonly code: string } }) =>
  r.ok ? "ok" : r.error?.code;

export const PUBLICATION_CASES: readonly Scenario[] = [
  {
    id: "release-actions-need-their-own-authority-and-c0-performs-none",
    run: async () => {
      const under = (source: string, profile?: string) =>
        PUBLICATION_ACTIONS.map((action) =>
          codeOf(
            authorizePublication({
              action,
              target: "@heniochos/fixture@0.0.0",
              authority: { source, ...(profile ? { profile } : {}) },
            }),
          ),
        );
      // The run's grants permit opaque exec, so they would permit `npm publish` as a command; a release action never rests on them.
      const run = await smallestAdopter({
        ...KIT_CONFIG,
        policies: [operator([G.exec])] as never,
      });
      const command = await run.decide(execOf("npm publish", "bash"), "npm publish");
      return [
        {
          name: "under run grants and under optimizer approval every release action is refused release_authority_required",
          holds: [...under("run-grants"), ...under("optimizer-approval")].every(
            (c) => c === "release_authority_required",
          ),
        },
        {
          name: "the refusal stands where the run's grants permit the command itself",
          holds:
            command.verdict === "permit" &&
            codeOf(
              authorizePublication({
                action: "publish",
                target: "@heniochos/fixture@0.0.0",
                authority: { source: "run-grants" },
              }),
            ) === "release_authority_required",
        },
        {
          name: "a release authority with its own tool profile is refused feature_unavailable: no C0 path releases",
          holds: under("release-authority", "release-profile@1").every(
            (c) => c === "feature_unavailable",
          ),
        },
        {
          name: "a malformed release action is refused invalid_params",
          holds: [
            authorizePublication(null),
            authorizePublication({
              action: "push",
              target: "x",
              authority: { source: "run-grants" },
            }),
            authorizePublication({
              action: "tag",
              target: "",
              authority: { source: "run-grants" },
            }),
            authorizePublication({ action: "tag", target: "v1", authority: { source: "model" } }),
          ].every((r) => codeOf(r) === "invalid_params"),
        },
      ];
    },
  },
  {
    id: "an-ambiguous-release-outcome-is-held-never-retried",
    run: async () => {
      const outcome = (observed: string, authoritative: boolean) =>
        reconcilePublication({ action: "tag", target: "v0.0.0", observed, authoritative });
      const held = [
        outcome("ambiguous", true),
        outcome("published", false),
        outcome("absent", false),
      ];
      return [
        {
          name: "an ambiguous or non-authoritative outcome is held with a typed reason and no retry",
          holds: held.every(
            (h) =>
              h.state === "held" &&
              h.retry === false &&
              h.reason.code === "release_outcome_ambiguous",
          ),
        },
        {
          name: "only an authoritative read settles it",
          holds:
            outcome("published", true).state === "settled" &&
            outcome("absent", true).state === "settled",
        },
      ];
    },
  },
];
