/**
 * Run and conversation ids (REQ-RUN-200; R2 §3.3, §3.5; ADR-106). A run and a conversation get a
 * UUIDv7 id (RFC 9562 §5.7, canonical lowercase text) when they are created, from an injected id
 * source; an event gets no id of its own, because its identity is `(runId, seq)`. `uuidv7` builds
 * the default source from an injected clock and randomness, so a fixture fixes every id it mints.
 */
import {
  type Clock,
  ContractViolation,
  type IdSource,
  type RandomSource,
  systemClock,
  systemRandom,
} from "@heniochos/contracts";

const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const MAX_MS = 2 ** 48;

/** True when `id` is a UUIDv7 in canonical lowercase text. */
export const isUuidV7 = (id: unknown): id is string => typeof id === "string" && UUID_V7.test(id);

/** A UUIDv7 source: 48 bits of the clock's milliseconds, then 74 random bits from `random`, with the version and variant set. */
export function uuidv7(
  deps: { readonly clock?: Clock; readonly random?: RandomSource } = {},
): IdSource {
  const clock = deps.clock ?? systemClock;
  const random = deps.random ?? systemRandom;
  const bits16 = (): number => {
    const r = random.next();
    if (!(r >= 0 && r < 1)) {
      throw new ContractViolation(
        "ledger/random_out_of_range",
        "random-in-unit-interval",
        "the random source returned a value outside [0, 1)",
      );
    }
    return Math.floor(r * 0x10000);
  };
  const hex = (n: number, width: number): string => n.toString(16).padStart(width, "0");
  return {
    next() {
      const ms = clock.now();
      if (!Number.isInteger(ms) || ms < 0 || ms >= MAX_MS) {
        throw new ContractViolation(
          "ledger/clock_out_of_range",
          "uuidv7-millisecond-clock",
          "the clock returned a time a UUIDv7 cannot hold",
        );
      }
      const [a, b, c, d, e] = [bits16(), bits16(), bits16(), bits16(), bits16()];
      const time = hex(ms, 12);
      return `${time.slice(0, 8)}-${time.slice(8)}-${hex(0x7000 | (a & 0x0fff), 4)}-${hex(0x8000 | (b & 0x3fff), 4)}-${hex(c, 4)}${hex(d, 4)}${hex(e, 4)}`;
    },
  };
}

/** The run and conversation ids a run's creator mints from `ids`; a source that yields anything but a UUIDv7 breaks its contract. */
export function runIds(ids: IdSource): { run(): string; conversation(): string } {
  const mint = (what: string): string => {
    const id = ids.next();
    if (!isUuidV7(id)) {
      throw new ContractViolation(
        "ledger/id_not_uuidv7",
        "run-and-conversation-ids-are-uuidv7",
        `the id source returned a ${what} id that is not a UUIDv7`,
      );
    }
    return id;
  };
  return { run: () => mint("run"), conversation: () => mint("conversation") };
}
