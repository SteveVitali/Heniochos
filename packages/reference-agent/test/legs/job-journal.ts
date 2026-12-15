// T100c's job journal (ADR-396): the leg jobs' durable record, one JSON file at the path the leg
// ticket names (a per-test root in the cases). It holds `testkit`'s `JobJournal`, the book's releases
// and entries, and the leg events the book does not: each admission with its leg's facts, each end,
// and each refusal, HUMAN-H7's among them. Every change rewrites the file whole through a temporary
// file and a rename, so a reader finds the journal before the change or after it. Credentials are
// recorded by name and presence only, never a value.
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { contracts } from "@heniochos/sdk";
import {
  type JobBook,
  type JobCredential,
  type JobJournal,
  type LiveGate,
  createJobBook,
} from "@heniochos/testkit";

/** One leg event: an admission, an end or a refusal. */
export type LegEvent =
  | {
      readonly kind: "admitted";
      readonly ref: string;
      readonly leg: string;
      readonly gate: LiveGate;
      readonly cell: string;
      readonly runs: number;
      readonly rerun: boolean;
      readonly target: string;
      readonly probe: boolean;
      readonly credentials: readonly JobCredential[];
      readonly reserved: contracts.Money | null;
      /** The GATE-LIVE-0 pre-registration the job was admitted over, by its stamp and cases. */
      readonly preregistration: {
        readonly stamp: string;
        readonly cases: readonly string[];
      } | null;
    }
  | {
      readonly kind: "ended";
      readonly ref: string;
      readonly outcome: string;
      readonly spent: contracts.Money;
      readonly reason?: contracts.Refusal;
    }
  | {
      readonly kind: "refused";
      readonly leg: string;
      readonly gate: LiveGate;
      readonly cell: string;
      readonly refusal: contracts.Refusal;
    };
export interface LegJournal {
  readonly book: JobBook;
  readonly events: readonly LegEvent[];
  /** Records `event` and writes the journal. */
  record(event: LegEvent): void;
  /** Releases `gate`'s share of the cap under the operator's `reference`, GATE-LIVE-0's first, and writes the journal. */
  release(gate: LiveGate, amount: contracts.Money, reference: string): contracts.Refusal | null;
  /** Records a held job's cost in the book (`JobBook.reconcile`), and writes the journal. */
  reconcile(ref: string, cost: contracts.Money): contracts.Refusal | null;
}
interface JournalFile {
  readonly journal: "reference-agent.leg-job-journal";
  readonly schemaVersion: 1;
  readonly cap: contracts.Money;
  readonly book: JobJournal;
  readonly events: readonly LegEvent[];
}

const refused = (reason: string) =>
  new contracts.RefusedError(
    "reference-agent",
    contracts.refusal("invalid_params", reason, ["journal"]),
  );
/** The first event that does not follow from the ones before it and the book, or -1. */
function strayEvent(events: readonly LegEvent[], book: JobBook): number {
  const admitted = new Set<string>();
  return events.findIndex((e) => {
    if (e?.kind === "refused") {
      return false;
    }
    const isNext = e?.kind === "admitted" ? !admitted.has(e.ref) : admitted.has(e?.ref);
    const isBooked =
      e?.kind !== "admitted" || e.reserved === null || book.entry(e.ref) !== undefined;
    admitted.add(e?.ref);
    return !isNext || !isBooked;
  });
}

/** Opens the journal at `path`, restoring its book, or starts an empty one over `cap`. */
export function openLegJournal(path: string, cap: contracts.Money): LegJournal {
  let book = createJobBook({ cap });
  const events: LegEvent[] = [];
  if (existsSync(path)) {
    const file = JSON.parse(readFileSync(path, "utf8")) as JournalFile;
    const isFile = file?.journal === "reference-agent.leg-job-journal" && file.schemaVersion === 1;
    if (!isFile || contracts.compareMoney(file.cap, cap) !== "equal") {
      throw refused("the journal is a leg-job journal over the same cap");
    }
    book = createJobBook({ cap, journal: file.book });
    const isList = (x: unknown): boolean => Array.isArray(x);
    if (!isList(file.events) || strayEvent(file.events, book) !== -1) {
      throw refused("each event follows from the events before it and the book");
    }
    events.push(...file.events);
  }
  const write = () => {
    const file: JournalFile = {
      journal: "reference-agent.leg-job-journal",
      schemaVersion: 1,
      cap,
      book: book.journal(),
      events,
    };
    writeFileSync(`${path}.tmp`, `${JSON.stringify(file, null, 2)}\n`);
    renameSync(`${path}.tmp`, path);
  };
  return {
    book,
    events,
    record(event) {
      events.push(event);
      write();
    },
    release(gate, amount, reference) {
      if (gate === "GATE-LIVE-1" && book.remaining("GATE-LIVE-0") === null) {
        const why = "GATE-LIVE-0's share is released first (spec §3.8)";
        return contracts.refusal("invalid_params", why, ["release", gate]);
      }
      const r = book.release(gate, amount, reference);
      write();
      return r;
    },
    reconcile(ref, cost) {
      const r = book.reconcile(ref, cost);
      write();
      return r;
    },
  };
}
