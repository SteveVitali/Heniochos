// FIX.12 AC5's child (ADR-405): it imports the SQLite subpath as a lease holder's process does, writes
// its `localHost().process` as one JSON line, and stays alive until its stdin closes or it is killed.
// It reads no environment, writes no file and opens no socket.
import { localHost } from "@heniochos/ledger/sqlite";

process.stdin.once("end", () => process.exit(0));
process.stdin.resume();
process.stdout.write(`${JSON.stringify(localHost().process)}\n`);
