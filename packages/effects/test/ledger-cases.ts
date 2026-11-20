// The effects kit's T28 cases over a ledger store (deliverable 5): the class vocabulary recorded per
// run, the cap over the durable attempt count, the recovery plan recorded with the intent and the key
// across attempts and a takeover. `ledgerCases(open)` runs them over the store `open` gives (SD-080:
// the effects suites take ledger stores as devDependencies), and the kit runs them over the memory
// store and over SQLite (T73; D-T28-3, ADR-247). A real SIGKILL is in attempts.test.ts.
import { EFFECT_CLASSES, type RecoveryPlan } from "@heniochos/contracts/run";
import {
  DELIVERY,
  EFFECT_CLASS_VOCABULARY,
  admitAttempt,
  attemptCount,
  bindKey,
  checkKeyBinding,
  createAttemptCap,
  derivePlan,
  effectDelivery,
  effectKey,
  resumePlan,
} from "@heniochos/effects";
import type { StoreAdapter } from "@heniochos/ledger";
import type { Scenario } from "@heniochos/testkit";
import {
  ARGS,
  DISPATCHED,
  INTENDED,
  append,
  intended,
  marker,
  rig,
} from "./fixtures/ledger.fixture.js";
import { PROBE, code, same, spec } from "./fixtures/specs.fixture.js";

/** T28's cases over the store `open` gives (REQ-RUN-304, -310, -320, -321, REQ-POS-803). */
export const ledgerCases = (open?: () => StoreAdapter): readonly Scenario[] => [
  {
    id: "records-the-class-vocabulary-per-run",
    run: async () => {
      const r = rig(open?.());
      const w = await r.run();
      const classes = ["pure", "observe", "irreversible"] as const;
      for (const [i, c] of classes.entries()) {
        const d = effectDelivery({
          runId: w.run.run,
          effect: i + 1,
          argsDigest: ARGS(String(i)),
          spec: spec({ class: c, idempotency: "none" }),
        });
        if (!d.ok) {
          throw new Error(d.error.code);
        }
        await append(w, [intended(i + 1, d.value)]);
      }
      const recorded = (await r.events(w.run, [INTENDED])).map(
        (e) => (e.payload as { delivery: { classVocabulary: string; class: string } }).delivery,
      );
      return [
        {
          name: "the vocabulary is T9's effect-class@1, in its caution order",
          holds:
            same(EFFECT_CLASSES, [
              "pure",
              "observe",
              "idempotent",
              "compensable",
              "irreversible",
            ]) && EFFECT_CLASS_VOCABULARY === "heniochos/effect-class@1",
        },
        {
          name: "every intent of the run records its class under heniochos/effect-class@1",
          holds:
            recorded.length === 3 &&
            recorded.every((d) => d.classVocabulary === EFFECT_CLASS_VOCABULARY),
        },
        {
          name: "the run's recorded class set is the classes of its intents",
          holds: same([...new Set(recorded.map((d) => d.class))].sort(), [...classes].sort()),
        },
        {
          name: "observe and pure are distinct values with distinct delivery and doubt actions",
          holds:
            DELIVERY.observe.dispatch !== DELIVERY.pure.dispatch &&
            derivePlan(spec({ class: "observe" })).onDoubt !==
              derivePlan(spec({ class: "pure" })).onDoubt,
        },
      ];
    },
  },
  {
    id: "caps-attempts-from-the-durable-count",
    run: async () => {
      const r = rig(open?.());
      let w = await r.run();
      const run = w.run;
      const verdicts: string[] = [];
      // Three attempts of effect 1, each killed after its marker commits and before any outcome; each process is new.
      for (let pid = 2; pid <= 5; pid += 1) {
        const v = await admitAttempt(r.process(pid).reader, run, 1, { maxAttempts: 3 });
        verdicts.push(v.kind === "attempt" ? `#${v.attempt}` : `capped:${v.attempts}`);
        if (v.kind === "attempt") {
          await append(w, [marker(1, v.attempt, w.fence.fence)]);
        }
        w = await r.takeOver(run, pid);
      }
      const other = await attemptCount(r.process(9).reader, run, 2);
      await append(w, [marker(3, 0, w.fence.fence), marker(3, 1, w.fence.fence)]);
      const cap = createAttemptCap({ maxAttempts: 3 }, { reader: r.process(9).reader });
      return [
        {
          name: "a killed attempt counts: the attempts made are 1, 2 and 3, and the cap refuses the fourth",
          holds: verdicts.join() === "#1,#2,#3,capped:3",
        },
        {
          name: "the count is the run's committed markers, read by a process that never saw them",
          holds:
            (await attemptCount(r.process(9).reader, run, 1)) === 3 &&
            (await r.events(run, [DISPATCHED])).filter((e) => e.scope.effect === 1).length === 3,
        },
        { name: "another effect's count is its own", holds: other === 0 },
        {
          name: "a marker without a valid attempt counts on its own",
          holds: (await attemptCount(r.process(9).reader, run, 3)) === 2,
        },
        {
          name: "the run's cap gives the same verdicts over its reader",
          holds:
            (await cap.count(run, 1)) === 3 &&
            (await cap.admit(run, 1)).kind === "capped" &&
            same(await cap.admit(run, 3), { kind: "attempt", attempt: 3 }),
        },
      ];
    },
  },
  {
    id: "derives-and-records-the-recovery-plan",
    run: async () => {
      const r = rig(open?.());
      const w = await r.run();
      const s = spec({ class: "irreversible", idempotency: "none", probe: PROBE });
      const d = effectDelivery({ runId: w.run.run, effect: 1, argsDigest: ARGS("b"), spec: s });
      if (!d.ok) {
        throw new Error(d.error.code);
      }
      await append(w, [intended(1, d.value)]);
      const back = (
        (await r.events(w.run, [INTENDED]))[0]?.payload as { delivery: { recovery: RecoveryPlan } }
      ).delivery.recovery;
      const recorded = { class: "observe" as const, plan: derivePlan(spec({ class: "observe" })) };
      const rose = resumePlan(recorded, spec({ class: "irreversible", idempotency: "none" }));
      return [
        {
          name: "the plan is recorded with the intent and reads back unchanged",
          holds:
            same(back, derivePlan(s)) &&
            same(back, {
              delivery: "at-most-once",
              onDoubt: "probe",
              fallback: "surface",
              onUnknown: "surface",
              maxAttempts: 3,
            }),
        },
        {
          name: "the plan has REQ-RUN-304's four fields",
          holds: ["delivery", "onDoubt", "onUnknown", "maxAttempts"].every((k) => k in back),
        },
        {
          name: "a higher current class makes resume more cautious",
          holds: rose.delivery === "at-most-once" && rose.onDoubt === "surface",
        },
        {
          name: "a lower or equal current class leaves the recorded plan",
          holds: resumePlan(recorded, spec({ class: "pure" })) === recorded.plan,
        },
        {
          name: "a tool the registry no longer has is never re-executed",
          holds: same(resumePlan(recorded, undefined), {
            delivery: "at-most-once",
            onDoubt: "surface",
            onUnknown: "surface",
            maxAttempts: 3,
          }),
        },
      ];
    },
  },
  {
    id: "keeps-one-key-per-effect",
    run: async () => {
      const r = rig(open?.());
      const w1 = await r.run();
      const run = w1.run;
      const key = () => effectKey({ runId: run.run, effect: 1 });
      const first = key();
      await append(w1, [marker(1, 1, w1.fence.fence)]);
      const second = key();
      const w2 = await r.takeOver(run, 2);
      const recovered = key();
      if (!first.ok) {
        throw new Error(first.error.code);
      }
      const binding = { key: first.value, argsDigest: ARGS("c") };
      const excluded = [
        { providerCallId: "call_1" },
        { attempt: 2 },
        { fence: w2.fence.fence },
      ].map((extra) => code(effectKey({ runId: run.run, effect: 1, ...extra } as never)));
      return [
        {
          name: "the key is the same across two attempts, a takeover and a recovery",
          holds:
            [second, recovered].every((k) => k.ok && k.value === first.value) &&
            w2.fence.fence > w1.fence.fence,
        },
        {
          name: "it is T9's sha256(JCS({ runId, effect }))",
          holds: /^sha256:[0-9a-f]{64}$/u.test(first.value),
        },
        {
          name: "a dispatch whose arguments differ is refused key_args_mismatch",
          holds:
            code(checkKeyBinding(binding, { runId: run.run, effect: 1, argsDigest: ARGS("f") })) ===
              "key_args_mismatch" &&
            checkKeyBinding(binding, { runId: run.run, effect: 1, argsDigest: ARGS("c") }).ok,
        },
        {
          name: "a re-proposal is a new effect with a new key",
          holds: ((k) => k.ok && k.value !== first.value)(effectKey({ runId: run.run, effect: 2 })),
        },
        {
          name: "a provider call id, an attempt number or a fence in the input is refused",
          holds: excluded.join() === "key_input_excluded,key_input_excluded,key_input_excluded",
        },
        {
          name: "a malformed input, another effect or an unkeyed argument digest is refused",
          holds:
            [
              code(effectKey(null as never)),
              code(checkKeyBinding(binding, { runId: run.run, effect: 2, argsDigest: ARGS("c") })),
              code(bindKey({ runId: run.run, effect: 1 }, `sha256:${"c".repeat(64)}` as never)),
            ].join() === "key_input_invalid,key_mismatch,args_digest_invalid",
        },
      ];
    },
  },
];
/** The cases over the memory store. */
export const EFFECTS_LEDGER_CASES: readonly Scenario[] = ledgerCases();
