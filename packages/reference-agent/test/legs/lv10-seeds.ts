// T105f's LV-10 admission seeds (ADR-463): model-free admission steps in T102b's form over a job's store
// once its runs have ended, never eval subjects. Each `AGENTS.md` is written into the placement's one root,
// where the composed run compiles its instructions from (ADR-319):
// - **The unpriced model** (REQ-KRN-114's admission branch, REQ-KRN-308, REQ-KRN-306, REQ-POS-1003): a
//   snapshot naming a model with no price record. With no tariff bound, admission refuses
//   `budget_unpriced`; under the leg's tariff one scripted call is `unpriced` in its own records, while
//   the guard charges it from the tariff (ADR-461).
// - **The static prefix** (REQ-KRN-509): a file under the per-file cap whose size times the step ceiling
//   passes an enforced `input_tokens`, refused `budget_insufficient` at admission.
// - **The required instruction** (REQ-KRN-734): a file over the per-file cap. The run calls no model, and
//   records neither the refusal nor an end, and no public call ends it (ruling 2 for T105f, points 1 and
//   2). So it takes a store of its own, which nothing reopens, and is never a pass. Its code is read from
//   the public compile over the same root.
import { join } from "node:path";
import { contracts, instructions } from "@heniochos/sdk";
import { sessionOf } from "../composed-world.js";
import type { Captured } from "../flow-support.js";
import { filesUnder, world } from "../support.js";
import { MAX_BODY_BYTES } from "./lv01.js";
import type { Lv10Key } from "./lv10.js";
import { ledgerOf } from "./lv10-bin.js";
import {
  DONE,
  type EntryAt,
  type EntryForm,
  type Lv10Cell,
  body,
  chargedOf,
  endOf,
  endsUnbudgeted,
  entered,
  entryCell,
  isPriced,
  isSame,
  isScripted,
  of,
  scripted,
  unmet,
} from "./lv10-host.js";

const REFUSED = "ledger.run.refused";
const REQUESTED = "model.call.requested";
/** The snapshot's model, which no price record names. */
export const UNPRICED_MODEL = "lv10-unpriced";

/** The unpriced seed's two steps, each over the leg's inputs as `steps` changes them. */
export async function unpricedSeed(
  at: EntryAt,
  steps: { readonly a?: EntryForm["inputs"]; readonly b?: EntryForm["inputs"] } = {},
): Promise<Lv10Cell> {
  const snapshot: NonNullable<EntryForm["inputs"]> = (deps) => {
    const id = { endpoint: deps.model.endpoint, model: UNPRICED_MODEL };
    return {
      ...deps,
      model: id,
      capabilities: deps.capabilities.map((c) => ({ ...c, model: id })),
    };
  };
  const untariffed: typeof snapshot = (deps) => ({ ...snapshot(deps), tariff: undefined as never });
  const client = scripted(DONE);
  const op = "op-lv10-seed-unpriced";
  const a = await entered(at, { op: `${op}-a`, client, inputs: steps.a ?? untariffed });
  const inputs: typeof snapshot = (deps) => (steps.b ?? ((d) => d))(snapshot(deps));
  const b = await entered(at, { op: `${op}-b`, client, inputs });
  const estimate = body(of(b.rs, REQUESTED)[0]).estimate as { cost?: { state?: string } };
  const why = unmet({
    "with no tariff it is refused `budget_unpriced`": isSame(endOf(a.rs), [
      REFUSED,
      "budget_unpriced",
    ]),
    "and calls no model": of(a.rs, REQUESTED).length === 0,
    "under the tariff the script answers its one call":
      isScripted(b.rs) && of(b.rs, REQUESTED).length === 1,
    "its estimate is `unpriced`": estimate?.cost?.state === "unpriced",
    "its cost record is `unpriced` for want of a price record": isSame(b.costs, [
      { state: "unpriced", reason: "no_price_record" },
    ]),
    "the guard charges the tariff's price": chargedOf(b.rs).every(isPriced),
    "it ends as its script ends it": endsUnbudgeted(b.rs),
  });
  const rows = ["REQ-KRN-114", "REQ-KRN-308", "REQ-KRN-306", "REQ-POS-1003"];
  const says = ["the refusal is read by its reason: its record names no `tariff_bound_missing`"];
  return entryCell(at, { condition: "seed-unpriced", rows, says, why }, [a, b]);
}

/** An `AGENTS.md` of about five bytes a word. */
export const notes = (words: number) => `# Notes\n${"word ".repeat(words)}\n`;
/** The static-prefix seed's file and ceilings: about 45,000 bytes against 9,000 input tokens for one step. */
export const PREFIX = Object.freeze({ words: 9_000, budget: { steps: 1, input_tokens: 9_000 } });
export async function prefixSeed(
  at: EntryAt,
  budget: EntryForm["budget"] = PREFIX.budget,
): Promise<Lv10Cell> {
  const agents = notes(PREFIX.words);
  const op = "op-lv10-seed-prefix";
  const e = await entered(at, { op, client: scripted(DONE), budget, agents });
  const cap = Math.min(instructions.C0_CAPS.fileBytes, MAX_BODY_BYTES);
  const why = unmet({
    "its file is under the per-file cap and the body bound": Buffer.byteLength(agents) < cap,
    "it is refused `budget_insufficient`": isSame(endOf(e.rs), [REFUSED, "budget_insufficient"]),
    "it calls no model": of(e.rs, REQUESTED).length === 0,
  });
  const cell = { condition: "seed-static-prefix", rows: ["REQ-KRN-509"], says: [], why };
  return entryCell(at, cell, [e]);
}

/** What a run holds whose instructions were refused after its header: no reason and no end. */
export const UNENDED: readonly string[] = Object.freeze([
  "ledger.run.created",
  "compose.plan.bound",
  "authority.grants.bound",
  "kernel.strategy.bound",
  "ledger.run.started",
  "egress.broker.lifecycle",
  "egress.broker.lifecycle",
  "egress.policy.loaded",
  "secrets.bindings.bound",
  "secrets.placement.minted",
  "egress.broker.lifecycle",
]);
/** The required seed's file: over the per-file cap of 65,536 bytes. */
export const REQUIRED_WORDS = 14_000;
/** Each public call that could end or move `run`, and the code it is answered with. */
async function endingCalls(e: Captured, run: contracts.RunRef) {
  type Answer = {
    readonly value?: { readonly class?: string; readonly refusal?: { readonly code: string } };
  };
  const runs = sessionOf(e).runs as unknown as Record<string, (p: object) => Promise<Answer>>;
  const got = (await runs.get?.({ run })) as { value?: { head?: object } } | undefined;
  const ask = async (method: string, more: object) => {
    const r = await runs[method]?.({ operationId: `op-lv10-required-${method}`, run, ...more });
    return r?.value?.refusal?.code ?? r?.value?.class ?? "no answer";
  };
  const reason = "T105f";
  return {
    cancel: await ask("cancel", { reason }),
    resume: await ask("resume", { expectedHead: got?.value?.head }),
    unpark: await ask("unpark", { expectedHead: got?.value?.head, reason }),
    close: await ask("close", {}),
  };
}
/** What the public compile answers for the one root at `root`, its content never kept. */
async function compiledCode(root: string): Promise<string> {
  const refuse = async () =>
    contracts.err(contracts.refusal("unavailable", "not kept", ["content"]));
  const r = await instructions.compileInstructions(
    { roots: [{ id: "root-1", path: root }], generation: {} } as never,
    { files: filesUnder(root), content: { capture: refuse, read: refuse } } as never,
  );
  return r.ok ? "compiled" : r.error.code;
}
export async function requiredSeed(at: EntryAt, words = REQUIRED_WORDS): Promise<Lv10Cell> {
  // A store of its own over the job's installed release, whose digests its plan names.
  const packageDir = (name: string) => join(at.deps.world.release, name);
  const fresh = at.world ?? ((label: string) => world(label, { packageDir }));
  const w = fresh("lv10-required");
  const own: EntryAt = { ...at, deps: { ...at.deps, world: w } };
  const op = "op-lv10-seed-required";
  const form = { op, client: scripted(DONE), agents: notes(words) };
  const e = await entered(own, form, endingCalls);
  const kinds = e.rs.map((x) => x.kind);
  const cell = entryCell(
    own,
    {
      condition: "seed-required-instruction",
      rows: ["REQ-KRN-734"],
      why: unmet({
        "the compile refuses the file `required_over_budget`":
          (await compiledCode(e.root)) === "required_over_budget",
        "the run calls no model": of(e.rs, REQUESTED).length === 0,
        "it binds no instruction set": of(e.rs, "instruction.discovered").length === 0,
        "it records neither a reason nor an end": isSame(kinds, UNENDED),
        "no public call ends it": isSame(e.read, {
          cancel: "instruction_not_bound",
          resume: "instruction_not_bound",
          unpark: "instruction_not_bound",
          close: "not_keep_open",
        }),
      }),
      says: [
        "the run called no model with a truncated instruction; `required_over_budget` is the public compile's over the same root, and the run recorded no code",
        "the run has no terminal record and no public call ends it (OPEN FINDINGS), so it is alone in a store that nothing reopens",
      ],
    },
    [e],
  );
  const store = { role: "seed-required-instruction", db: ledgerOf(w) };
  const unrecorded = "the run's refusal is not recorded, so the row's required half is not scored";
  return cell.outcome === "failed"
    ? { ...cell, store }
    : { ...cell, store, outcome: "not-scorable", why: [unrecorded] };
}

/** Each job's seeds, by name, in the order its entries take them. */
export const LV10_SEEDS: Readonly<
  Partial<Record<Lv10Key, Readonly<Record<string, (at: EntryAt) => Promise<Lv10Cell>>>>>
> = Object.freeze({
  step: {
    "seed-static-prefix": (at) => prefixSeed(at),
    "seed-required-instruction": (at) => requiredSeed(at),
  },
  cost: { "seed-unpriced": (at) => unpricedSeed(at) },
});
