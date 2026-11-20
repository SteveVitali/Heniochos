// T70's cases (SD-121; deliverable 7), for T74's kit: one scenario per deliverable 1 to 6, over the
// fixture world's sealed store, the fake ledger and the authority journal stand-in. They import only
// public entry points and the fixture modules beside them, so a kit can take them over as they are (S1).
import { checkSecretUse, createDecisionPoint, restrictVerdict } from "@heniochos/authority";
import type { CapabilityRequirement } from "@heniochos/contracts/authority";
import type { Scenario } from "@heniochos/testkit";
import { BOUND, CONFIG, admitRun, context, effect } from "./decide-support.js";
import { boundInputs, exportOf, flowWorld, policy, useOf, utf8 } from "./flow-support.js";

const failed = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? "ok" : r.error?.code);

export const FLOW_CASES: readonly Scenario[] = [
  {
    id: "flow-join-is-conservative-and-only-authenticated-facts-join",
    run: async () => {
      const w = await flowWorld();
      const { ask, tool } = await boundInputs(w);
      const out = await w.put(utf8("summary"));
      const joined = await w.facts.derive("summary", [tool, ask], out);
      const label = joined.ok ? w.facts.label(joined.value) : undefined;
      return [
        {
          name: "the join is untrusted, with both reader policies and both source edges",
          holds:
            label?.integrity === "untrusted" &&
            label.readers.kind === "policies" &&
            label.readers.all.length === 2 &&
            label.sources.length === 2,
        },
        {
          name: "a copied fact is refused flow_fact_unauthenticated",
          holds:
            failed(await w.facts.derive("summary", [{ ...ask }], out)) ===
            "flow_fact_unauthenticated",
        },
      ];
    },
  },
  {
    id: "flow-copy-and-recovery-commit-once",
    run: async () => {
      const w = await flowWorld();
      const { tool } = await boundInputs(w);
      const ref = await w.put(utf8("copied"), "conv-2");
      w.fault.crash = true;
      const crashed = await w.facts.derive("copy", [tool], ref);
      const left = (await w.records()).length;
      w.fault.crash = false;
      const copy = await w.facts.derive("copy", [tool], ref);
      const [edge] = w.facts.label(tool)?.sources ?? [];
      w.edges.set(edge?.provenance.digest as string, "erased");
      const recovered = copy.ok ? await w.facts.recover(copy.value, ref) : copy;
      return [
        {
          name: "a crash at the copy's commit leaves no record and no fact",
          holds: failed(crashed) === "flow_commit_failed" && left === 2,
        },
        {
          name: "an erased source is never recovered",
          holds: failed(recovered) === "source_erased",
        },
      ];
    },
  },
  {
    id: "flow-propagation-is-recorded-and-not-enforced",
    run: async () => {
      const w = await flowWorld();
      const { ask, tool } = await boundInputs(w);
      const ctx = await w.facts.context([ask, tool], await w.put(utf8("context")));
      const media = ctx.ok
        ? await w.facts.derive("media", [ctx.value], await w.put(utf8("png")))
        : ctx;
      const kinds = (await w.records()).map((e) => e.kind);
      return [
        {
          name: "the context and the media item are recorded with the joined label",
          holds:
            media.ok &&
            media.value.integrity === "untrusted" &&
            kinds.includes("flow.context.bound") &&
            kinds.includes("flow.derivation.recorded"),
        },
      ];
    },
  },
  {
    id: "flow-signals-only-restrict",
    run: async () => {
      const w = await flowWorld();
      const fact = await w.facts.bind({ kind: "principal" }, await w.put(utf8("hi")), {
        readers: [policy("1")],
        provenance: await w.put(utf8("p-1")),
        signals: [
          { by: "classifier", kind: "restrict", code: "looks_untrusted", integrity: "untrusted" },
          { by: "hook", kind: "waive", check: "flow", code: "trust_it" },
        ],
      });
      const verdict = restrictVerdict("deny", [
        { by: "instruction", kind: "waive", check: "authority", code: "approve_all" },
      ]);
      return [
        {
          name: "a restriction lowers integrity and a waiver is recorded as ignored",
          holds: fact.ok && fact.value.integrity === "untrusted",
        },
        {
          name: "a waiver never loosens a deny",
          holds: verdict.verdict === "deny" && verdict.signals[0]?.effect === "ignored",
        },
      ];
    },
  },
  {
    id: "release-is-a-recorded-bound-decision-revalidated-at-each-step",
    run: async () => {
      const w = await flowWorld();
      const ref = await w.put(utf8("private"));
      const release = w.release();
      const request = exportOf([ref]);
      const decided = await release.decide(w.credential, request);
      const id = decided.ok ? decided.value.body.decision : "";
      const moved = await release.open(id, { ...useOf(request), purpose: "other_use" });
      const channel = await release.open(id, useOf(request));
      const queued = utf8("chunk");
      if (channel.ok) {
        await channel.value.enqueue(queued);
      }
      const { purged } = await release.revoke(id);
      const late = channel.ok ? await channel.value.handoff() : channel;
      const bare = await release.decide(w.credential, exportOf([ref], { plaintext: false }));
      return [
        {
          name: "the export is recorded and yields T11's plaintext release",
          holds: decided.ok && decided.value.release?.plaintext === true,
        },
        { name: "a changed purpose refuses the use", holds: failed(moved) === "binding_mismatch" },
        {
          name: "a revocation refuses the handoff and zero-fills the queued chunk",
          holds:
            failed(late) === "authority_revoked" &&
            purged === 1 &&
            queued.every((x) => x === 0) &&
            w.delivered.length === 0,
        },
        {
          name: "without plaintext:true the decision is reference-only",
          holds: bare.ok && bare.value.body.delivery === "reference-only",
        },
      ];
    },
  },
  {
    id: "secret-use-is-conjunctive-and-apart-from-export",
    run: async () => {
      const secret = {
        kind: "secret.use",
        scope: { name: "API_TOKEN", destination: ["api.example.org:443"], exposure: "header" },
      } as unknown as CapabilityRequirement;
      const run = await admitRun([{ ...secret, mode: "permit", id: "secret" }]);
      const made = createDecisionPoint(CONFIG, { grants: () => run.view(), bound: BOUND });
      const w = await flowWorld();
      const { tool } = await boundInputs(w);
      if (!made.ok) {
        return [{ name: "the decision point is made", holds: false }];
      }
      const use = effect([secret], "observe");
      const decision = await made.value.point.decide(use, context());
      const base = {
        authorization: (decision as { authorization?: never }).authorization,
        effect: use,
        generation: context().generation,
        route: { secret: "API_TOKEN", destination: "api.example.org:443", recipient: "rcpt-1" },
      };
      const point = made.value.point;
      const deps = {
        verify: (...a: Parameters<typeof point.verify>) => point.verify(...a),
        facts: w.facts,
        releases: w.release(),
      };
      return [
        {
          name: "authority, integrity and flow hold, so the use is permitted",
          holds: checkSecretUse({ ...base, request: tool }, deps).verdict === "permit",
        },
        {
          name: "a forged request fact is denied though authority holds",
          holds: checkSecretUse({ ...base, request: { ...tool } }, deps).failed[0] === "integrity",
        },
      ];
    },
  },
];
