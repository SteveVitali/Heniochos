// The effects kit's crash cases (SD-077; ADR-248; REQ-RUN-343, REQ-POS-821, REQ-RUN-344): the matrix
// on the memory and SQLite stores and on the hand-rolled adoption, each cell killed with SIGKILL at its
// boundary; the lease, fence and concurrent-resume storm; the shell and edit kills resumed through the
// resumer; and the matrix's required mutants, each a seeded fault the oracle must reject.
import type { RunRef } from "@heniochos/contracts";
import { createEffectGate, markerDraft } from "@heniochos/effects";
import { createResumer } from "@heniochos/effects/replay";
import {
  type LedgerWriter,
  type RunLedger,
  SPEC_VERSIONS,
  type StoreAdapter,
  createLedger,
  decodeEvent,
  testKeystore,
} from "@heniochos/ledger";
import { localHost } from "@heniochos/ledger/sqlite";
import type { MutantSuite, OracleCheck, Scenario } from "@heniochos/testkit";
import { cref, decisionDrafts, decisions } from "../fixtures/gate.fixture.js";
import { fence, reservations, revalidator } from "../fixtures/recovery.fixture.js";
import { callFailed } from "../fixtures/resume.fixture.js";
import {
  type CellSeed,
  type MatrixObservation,
  crashChild,
  oracle,
  runOf,
  recoverAll,
  snapshot,
  withBench,
} from "./harness.js";
import { BOUNDARIES, CELLS, DEVIATIONS, VARIANT_NAMES, executable, expected } from "./matrix.js";
import { type Loop, PLACEMENTS, PRODUCERS, REGISTRY, SCOPE, context } from "./rig.js";

/** Every promise to its end, so each one's children and directories are gone, then their checks; the first failure is rethrown. */
async function every(ps: readonly Promise<readonly OracleCheck[]>[]): Promise<OracleCheck[]> {
  const done = await Promise.allSettled(ps);
  const failed = done.find((d) => d.status === "rejected");
  if (failed) {
    throw failed.reason;
  }
  return done.flatMap((d) => (d.status === "fulfilled" ? d.value : []));
}
const WHOLE = ["B0", "B1a", "B1b", "B2", "B3", "B4", "B5", "B8"] as const;
/** One run per whole boundary; B6 and B7 one run per variant, seeded at B4, since recovery stops at its first cut-off. */
export function matrixSeeds(): readonly CellSeed[] {
  return [
    ...WHOLE.map((b) => ({
      name: b,
      cell: b,
      boundary: b,
      variants: executable(b),
      ...(b === "B1a" ? { verdict: "ask" as const } : {}),
    })),
    ...(["B6", "B7"] as const).flatMap((b) =>
      executable(b).map((v) => ({
        name: `${b} ${v}`,
        cell: b,
        boundary: "B4" as const,
        variants: [v],
      })),
    ),
  ];
}
const HELPER_VARIANTS: readonly string[] = ["C", "Cp", "Xp"];

/** The matrix on one target: a seed child, three rounds of cut-off recoveries for B6 and B7, then recovery here. */
export async function runMatrix(kind: "memory" | "sqlite", loop: Loop, label: string) {
  return withBench(kind, loop, async (b) => {
    const seeds = matrixSeeds();
    const { runs } = await crashChild(b, { stage: "seed", seeds });
    const cut = async (pick: (s: CellSeed) => boolean): Promise<OracleCheck[]> => {
      const chosen = seeds.filter(pick);
      const { status } = await crashChild(b, {
        stage: "cut",
        runs: chosen.map((s) => ({ name: s.name, run: runOf(runs, s.name), variants: s.variants })),
      });
      return chosen.map((s) => ({
        name: `${label} ${s.name} cut off`,
        holds: status[s.name] === "cut",
      }));
    };
    const cuts = [
      ...(await cut((s) => s.cell === "B6" || s.cell === "B7")),
      ...(await cut((s) => s.cell === "B7")),
      ...(await cut((s) => s.cell === "B7" && HELPER_VARIANTS.includes(s.variants[0] ?? ""))),
    ];
    return [...cuts, ...oracle(await recoverAll(b, label, seeds, runs), label)];
  });
}

/**
 * R3 §6.4's lease and fence rows over one crashed run: the killed holder is taken over at once; a live
 * lease refuses a second takeover (L4); an operator's takeover supersedes the live writer, whose next
 * append is refused `superseded` (L1); and a released lease is taken over at once.
 */
async function leaseAndFence(
  store: StoreAdapter,
  run: RunRef,
  label: string,
): Promise<OracleCheck[]> {
  const ledger = () =>
    createLedger({}, { store, registry: REGISTRY, host: localHost(), keystore: testKeystore() });
  const first = await ledger().acquire(run, PRODUCERS);
  const second = await ledger().acquire(run, PRODUCERS);
  const operator = { force: { operator: "operator-1" } } as Parameters<RunLedger["acquire"]>[2];
  const forced = await ledger().acquire(run, PRODUCERS, operator);
  if (!first.ok || !forced.ok) {
    return [{ name: `${label} the takeovers`, holds: false }];
  }
  const stale = await (first.value.writer as LedgerWriter).tryAppend([
    markerDraft(1, {
      attempt: 9,
      fence: first.value.writer.fence.fence,
      deadline: "2026-01-01T00:01:00.000Z",
    }),
  ]);
  await forced.value.lease.release();
  const next = await ledger().acquire(run, PRODUCERS);
  if (next.ok) {
    await next.value.lease.release();
  }
  const code = (r: { readonly ok: boolean; readonly error?: { readonly code: string } }) =>
    r.ok ? "ok" : r.error?.code;
  return [
    {
      name: `${label} the killed holder is taken over at once`,
      holds: first.value.resumed.reason === "holder_dead",
    },
    { name: `${label} a live lease refuses a second takeover`, holds: code(second) === "held" },
    {
      name: `${label} an operator's takeover raises the fence`,
      holds: forced.value.resumed.reason === "operator",
    },
    {
      name: `${label} the superseded writer's append is refused`,
      holds: code(stale) === "superseded",
    },
    {
      name: `${label} a released lease is taken over at once`,
      holds: next.ok && next.value.resumed.reason === "released",
    },
  ];
}

/** The storm on one store: a B4 crash of every variant, the lease and fence cases, three resumes at once, then one more here. */
export async function runStorm(kind: "memory" | "sqlite", label: string): Promise<OracleCheck[]> {
  return withBench(kind, "gate", async (b) => {
    const seeds: CellSeed[] = [
      { name: "storm", cell: "B4", boundary: "B4", variants: VARIANT_NAMES },
    ];
    const { runs } = await crashChild(b, { stage: "seed", seeds });
    const run = { scope: SCOPE, run: runOf(runs, "storm") } as RunRef;
    const lease = await leaseAndFence(b.store(), run, label);
    const resumes = await Promise.allSettled(
      [1, 2, 3].map(() =>
        crashChild(b, {
          stage: "storm",
          runs: [{ name: "storm", run: run.run, variants: VARIANT_NAMES }],
        }),
      ),
    );
    const status = resumes.map((r) =>
      r.status === "fulfilled" ? (r.value.status.storm ?? "unreported") : "child failed",
    );
    const after = await recoverAll(b, label, seeds, runs);
    // The storm's resumes acted, so the last one here finds nothing to do and checks what they left.
    const left = after.cells.map((c) => ({
      name: `${c.name} nothing left to act on`,
      holds: c.row?.action === "none",
    }));
    const kept = oracle(after, label).filter((c) => !/ action( is the table's)?$/u.test(c.name));
    return [
      ...lease,
      { name: `${label} one storm resume recovered`, holds: status.includes("recovered") },
      {
        name: `${label} every other storm resume was refused by the live lease or found nothing`,
        holds: status.every((s) => s === "recovered" || s === "refused takeover refused: held"),
      },
      ...left,
      ...kept,
    ];
  });
}

/** REQ-RUN-344 at the fixture layer: a `shell` and an `edit` killed in flight and after their write, resumed through T41's resumer. */
export async function runShellAndEdit(): Promise<OracleCheck[]> {
  return withBench("sqlite", "gate", async (b) => {
    const seeds: CellSeed[] = (["B3", "B4"] as const).map((cell) => ({
      name: cell,
      cell,
      boundary: cell,
      variants: ["X", "Ip"],
      tools: "coding",
    }));
    const { runs } = await crashChild(b, { stage: "seed", seeds });
    const observed = await recoverAll(b, "shell-and-edit", seeds, runs, {
      async resume(store, run, actions) {
        const ledger = createLedger(
          {},
          { store, registry: REGISTRY, host: localHost(), keystore: testKeystore() },
        );
        const resumer = createResumer(
          {},
          {
            ledger,
            producers: [...PRODUCERS, { part: "ledger" }],
            effects: (s) =>
              createEffectGate(
                {},
                {
                  ...s,
                  decide: decisions(),
                  decisionDrafts,
                  fence: fence("confirmed", () => s.writer, s.reader),
                  revalidator: revalidator(),
                  reservations: reservations(),
                },
              ),
            verify: (r) => ledger.verify({ kind: "run", ref: r } as never),
            versions: { supported: SPEC_VERSIONS, decode: (e) => decodeEvent(e, REGISTRY) },
            callFailed,
          },
        );
        const out = await resumer.resume(run, {
          code: {} as never,
          placements: PLACEMENTS,
          context: context(run),
          actions,
        });
        if (!out.ok || !("resumed" in out.value)) {
          throw new Error(
            `resume refused: ${out.ok ? Object.keys(out.value).join() : out.error.code}`,
          );
        }
        const r = out.value;
        const writer = r.writer as LedgerWriter;
        return { run, writer, gate: r.gate, args: cref("9"), recovered: r.resumed.effects };
      },
    });
    return [...oracle(observed, "shell-and-edit")];
  });
}

/** The matrix's enumeration: every boundary × variant cell, and why each one without an executable form has none. */
function cellsCase(): readonly OracleCheck[] {
  const run = CELLS.filter((c) => c.executable);
  const out: OracleCheck[] = [
    {
      name: "99 cells",
      holds: CELLS.length === BOUNDARIES.length * VARIANT_NAMES.length && CELLS.length === 99,
    },
    { name: "86 executable at C0", holds: run.length === 86 },
    {
      name: "6 n/a by R3's rule",
      holds: CELLS.filter((c) => !c.executable && c.reason.startsWith("n/a")).length === 6,
    },
    {
      name: "7 at C1 (a remote handle)",
      holds: CELLS.filter((c) => !c.executable && c.reason.startsWith("C1")).length === 7,
    },
    {
      name: "every deviation is an executable cell",
      holds: Object.keys(DEVIATIONS).every((k) =>
        run.some((c) => `${c.boundary} ${c.variant}` === k),
      ),
    },
  ];
  for (const c of run) {
    let ok = true;
    try {
      expected(c.boundary, c.variant);
    } catch {
      ok = false;
    }
    out.push({ name: `${c.boundary} ${c.variant} has an expectation`, holds: ok });
  }
  return out;
}

export const CRASH_CASES: readonly Scenario[] = [
  { id: "the-crash-matrix-names-every-cell", run: async () => cellsCase() },
  {
    id: "the-crash-matrix-holds-under-sigkill-on-memory-sqlite-and-the-hand-rolled-adoption",
    run: () =>
      every([
        runMatrix("memory", "gate", "memory"),
        runMatrix("sqlite", "gate", "sqlite"),
        runMatrix("sqlite", "hand-rolled", "hand-rolled"),
      ]),
  },
  {
    id: "a-lease-fence-and-resume-storm-leaves-no-duplicate-or-reordered-effect",
    run: () => every([runStorm("memory", "storm memory"), runStorm("sqlite", "storm sqlite")]),
  },
  {
    id: "a-shell-and-an-edit-killed-mid-effect-resume-to-the-matrix-outcomes",
    run: runShellAndEdit,
  },
];

/** The mutants' runs: one SQLite crash of the cells they need, recovered on a copy per subject. */
const MUTANT_SEEDS: readonly CellSeed[] = [
  { name: "B4", cell: "B4", boundary: "B4", variants: ["Ik", "C", "X"] },
  { name: "B7 O", cell: "B7", boundary: "B4", variants: ["O"] },
  { name: "M4", cell: "B4", boundary: "B4", variants: ["X"], fault: "visible-before-settle" },
  { name: "M7", cell: "B4", boundary: "B4", variants: ["X"], fault: "no-marker" },
];
type Subject = MatrixObservation;
const SUBJECTS = [
  ["original", ["B4", "B7 O"], {}],
  ["M1-irreversible-re-executed", ["B4"], { reader: "plan-rewritten" }],
  ["M3-key-per-attempt", ["B4"], { action: "key-per-attempt" }],
  ["M4-visible-before-settle", ["M4"], {}],
  ["M6-compensation-skipped", ["B4"], { action: "compensation-dropped" }],
  ["M7-no-marker", ["M7"], {}],
  ["M8-attempt-cap-in-memory", ["B7 O"], { reader: "markers-hidden" }],
] as const;
let prepared: Promise<ReadonlyMap<string, Subject>> | undefined;
/** Every subject, computed once: one crash with two cut-offs, then each subject's recovery on its own copy. */
function subjects(): Promise<ReadonlyMap<string, Subject>> {
  prepared ??= withBench("sqlite", "gate", async (b) => {
    const { runs } = await crashChild(b, { stage: "seed", seeds: MUTANT_SEEDS });
    const capped = [{ name: "B7 O", run: runOf(runs, "B7 O"), variants: ["O" as const] }];
    await crashChild(b, { stage: "cut", runs: capped });
    await crashChild(b, { stage: "cut", runs: capped });
    const out = new Map<string, Subject>();
    for (const [id, names, faults] of SUBJECTS) {
      out.set(
        id,
        await withBench("sqlite", "gate", (copy) => {
          snapshot(b, copy.dir);
          const picked = MUTANT_SEEDS.filter((s) => (names as readonly string[]).includes(s.name));
          return recoverAll(copy, id, picked, runs, faults);
        }),
      );
    }
    return out;
  });
  return prepared;
}
const subject = (id: string) => async (): Promise<Subject> => (await subjects()).get(id) as Subject;

/** R3 F4's mutants that a C0 matrix can seed, each breaking one rule; the oracle must pass the original and kill each. */
export const CRASH_MUTANTS: MutantSuite<Subject> = {
  original: subject("original"),
  mutants: SUBJECTS.slice(1).map(([id]) => ({ id, make: subject(id) })),
  oracle: async (s) => oracle(s, "mutant"),
};
