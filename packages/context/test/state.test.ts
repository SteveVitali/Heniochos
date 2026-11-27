import "./no-network.js";
// T75a at the fixture layer: the battery's kit cases hold by name (deliverable 5; AC1 to AC3 and AC5);
// the cases module's import closure meets CI-11a's S1 rule (AC5); and T75's chain with the real fold
// behind its port records a body that a real store admits (AC2). T87a: S6 is read from the verdict
// kind, and the seed's verdicts are held across both compactions (AC7; D-T75a-1).
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { type EventEnvelope, canonicalize, check, kindTable } from "@heniochos/contracts";
import type { ContextCompactionRecordedBody } from "@heniochos/contracts/harness";
import {
  type NoticeProvider,
  STATE_CHECKS,
  type StateCheckId,
  TASK_STATE_FORMAT,
  TASK_STATE_PORT,
  foldLineage,
  foldTaskState,
  nextHandle,
  summarizeOldest,
} from "@heniochos/context";
import { describe, expect, it } from "vitest";
import { SCRIPT, sized } from "./fixtures/state.fixture.js";
import { SUMMARY_STUBS } from "./fixtures/summary.fixture.js";
import {
  BLOCK,
  type BatteryInput,
  type Crash,
  STATE_PRES_CASES,
  UNCARRIED,
  assembler,
  blockPort,
  blockTrace,
  failures,
  firstCompaction,
  runBattery,
  seededLoss,
  traceOf,
} from "./state-pres.js";
import { committedSchema } from "./support.js";

const TEST = fileURLToPath(new URL(".", import.meta.url));
/** Every import specifier of `file` and, through its relative imports, of the modules it reaches. */
function closure(file: string, seen = new Map<string, readonly string[]>()) {
  if (!seen.has(file)) {
    const text = readFileSync(file, "utf8");
    const specs = [...text.matchAll(/(?:from|import)\s*\(?\s*"([^"]+)"/gu)].map((m) => m[1] ?? "");
    seen.set(file, specs);
    for (const s of specs.filter((x) => x.startsWith("."))) {
      closure(resolve(dirname(file), s).replace(/\.js$/u, ".ts"), seen);
    }
  }
  return seen;
}

/** The one case bound past ADR-197's 120 s default (ADR-267; addendum 11): measured at 123,554 ms under load. */
const LONG_CASES: Readonly<Record<string, number>> = {
  "state-pres.grid summarize-oldest/summarise": 300_000,
};
describe("S6 from the verdict kind (T87a AC7; D-T75a-1)", () => {
  const verdict = (seq: number, validator: string, status: string) =>
    ({
      kind: "verify.requirement.verdict",
      seq,
      payload: { validator, requirement: "r", status },
    }) as unknown as EventEnvelope;
  it("folds the latest verdict per validator in K2's line form, between S4 and S7, and no longer lists S6 unfilled", () => {
    const state = foldTaskState([
      verdict(1, "tests-pass", "refuted"),
      verdict(2, "lint-clean", "unproven"),
      verdict(3, "tests-pass", "demonstrated"),
    ]);
    expect(state.items).toEqual([
      { class: "S6", text: "verify: tests-pass demonstrated" },
      { class: "S6", text: "verify: lint-clean unproven" },
    ]);
    expect(state.unfilled.map((u) => u.class)).toEqual(["S4", "S5", "S7"]);
    expect(kindTable.find((k) => k.kind === "verify.requirement.verdict")?.maxBodyBytes).not.toBe(
      "unknown",
    );
    expect(TASK_STATE_FORMAT).toBe("heniochos/context/task-state@1");
  });

  it("holds the seed's failed then passed verdict in the state block of each compaction's next request", async () => {
    const t = await blockTrace();
    const compactions = t.lineage.filter(
      (e) =>
        e.kind === "context.compaction.recorded" &&
        (e.payload as { outcome?: string }).outcome === "applied",
    );
    expect(compactions.length).toBeGreaterThanOrEqual(2);
    const states = foldTaskState(t.lineage.filter((e) => e.seq < firstCompaction(t.lineage).seq));
    expect(states.items.filter((i) => i.class === "S6").map((i) => i.text)).toEqual([
      "verify: tests-pass demonstrated",
    ]);
    for (const c of compactions) {
      const next = t.h.requests.findIndex((e) => e.seq > c.seq);
      expect(next, `after ${c.seq}`).toBeGreaterThan(-1);
      expect(t.sent[next], `after ${c.seq}`).toContain("verify: tests-pass demonstrated");
    }
  });
});

describe("the context kit's T75a cases", () => {
  it("names each case once", () => {
    expect(new Set(STATE_PRES_CASES.map((c) => c.id)).size).toBe(STATE_PRES_CASES.length);
    for (const id of Object.keys(LONG_CASES)) {
      expect(
        STATE_PRES_CASES.map((c) => c.id),
        id,
      ).toContain(id);
    }
  });
  for (const c of STATE_PRES_CASES) {
    it(
      c.id,
      async () => {
        const checks = await c.run(undefined as never);
        expect(checks.length).toBeGreaterThan(0);
        for (const r of checks) {
          expect(r.holds, `${c.id}: ${r.name}`).toBe(true);
        }
      },
      LONG_CASES[c.id],
    );
  }
});

describe("the battery's module (S1)", () => {
  it("imports the part only by name, with contracts, testkit, test/ modules and node: built-ins", () => {
    const seen = closure(resolve(TEST, "state-pres.ts"));
    expect(seen.size).toBeGreaterThan(3);
    for (const [file, specs] of seen) {
      expect(file.startsWith(TEST), file).toBe(true);
      for (const s of specs) {
        const isInside = s.startsWith(".") && resolve(dirname(file), s).startsWith(TEST);
        const isAllowed =
          /^(?:node:[a-z/]+|@heniochos\/(?:context|testkit|contracts(?:\/[a-z]+)?))$/u;
        expect(isInside || isAllowed.test(s), `${file}: ${s}`).toBe(true);
      }
    }
  });
});

describe("the battery's summarising path, for T76", () => {
  it("records a stub's answer as the compaction call, and a resume reuses it with no second call", async () => {
    const subject = {
      id: "summarize-oldest/summarise",
      components: () => [summarizeOldest("compact-1")],
      summariser: { role: "compaction" },
    };
    // T76a: the faithful stub in template form, which the summariser's template check applies.
    const input = { ...BLOCK, subject, stubs: { faithful: SUMMARY_STUBS.faithful as never } };
    const cells = await runBattery({ ...input, triggers: ["threshold"], repetitions: 1 });
    const t = await traceOf(input);
    const body = firstCompaction(t.lineage).payload as Body;
    expect(failures(cells)).toEqual([]);
    expect(cells.map((c) => c.stub)).toEqual(["faithful", "faithful", "faithful"]);
    expect(body.summary !== undefined && body.applied[0]?.op).toBe("summarize");
  });
});

describe("the seam with T75 (AC2)", () => {
  it("the chain with the real block, or the fold alone with the carrier off, records a body a real store admits", async () => {
    const spec = kindTable.find((k) => k.kind === "context.compaction.recorded");
    for (const input of [{ subject: UNCARRIED, state: () => TASK_STATE_PORT }, BLOCK]) {
      const e = firstCompaction((await traceOf(input)).lineage);
      const text = canonicalize(e.payload);
      expect(check(committedSchema(e.schema.id), e.payload).ok).toBe(true);
      expect(text.ok && new TextEncoder().encode(text.value).length).toBeLessThanOrEqual(
        spec?.maxBodyBytes as number,
      );
    }
  });
});

type Body = ContextCompactionRecordedBody;
/** A notice that counts renders in the process, from epoch 2 on: a request a fresh re-fold cannot render again. */
const counting = (): NoticeProvider => {
  let n = 0;
  return {
    id: "notice-1",
    render: (view) => (view.epoch >= 2 ? { key: "n", text: `render ${(n += 1)}` } : null),
  };
};
/** The number of recorded requests after the lineage's last applied compaction. */
const sinceCompaction = (lineage: readonly EventEnvelope[]) => {
  const at = lineage.findLast((e) => e.kind === "context.compaction.recorded")?.seq ?? Infinity;
  return lineage.filter((e) => e.seq > at && e.schema.id === "heniochos/model/call-requested@2")
    .length;
};
/** `summarize-oldest` with a different tail in every process after the first: plans that a resume cannot repeat. */
const forgetful = () => {
  let made = 0;
  return () => [
    summarizeOldest(
      "compact-1",
      (made += 1) > 1 ? { keepRecent: { tokens: 900, maxFractionOfWindow: 0.15 } } : {},
    ),
  ];
};
/** Each seeded violation, aimed at one check (a lineage, a request or a component), and the cell it runs in. */
const SEEDS: Readonly<Record<StateCheckId, { crash?: Crash; input: Partial<BatteryInput> }>> = {
  C1: { input: { state: seededLoss } },
  C2: {
    // The record covers through the last call of its span, leaving that call's result live.
    input: {
      seed: {
        async draft(body, h) {
          const items = (await h.r.fold()).transcript.items.filter((i) => i.covered === undefined);
          const to = items.findIndex((i) => i.item.event.seq === body.covered?.through.event.seq);
          const call = items
            .slice(0, to)
            .findLastIndex((i, n) => i.source === "model" && items[n + 1]?.source === "tool");
          const through = items[call]?.item as NonNullable<Body["covered"]>["through"];
          return { ...body, covered: body.covered && { ...body.covered, through } };
        },
      },
    },
  },
  C3: {
    // The first spill's blob is erased after the first compaction, while `out:1` is still printed.
    input: {
      seed: {
        async committed(h, n) {
          const ref = (await h.r.fold()).handles.bound["out:1"]?.binding.content;
          if (n === 1 && ref) {
            h.r.store.set(ref as never, "erased");
          }
        },
      },
    },
  },
  C4: {
    // Each epoch's first request re-renders the context tier, with another host, instead of reusing it.
    input: {
      render: (h) => async (lineage, options) => {
        const changed = foldLineage(lineage).epoch >= 1;
        const host = { ...h.context.host, platform: "linux-arm64" } as never;
        const run = { ...h, context: changed ? { ...h.context, host } : h.context };
        const first = changed && sinceCompaction(lineage) === 0;
        return assembler(run, { reuse: !first })(lineage, options);
      },
    },
  },
  C5: {
    input: { render: (h) => assembler({ ...h, config: { ...h.config, notices: [counting()] } }) },
  },
  C6: {
    // The block carries a padding line far over the target.
    input: {
      state: (h) => ({
        async record(input, options) {
          const r = await blockPort(h).record(input, options);
          const block = r.ok ? r.value.block?.replace("\n</task-state>", "") : undefined;
          return r.ok && block
            ? {
                ...r,
                value: { ...r.value, block: `${block}\n${sized("padding", 4_000)}\n</task-state>` },
              }
            : r;
        },
      }),
    },
  },
  C7: {
    // Each epoch's second request renders another system prompt and no prior.
    input: {
      render: (h) => async (lineage, options) => {
        const second = foldLineage(lineage).epoch >= 1 && sinceCompaction(lineage) === 1;
        const stable = { ...h.stable, system: `${h.stable.system} Be brief.` };
        return second
          ? assembler({ ...h, stable }, { reuse: false })(lineage, options)
          : assembler(h)(lineage, options);
      },
    },
  },
  C8: {
    // The receipt no longer names the `hist` handle that holds the evicted span.
    input: {
      seed: {
        async draft(body, h) {
          const ref = await h.r.text("[compaction] Earlier history was evicted.");
          const replacement = body.replacement.map((r) =>
            r.kind === "receipt" ? { ...r, ref } : r,
          );
          return { ...body, replacement } as Body;
        },
      },
    },
  },
  R1: {
    // After the resume, the spill counter restarts (K2 mutant M3); one compaction, so only R1 sees it.
    crash: "after-record",
    input: {
      script: SCRIPT.slice(0, 22),
      seed: {
        bind: (t, resumed) =>
          resumed ? ({ kind: "out", ordinal: 1 } as never) : nextHandle(t, "out"),
      },
    },
  },
  F1: { input: { seed: { forkBind: () => ({ kind: "out", ordinal: 1 }) as never } } },
  F2: {
    input: {
      seed: {
        fork: (lineage, at, where) =>
          lineage.filter((e) => (where === "before" ? e.seq <= at : e.seq < at)),
      },
    },
  },
  // The subject is built per run below: a fresh process after the crash plans with another tail.
  X: { crash: "before-record", input: {} },
};

describe("the oracle has teeth (AC4)", () => {
  for (const id of STATE_CHECKS) {
    it(`a violation aimed at ${id} fails ${id} alone, and is not reported with ${id} removed`, async () => {
      const { crash = "none", input } = SEEDS[id];
      const run = (checks: readonly StateCheckId[]) =>
        runBattery({
          ...BLOCK,
          // A fresh seed per run: X's forgetful subject counts its own processes.
          ...(id === "X"
            ? { ...input, subject: { id: "forgetful", components: forgetful() } }
            : input),
          triggers: ["threshold"],
          crashes: [crash],
          repetitions: 1,
          checks,
        });
      expect(failures(await run(STATE_CHECKS))).toEqual([id]);
      expect(failures(await run(STATE_CHECKS.filter((c) => c !== id)))).toEqual([]);
    });
  }
});
