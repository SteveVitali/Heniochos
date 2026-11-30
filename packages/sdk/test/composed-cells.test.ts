import "./no-network.js";
// T94d AC6's `sdk`-suite cells (deliverable 6; D-T64a-1's rest; T64a's deliverable 3 table; ADR-302):
// on the composed run, in ADR-301 decision 12's form (the composition's `sandbox` field is `sandbox`'s
// own core over a test-local provider): a repository layer that widens is refused at admission with
// no command; and a tool the run's policy forbids stays denied under a permissive sandbox setting,
// which enters through the composition's `sandbox` field (the core's backend policy), with no command.
import { POLICY_SCHEMA } from "@heniochos/authority";
import { describe, expect, it } from "vitest";
import { BIG, MODEL, composed, install, ofKind, runScripted } from "./composed-support.js";
import { referenceCodingDefinition } from "@heniochos/sdk";

const kinds = referenceCodingDefinition({ model: MODEL }).plan.components.map(
  (c) => c.declaration.kind,
);
async function world(label: string) {
  const k = await composed(label);
  install(k.w, kinds);
  return k;
}

describe("the composed cells in sdk's suite (AC6)", () => {
  it("refuses a widening repository layer at admission, with no command (T64 AC8's policy layer)", async () => {
    const k = await world("cell-widening");
    const seen: unknown[] = [];
    const r = await runScripted(k, 91, [], {
      backend: { seen },
      edit: (q, d) => [
        {
          ...q,
          admission: {
            ...q.admission,
            layers: [
              {
                layer: "repository",
                document: {
                  schema: POLICY_SCHEMA,
                  grants: [
                    {
                      kind: "exec",
                      scope: {
                        program: "bash",
                        commands: "opaque",
                        cwd: { include: ["/**"], except: [] },
                        network: "none",
                        pty: false,
                      },
                      mode: "permit",
                    },
                  ],
                  forbid: [],
                },
              },
            ] as never,
          },
        },
        d,
      ],
    });
    expect(r.exit).toMatchObject({
      outcome: { kind: "refused" },
      refusal: { code: "widening_layer" },
    });
    expect([seen.length, r.b.calls.includes("exec")]).toEqual([0, false]);
  });

  it("keeps a policy-denied tool denied under a permissive sandbox setting, with its basis and no command", async () => {
    const k = await world("cell-forbid");
    const seen: { command: { argv?: string[] } }[] = [];
    const r = await runScripted(
      k,
      92,
      [[{ tool: "shell", id: "toolu_1", input: { argv: [BIG] } }]],
      {
        backend: { seen: seen as never },
        host: {
          forbid: [BIG],
          // The permissive setting: the sandbox core admits a backend of any isolation level.
          policy: {
            isolation: [
              "none",
              "emulated",
              "os-sandbox",
              "container",
              "gvisor",
              "isolate",
              "microvm",
            ],
          },
        },
      },
    );
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    // The model's view: the call denied, its decision naming the run's bound grant set (the basis the
    // point decided on, the user layer's forbid); the kernel begins no effect for a denied call.
    const grants = ofKind(r.events ?? [], "authority.grants.bound")[0];
    const viewed = (
      r.seen.history.flat() as {
        outcomes?: { kind: string; tool?: string; decision?: unknown }[];
      }[]
    )
      .flatMap((h) => h.outcomes ?? [])
      .filter((o) => o.tool === "shell");
    expect(viewed).toEqual([
      {
        kind: "denied",
        tool: "shell",
        decision: { stream: grants?.stream, seq: grants?.seq, hash: grants?.hash },
      },
    ]);
    expect(
      ofKind(r.events ?? [], "effects.effect.intended").map(
        (e) => (e.payload as { tool: { id: string } }).tool.id,
      ),
    ).toEqual(["verify.test-command"]);
    expect(seen.some((s) => s.command.argv?.[0] === BIG)).toBe(false);
  });
});
