/**
 * The local host's start-time reading (ADR-405; REQ-RUN-331, REQ-RUN-330; R3 §5.3): this process's
 * own start, and a probe of another lease holder's process that reads, on macOS only, the start of
 * the process now holding the holder's pid. A start more than `START_TOLERANCE_MS` after the holder's
 * recorded start is reported, so `holderDead` finds a holder whose pid another process has taken
 * dead; any other reading is reported as the holder's own start, and an unread one not at all.
 * Internal: only `sqlite.ts` imports it, so `node:child_process` loads on the SQLite subpath alone.
 * Nothing runs at import.
 */
import { type ExecFileSyncOptionsWithStringEncoding, execFileSync } from "node:child_process";
import type { Instant } from "@heniochos/contracts";
import type { LeaseHost, ProcessProbe } from "./lease.js";

/**
 * How much later than a holder's recorded start the process at its pid may have started and still be
 * the holder, in milliseconds (ADR-405 decision 2). A live holder's reading is its fork, floored to
 * the second, and its record is Node's time origin moments later, each fixed for the process's life,
 * so its reading is never later than its record except across a backward clock step inside its
 * start-up: 5 s is the margin for that. A reused pid's process starts at least one wrap of the pid
 * space after the holder's, about 20 s at the fastest seen on the build host. An earlier reading is
 * never a reuse, so that side has no bound.
 */
export const START_TOLERANCE_MS = 5_000;

/** The clocks this process's start is taken from. */
export interface StartClock {
  /** `performance.timeOrigin`: the wall clock as this Node process began, in epoch milliseconds. */
  readonly timeOrigin: number;
  /** `Date.now()`, in epoch milliseconds. */
  readonly now: () => number;
  /** `process.uptime()`, in seconds. */
  readonly uptime: () => number;
}

/** The start, in epoch milliseconds, of the process holding `pid`, or undefined when unreadable. */
export type StartReader = (pid: number) => number | undefined;

/** The reads a holder probe takes, injected so that each of its decisions runs over fakes. */
export interface HostReads {
  /** This process: its pid and the start its lease holders record. */
  readonly self: { readonly pid: number; readonly processStart: string };
  /** `process.kill(pid, 0)`: returns when a process holds `pid`, or throws an error with a `code`. */
  readonly signal: (pid: number) => void;
  /** The platform's start reader; absent where it has none (`startReader`). */
  readonly readStart?: StartReader | undefined;
}

/** `execFileSync`'s string form, injected so that the reader's call is checked with no process. */
export type ExecFile = (
  file: string,
  args: readonly string[],
  options: ExecFileSyncOptionsWithStringEncoding,
) => string;

/** `heniochos/lease-holder@1`'s `processStart` pattern: a UTC instant, to at most nanoseconds. */
const INSTANT =
  /^[0-9]{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12][0-9]|3[01])T(?:[01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9](?:\.[0-9]{1,9})?Z$/u;
/** `ps -o lstart=` under `LC_ALL=C`: weekday, month, the day space-padded, the time and the year. */
const LSTART =
  /^[A-Z][a-z]{2} ([A-Z][a-z]{2}) {1,2}([1-9]|[12][0-9]|3[01]) ([01][0-9]|2[0-3]):([0-5][0-9]):([0-5][0-9]) ([0-9]{4})$/u;
const MONTHS: readonly string[] = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const GONE: ProcessProbe = { kind: "gone" };
const NO_START: ProcessProbe = { kind: "running" };

/**
 * This process's start, as its lease holders record it (REQ-RUN-330): Node's time origin, the wall
 * clock as this process began, which no later clock step or host sleep moves; only where that gives
 * no finite reading, the clock less the uptime, rounded to the millisecond. It reads no other process
 * and starts no child process.
 */
export function ownStart(clock: StartClock): Instant {
  const origin = new Date(clock.timeOrigin);
  const start = Number.isFinite(origin.getTime())
    ? origin
    : new Date(Math.round(clock.now() - clock.uptime() * 1000));
  return start.toISOString();
}

/**
 * The probe of another holder's process over `reads`. With no start reader it answers as before
 * ADR-405: gone on `ESRCH`, otherwise running with no start. With one, in order:
 * 1. a pid that is not a positive safe integer is running, unsignalled and unread;
 * 2. this process (its pid and its start string) is running with that start, unsignalled and unread;
 * 3. `ESRCH` is gone; any code but `EPERM` is running with no start; success or `EPERM` goes on;
 * 4. a holder start that does not match the lease holder's pattern and parse is running, no start;
 * 5. the self-check: the reader's reading of this process must not be later than its recorded start
 *    by step 6's rule. A pass is kept for the probe's life; a failure is not, and is running, no start;
 * 6. the pid's start is read: unread is running with no start; more than `START_TOLERANCE_MS` after
 *    the holder's start is running with that start; any other reading is running with the holder's.
 *
 * So `holderDead` finds a later start dead, a match alive, and no start never dead.
 */
export function holderProbe(reads: HostReads): LeaseHost["probe"] {
  const { self, signal, readStart } = reads;
  if (readStart === undefined) {
    return (holder) => (signalCode(signal, holder.pid) === "ESRCH" ? GONE : NO_START);
  }
  let isSelfChecked = false;
  const selfCheck = (): boolean => {
    if (!isSelfChecked) {
      const recorded = recordedMs(self.processStart);
      const read = readStart(self.pid);
      isSelfChecked = recorded !== undefined && read !== undefined && !isLater(read, recorded);
    }
    return isSelfChecked;
  };

  return (holder) => {
    const isPid = Number.isSafeInteger(holder.pid) && holder.pid > 0;
    if (!isPid) {
      return NO_START;
    }
    if (holder.pid === self.pid && holder.processStart === self.processStart) {
      return { kind: "running", processStart: holder.processStart };
    }
    const code = signalCode(signal, holder.pid);
    if (code === "ESRCH") {
      return GONE;
    }
    const recorded = recordedMs(holder.processStart);
    const isHeld = code === undefined || code === "EPERM";
    if (!isHeld || recorded === undefined || !selfCheck()) {
      return NO_START;
    }
    const read = readStart(holder.pid);
    if (read === undefined) {
      return NO_START;
    }
    const seen = isLater(read, recorded) ? new Date(read).toISOString() : holder.processStart;
    return { kind: "running", processStart: seen };
  };
}

/**
 * The start reader for `platform`, or undefined where there is none: every platform but `darwin`
 * (ADR-405 decision 9). On `darwin` each read runs `/bin/ps -o lstart= -p <pid>` once, by its
 * absolute path, with no shell, `LC_ALL=C` and `TZ=UTC` as its whole environment, stdin closed,
 * stderr dropped, its output capped at 4 KiB and `SIGKILL` at 2 s. A throw (a timeout, a pid with no
 * process, a spawn error) or an output that does not parse reads as no start.
 */
export function startReader(
  platform: string,
  exec: ExecFile = execFileSync,
): StartReader | undefined {
  if (platform !== "darwin") {
    return undefined;
  }
  return (pid) => {
    try {
      const text = exec("/bin/ps", ["-o", "lstart=", "-p", String(pid)], {
        encoding: "utf8",
        env: { LC_ALL: "C", TZ: "UTC" },
        timeout: 2_000,
        killSignal: "SIGKILL",
        maxBuffer: 4_096,
        stdio: ["ignore", "pipe", "ignore"],
        shell: false,
      });
      return parseLstart(text);
    } catch {
      // A timeout, a non-zero exit or a spawn error leaves the start unread: today's answer.
      return undefined;
    }
  };
}

/**
 * `ps -o lstart=`'s text under `LC_ALL=C` and `TZ=UTC` (`Tue Dec 15 15:44:52 2026`, the day
 * space-padded, the column padded and ended by a newline), read as UTC to the second, in epoch
 * milliseconds; undefined for any other text.
 */
export function parseLstart(text: string): number | undefined {
  const match = LSTART.exec(text.trim());
  if (match === null) {
    return undefined;
  }
  const month = MONTHS.indexOf(match[1] ?? "");
  const [day, hours, minutes, seconds, year] = [2, 3, 4, 5, 6].map((i) => Number(match[i]));
  const at = Date.UTC(year ?? Number.NaN, month, day, hours, minutes, seconds);
  return month < 0 || !Number.isFinite(at) ? undefined : at;
}

/** A recorded start in epoch milliseconds, when it matches the lease holder's pattern and parses. */
function recordedMs(processStart: string): number | undefined {
  const at = INSTANT.test(processStart) ? Date.parse(processStart) : Number.NaN;
  return Number.isFinite(at) ? at : undefined;
}

/** Whether a read start is a later process's: more than the tolerance after the recorded start. */
function isLater(read: number, recorded: number): boolean {
  return read - recorded > START_TOLERANCE_MS;
}

/** The code `signal(pid)` threw (an empty string for none), or undefined when it returned. */
function signalCode(signal: (pid: number) => void, pid: number): string | undefined {
  try {
    signal(pid);
    return undefined;
  } catch (error) {
    const code = typeof error === "object" && error !== null && "code" in error ? error.code : "";
    return typeof code === "string" ? code : "";
  }
}
