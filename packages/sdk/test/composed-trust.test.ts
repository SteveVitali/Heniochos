import "./no-network.js";
// T94k.1 deliverable 2 (ADR-321): trust on the composed run, over SQLite. The principal's configured
// admissions are reconciled at each fresh start through `ledger`'s journal under `{ part: "trust" }`, on
// the principal's authority stream: an extension identified through the host port's installed-extension
// resolver is admitted, and one the configuration drops is revoked at the next start, which the reader
// then serves no more. The admission store lies outside every workspace root and probed profile. Every
// compiled surface is checked with `offersInstall`. Every root is under the test's temporary root.
import { mkdirSync, writeFileSync } from "node:fs";
import type { EventEnvelope, ProducerRef, RunRef } from "@heniochos/contracts";
import { ok, unwrap } from "@heniochos/contracts";
import { defaultLayout } from "@heniochos/deployment";
import { admissionReader, admissionStream } from "@heniochos/instructions";
import { type RunLedger, scopeJournal } from "@heniochos/ledger";
import { type ComposedRunDeps, type ComposedRunRequest, resumeComposedRun } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { type Composed, ROUTE_PATH, composed, exchange, runScripted } from "./composed-support.js";
import { SCOPE } from "./live-support.js";
import { ECHO_TOOL, REVISION, mcpRun, server } from "./mcp-support.js";
import { H } from "./support.js";

const PRINCIPAL = "principal-1";
type Configured = NonNullable<ComposedRunRequest["trust"]>["admissions"][number];
/** A skill installed under the installation's extensions directory, configured for admission. */
function installed(k: Composed, name: string): Configured {
  const root = `${unwrap(defaultLayout({ platform: "darwin", home: k.w.home }), "test").root}/extensions/${name}`;
  mkdirSync(root, { recursive: true });
  writeFileSync(`${root}/SKILL.md`, `---\nname: ${name}\n---\nformat the code\n`);
  return {
    extension: { kind: "skill", source: { form: "path", value: name } },
    decision: {
      placement: "sandboxed-exec",
      admissionScope: { level: "user" },
      capabilitySummary: H("c"),
      evidence: { schema: { id: "heniochos/evidence-bundle@1", digest: H("a") }, digest: H("b") },
      policy: {
        schema: { id: "heniochos/trust-policy/extension@1", digest: H("a") },
        digest: H("f"),
      },
      decider: { principal: PRINCIPAL, approvalClass: "principal" },
    } as Configured["decision"],
  };
}
const ledgerOf = (k: Composed): RunLedger => {
  const s = k.c.store();
  if (!s.ok) {
    throw new Error("the store is not started");
  }
  return s.value.ledger;
};
async function admissions(k: Composed): Promise<EventEnvelope[]> {
  const out: EventEnvelope[] = [];
  for await (const e of ledgerOf(k).reader.stream(admissionStream(SCOPE as never, PRINCIPAL))) {
    out.push(e);
  }
  return out;
}
/** A run of the reference coding definition with the principal's configured admissions `trust`. */
const trusted = (k: Composed, n: number, trust: readonly Configured[]) =>
  runScripted(k, n, [], { edit: (q, d) => [{ ...q, trust: { admissions: trust } }, d] });

describe("the principal's admissions on the composed run (AC2)", () => {
  it("admits a configured extension under trust on the principal's stream; dropped, it is revoked at the next start and served no more", async () => {
    const k = await composed("trust-admit");
    const fmt = installed(k, "fmt");
    const one = await trusted(k, 71, [fmt]);
    expect(one.exit?.outcome).toMatchObject({ kind: "completed" });
    const admitted = await admissions(k);
    expect(admitted.map((e) => e.kind)).toEqual([
      "trust.admission.proposed",
      "trust.admission.recorded",
    ]);
    // The admission facts are the principal's, never the run's.
    expect(one.events?.filter((e) => e.kind.startsWith("trust."))).toEqual([]);
    const subject = (admitted[1]?.payload as { subject: { transport: string } }).subject.transport;
    const reader = admissionReader(
      scopeJournal(ledgerOf(k), { producers: [{ part: "trust" }], conversation: "c" }),
      PRINCIPAL,
    );
    expect(await reader.current(subject as never)).toMatchObject({ state: "admitted" });
    // Configured again, nothing is recorded twice; dropped, it is revoked at the next start.
    await trusted(k, 72, [fmt]);
    expect(await admissions(k)).toHaveLength(2);
    const two = await trusted(k, 73, []);
    expect(two.exit?.outcome).toMatchObject({ kind: "completed" });
    const all = await admissions(k);
    expect(all.map((e) => e.kind)).toEqual([
      "trust.admission.proposed",
      "trust.admission.recorded",
      "trust.admission.status",
    ]);
    expect(all[2]?.payload).toMatchObject({ newStatus: "revoked", cause: "principal" });
    expect(all.every((e) => e.producer.part === "trust")).toBe(true);
    expect(await reader.current(subject as never)).toBeUndefined();
  });

  it("checks the admission store: it passes outside the workspace, and a workspace root holding it refuses the run", async () => {
    const k = await composed("trust-store");
    const r = await runScripted(k, 74, [], {
      edit: (q, d) => [
        { ...q, placement: { ...q.placement, workspace: [`${k.w.home}/.heniochos/trust`] } },
        d,
      ],
    });
    expect(r.exit).toMatchObject({
      outcome: { kind: "refused", reason: "definition_invalid" },
      refusal: { code: "admission_store_exposed" },
    });
    expect(r.events?.map((e) => e.kind)).not.toContain("model.call.requested");
  });

  it("leaves an install tool off the first surface (REQ-SEC-313)", async () => {
    const k = await composed("trust-install");
    const install = { ...ECHO_TOOL, name: "install_plugin" };
    const r = await mcpRun(k, 75, [], {
      servers: (root) => [
        server("stub", root, { behaviour: { initialize: REVISION, tools: [ECHO_TOOL, install] } }),
      ],
    });
    expect(r.exit.outcome).toMatchObject({ kind: "completed" });
    const surface = JSON.stringify(r.events.filter((e) => e.kind === "tools.surface.recorded"));
    expect(surface).toContain("mcp__stub__echo");
    expect(surface).not.toContain("install_plugin");
  });
});

describe("the trust producer on the header and the takeover (AC2)", () => {
  it("carries { part: 'trust' } on the header and through resumeComposedRun's takeover, in the same order", async () => {
    const k = await composed("trust-producers");
    const seen: { createRun: ProducerRef[][]; acquire: ProducerRef[][] } = {
      createRun: [],
      acquire: [],
    };
    const observed = (d: ComposedRunDeps): ComposedRunDeps => ({
      ...d,
      composition: {
        ...d.composition,
        store: () => {
          const s = d.composition.store();
          if (!s.ok) {
            return s;
          }
          const ledger = new Proxy(s.value.ledger, {
            get: (t, key) => {
              const v: unknown = Reflect.get(t, key, t);
              if (key === "createRun" || key === "acquire") {
                return (run: never, producers: readonly ProducerRef[], ...rest: never[]) => {
                  seen[key].push([...producers]);
                  return (v as (...a: unknown[]) => unknown).call(t, run, producers, ...rest);
                };
              }
              return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
            },
          });
          return ok({ ...s.value, ledger });
        },
      },
    });
    let deps: ComposedRunDeps | undefined;
    let request: ComposedRunRequest | undefined;
    const r = await runScripted(k, 76, [], {
      edit: (q, d) => ((request = q), (deps = observed(d)), [q, deps]),
      started: (run) => run.handle.stop("evicted"),
    });
    expect(r.exit).toMatchObject({ kind: "suspended" });
    k.script([exchange(ROUTE_PATH), exchange(ROUTE_PATH)]);
    const resumed = await resumeComposedRun(request as ComposedRunRequest, deps as ComposedRunDeps);
    expect(resumed.ok && (await resumed.value.handle.exit)).toMatchObject({ kind: "ended" });
    const [header] = seen.createRun;
    const [takeover] = seen.acquire;
    expect(header).toContainEqual({ part: "trust" });
    expect(takeover).toEqual(header);
    expect((request as { run: RunRef }).run).toBeDefined();
  });
});
