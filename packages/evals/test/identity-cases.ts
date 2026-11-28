// The identity closure's kit-ready cases (T92 AC2; SD-163; ADR-291; REQ-EVAL-501's C0 slice), run in
// S3 of the evals kit over runner-support.ts's stand-ins: a local-task run's closure binds every C0
// identity of E4 §3.2 and one cut per source run, closed at its terminal or a declared prefix, and
// holds no content; a closure missing any identity, or a cut with neither status, fails its check,
// as do a closed cut without its terminal, an unbound run and a scoring run its subject did not
// cause. Imports only public entry points and fixtures (S1), and reads no file.
import type { RunRef } from "@heniochos/contracts";
import {
  type ClosureInput,
  IDENTITY_CLOSURE_SCHEMA_ID,
  type IdentityClosure,
  type SourceCut,
  checkIdentityClosure,
  declarationDigest,
  identityClosure,
} from "@heniochos/evals";
import type { Scenario } from "@heniochos/testkit";
import { DECLARATION, H, SCOPE, world } from "./runner-support.js";

const codeOf = (value: unknown) => {
  const checked = checkIdentityClosure(value);
  return checked.ok ? "ok" : checked.error.code;
};
type Path = readonly (string | number)[];
/** A deep copy of `closure` with the member at `path` removed, or set to `value`. */
function changed(closure: IdentityClosure, path: Path, value?: unknown): unknown {
  const copy = JSON.parse(JSON.stringify(closure)) as Record<string | number, unknown>;
  let at = copy;
  for (const key of path.slice(0, -1)) {
    at = at[key] as Record<string | number, unknown>;
  }
  const last = path.at(-1) as string | number;
  if (value !== undefined) {
    at[last] = value;
  } else if (Array.isArray(at) && typeof last === "number") {
    at.splice(last, 1);
  } else {
    Reflect.deleteProperty(at, last);
  }
  return copy;
}
/** A cut without its terminal member. */
const withoutTerminal = (cut: SourceCut | undefined) => {
  const { terminal: _, ...rest } = cut ?? ({} as SourceCut);
  return rest;
};
/** A world whose first case is re-run once after an infrastructure ending, at K = 2 over two cases. */
async function rerunWorld() {
  const first = (await world()).fixture.cases[0]?.id ?? "";
  const w = await world({
    cases: 2,
    config: { replicates: 2 },
    scripts: { [first]: { ends: ["infrastructure", "answered"] } },
  });
  return { w, report: await w.runner().run(w.version.version) };
}

export const IDENTITY_CASES: readonly Scenario[] = [
  {
    id: "evals.identity.binds-every-kind",
    async run() {
      const { w, report } = await rerunWorld();
      const c = report.closure;
      const runs = [
        ...report.trials.flatMap((t) => t.attempts.map((a) => a.run.run)),
        ...report.trials.map((t) => t.scoring.run.run),
      ];
      const heads = await Promise.all(
        c.cuts.map(async (cut) => w.ledger.head({ scope: SCOPE, run: cut.source } as RunRef)),
      );
      const text = JSON.stringify(c);
      const contents = w.fixture.cases.flatMap((x) => [
        x.instruction,
        ...Object.values(x.tests.files),
      ]);
      return [
        { name: "the run's closure passes its check", holds: codeOf(c) === "ok" },
        {
          name: "it binds the store, the runner, the experiment, the cell and the dataset version's cases",
          holds:
            c.schema === IDENTITY_CLOSURE_SCHEMA_ID &&
            JSON.stringify(c.scope) === JSON.stringify(SCOPE) &&
            c.runner === "local-task" &&
            c.experiment === w.config.experiment &&
            c.cell === w.config.cell &&
            c.dataset.version === w.version.version &&
            JSON.stringify(c.dataset.cases) ===
              JSON.stringify(w.version.cases.map((x) => ({ case: x.case, digest: x.digest }))),
        },
        {
          name: "it binds each trial's case and replicate, and each attempt with the run it re-runs",
          holds:
            c.trials.length === 4 &&
            c.trials.map((t) => t.trial).join() ===
              report.trials.map((t) => t.identity.trial).join() &&
            c.trials[0]?.attempts.length === 2 &&
            c.trials[0].attempts[1]?.rerunOf === c.trials[0].attempts[0]?.run &&
            c.trials.slice(2).every((t) => t.attempts.length === 1 && !t.attempts[0]?.rerunOf),
        },
        {
          name: "each scoring run binds its scorer, its declaration, its subject's terminal and its score",
          holds:
            c.scorers.length === 1 &&
            c.scorers[0]?.declaration ===
              (declarationDigest(DECLARATION) as { value: string }).value &&
            c.trials.every((t, i) => {
              const s = t.scoring[0];
              const end = report.trials[i]?.attempts.at(-1)?.terminal;
              return (
                s?.scorer.id === DECLARATION.scorer.id &&
                s.causedBy.run === end?.run.run &&
                s.causedBy.seq === end.seq &&
                s.score.seq === report.trials[i]?.scoring.score.seq
              );
            }),
        },
        {
          name: "every source run has one cut, closed at its terminal, its committed head",
          holds:
            c.cuts.length === new Set(runs).size &&
            runs.every((r) => c.cuts.some((x) => x.source === r)) &&
            c.cuts.every(
              (x, i) =>
                x.state === "closed" &&
                x.terminal?.seq === x.through &&
                heads[i]?.seq === x.through &&
                heads[i].hash === x.head,
            ),
        },
        {
          name: "it holds identities, digests and positions only: no content, keyed reference or credential",
          holds:
            !text.includes("keyed-content@1") &&
            !text.includes("hmac-sha256:") &&
            !text.includes("as-evaluation") &&
            contents.every((x) => !text.includes(JSON.stringify(x).slice(1, -1))),
        },
      ];
    },
  },
  {
    id: "evals.identity.refuses-unbound",
    async run() {
      const { report } = await rerunWorld();
      const c = report.closure;
      const [t0, t1] = c.trials;
      const scoring = t0?.scoring[0];
      const cutOf = (run: string | undefined) => c.cuts.findIndex((x) => x.source === run);
      const subject = cutOf(t0?.attempts[1]?.run);
      const identities: Path[] = [
        ["experiment"],
        ["cell"],
        ["runner"],
        ["scope", "tenant"],
        ["dataset", "version"],
        ["scorers"],
        ["trials", 0, "trial"],
        ["trials", 0, "case"],
        ["trials", 0, "attempts", 0, "attempt"],
        ["trials", 0, "attempts", 0, "run"],
        ["trials", 0, "scoring", 0, "scorer"],
        ["trials", 0, "scoring", 0, "score"],
        ["cuts", 0, "source"],
      ];
      const fails = (code: string, edits: readonly unknown[]) =>
        edits.every((edit) => codeOf(edit) === code);
      return [
        {
          name: "a closure missing any C0 identity fails closure_invalid",
          holds: fails(
            "closure_invalid",
            identities.map((path) => changed(c, path)),
          ),
        },
        {
          name: "a cut with neither status fails closure_invalid",
          holds: fails("closure_invalid", [
            changed(c, ["cuts", 0, "state"]),
            changed(c, ["cuts", 0, "state"], "open"),
          ]),
        },
        {
          name: "a closed cut without its terminal, or a prefix declaring one, fails cut_status_invalid",
          holds: fails("cut_status_invalid", [
            changed(c, ["cuts", 0, "terminal"]),
            changed(c, ["cuts", 0, "state"], "prefix"),
            changed(c, ["cuts", 0, "terminal", "seq"], (c.cuts[0]?.through ?? 0) + 1),
          ]),
        },
        {
          name: "an attempt or a scoring run without its cut, or a broken re-run chain, fails closure_incomplete",
          holds: fails("closure_incomplete", [
            changed(c, ["cuts", subject]),
            changed(c, ["cuts", cutOf(scoring?.run)]),
            changed(c, ["trials", 0, "attempts", 1, "rerunOf"]),
            changed(c, ["trials", 0, "case"], "not-a-case"),
            changed(c, ["trials", 0, "scoring", 0, "scorer", "version"], "9.9.9"),
          ]),
        },
        {
          name: "a scoring run its subject's sealed terminal did not cause fails closure_incomplete",
          holds: fails("closure_incomplete", [
            changed(
              c,
              ["trials", 0, "scoring", 0, "causedBy", "seq"],
              (scoring?.causedBy.seq ?? 0) + 1,
            ),
            changed(c, ["trials", 0, "scoring", 0, "causedBy", "run"], t0?.attempts[0]?.run),
            changed(c, ["cuts", subject], { ...withoutTerminal(c.cuts[subject]), state: "prefix" }),
          ]),
        },
        {
          name: "a repeated trial or case replicate fails trial_repeated",
          holds: fails("trial_repeated", [
            changed(c, ["trials", c.trials.length], t0),
            changed(c, ["trials", 1, "replicate"], t0?.replicate),
            t1 === undefined ? null : changed(c, ["trials", 1, "trial"], t0?.trial),
          ]),
        },
      ];
    },
  },
  {
    id: "evals.identity.prefix-cut",
    async run() {
      const w = await world({ cases: 1, config: { replicates: 1 } });
      const report = await w.runner().run(w.version.version);
      const [t] = report.trials;
      // A scoring run whose score is not yet committed: its cut is a declared prefix.
      const live = { scope: SCOPE, run: "run-scoring-live" } as RunRef;
      const r = await w.ledger.sink(live).append([
        {
          kind: "ledger.run.created",
          schema: { id: "heniochos/fixture/ledger-run-created@1", digest: H("1") },
          payload: { conversation: "conv-t92" },
        } as never,
      ]);
      const end = t?.attempts.at(-1);
      const input = (scoringRun: RunRef): ClosureInput => ({
        scope: SCOPE,
        experiment: w.config.experiment,
        cell: w.config.cell,
        dataset: report.closure.dataset,
        declarations: [DECLARATION],
        trials: [
          {
            trial: t?.identity.trial ?? "",
            case: t?.identity.case ?? "",
            replicate: 1,
            attempts: [{ attempt: 1, run: end?.run as RunRef, cause: "subject" }],
            scoring: [
              {
                run: scoringRun,
                scorer: DECLARATION.scorer,
                causedBy: end?.terminal as never,
                score: { run: scoringRun, seq: r.last, hash: r.head.hash } as never,
              },
            ],
          },
        ],
      });
      const closure = await identityClosure(input(live), w.ledger);
      const cut = closure.cuts.find((x) => x.source === live.run);
      const elsewhere = { ...live, scope: { ...SCOPE, store: "store-other" } } as RunRef;
      let foreign = "ok";
      try {
        await identityClosure(input(elsewhere), w.ledger);
      } catch (e) {
        foreign = (e as { refusal?: { code?: string } }).refusal?.code ?? "threw";
      }
      return [
        {
          name: "a source without a committed terminal is cut as a declared prefix at its head, with no terminal",
          holds:
            cut?.state === "prefix" &&
            cut.terminal === undefined &&
            cut.through === 1 &&
            cut.head === r.head.hash &&
            codeOf(closure) === "ok",
        },
        {
          name: "a source run of another store refuses closure_incomplete",
          holds: foreign === "closure_incomplete",
        },
      ];
    },
  },
];
