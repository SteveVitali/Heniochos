// The crash matrix's external world (SD-077; R3 §6.3's simulated targets): one JSON-lines file that
// every process of a matrix run appends to, so what the world saw outlives each SIGKILL. Each line is
// one act on one effect of one run: an application with the key it was sent, a compensation, or a
// read. Each variant's executor acts the way its declared mode lets it: a keyed effect applies once
// per key, a precondition effect only from its pre-state, and a natural one applies again harmlessly.
// The world counts what happened; only the ledger says what was recorded. Synthetic values only.
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import type { Variant } from "../fixtures/recovery.fixture.js";

interface Act {
  readonly run: string;
  readonly effect: number;
  readonly act: "apply" | "undo" | "read" | "show";
  readonly key?: string;
  readonly state?: string;
}
/** What the world shows of one effect: its applications, the keys it was sent, its compensations and reads, and the view states its outcome was shown in. */
export interface Seen {
  readonly applied: number;
  readonly keys: readonly string[];
  readonly compensated: number;
  readonly reads: number;
  readonly shown: readonly string[];
}
export interface World {
  /** Performs `v`'s action for one attempt sent `key`; `true` when it found the action already applied. */
  act(run: string, effect: number, v: Variant, key: string): boolean;
  undo(run: string, effect: number): void;
  /** A consumer acts on the effect's outcome, in the view state it read. */
  show(run: string, effect: number, state: string): void;
  seen(run: string, effect: number): Seen;
}

export function fileWorld(path: string): World {
  const lines = (): Act[] =>
    existsSync(path)
      ? readFileSync(path, "utf8")
          .split("\n")
          .filter(Boolean)
          .map((l) => JSON.parse(l) as Act)
      : [];
  const add = (a: Act) => appendFileSync(path, `${JSON.stringify(a)}\n`);
  const seen = (run: string, effect: number): Seen => {
    const mine = lines().filter((l) => l.run === run && l.effect === effect);
    const of = (act: Act["act"]) => mine.filter((l) => l.act === act);
    return {
      applied: of("apply").length,
      keys: of("apply").map((l) => l.key ?? ""),
      compensated: of("undo").length,
      reads: of("read").length,
      shown: of("show").map((l) => l.state ?? ""),
    };
  };
  return {
    act(run, effect, v, key) {
      const before = seen(run, effect);
      if (v === "P") {
        return false;
      }
      if (v === "O") {
        add({ run, effect, act: "read" });
        return false;
      }
      if ((v === "Ik" && before.keys.includes(key)) || (v === "Ip" && before.applied > 0)) {
        return true;
      }
      add({ run, effect, act: "apply", key });
      return false;
    },
    undo: (run, effect) => add({ run, effect, act: "undo" }),
    show: (run, effect, state) => add({ run, effect, act: "show", state }),
    seen,
  };
}
