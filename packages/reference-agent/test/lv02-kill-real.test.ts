import "./no-network.js";
// T103's named real case (deliverable 7; ADR-432), gated and unpaid: an engine child killed at B3 of a
// sandboxed shell call on real `/usr/bin/sandbox-exec`, over T44's recorded exchanges with a fake key and
// egress beyond loopback denied. The command is long-running (`/usr/bin/env sleep 60`), so its group
// outlives the kill; the next holder's fence stops it before in-doubt recovery, read from the fence rows
// and the order of the resumed run's records. Beside it, P4's four aims over the composition's own
// sandbox: B3 after the inner `exec`, B4 after the inner `writeFile` (a second child, killed at its aim),
// mid-step inside the slot's stream (no sandbox; AC5's), and the store's commit notifications the
// approval aim reads. Gated by `LV02_KILL_REAL` and run alone by `COMMAND`, once; skipped in every suite
// run. It refuses to start while `ANTHROPIC_API_KEY` is set, and the value `refusal` stops it just past
// that check, for the refusal case. ADR-345's rules: per-test roots and no real home, the harness's own
// SIGKILLs only, a teardown over every placement's fence rows. Its reading goes to
// `<tmpdir>/heniochos-t103-kill-real.json`, with no path in it.
import { existsSync, realpathSync, writeFileSync } from "node:fs";
import { loadavg, tmpdir } from "node:os";
import { join } from "node:path";
import { contracts, sandboxMacos } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { NAME } from "./composed-world.js";
import { KEY_REFUSAL } from "./legs/lv03-free.js";
import { alive, killJob, killOnAim, recordsOf, snapshot, teardown } from "./legs/lv02-kill.js";

/** The one line that runs the case, from `packages/reference-agent`, through `env -i`, no loader. */
export const COMMAND =
  'env -i PATH="<node bin>:/usr/bin:/bin" HOME="<scratch>/home" TMPDIR="<scratch>/tmp" LV02_KILL_REAL=1 node ../../node_modules/vitest/vitest.mjs run test/lv02-kill-real.test.ts --maxWorkers=2 --testTimeout=900000 --hookTimeout=120000';
const FLAG = process.env.LV02_KILL_REAL;
const KEY = contracts.fakeCredential("anthropic-api-key", 104);
const SLEEP = ["/usr/bin/env", "sleep", "60"];

describe("LV-02's named real case (T103, deliverable 7)", () => {
  it.runIf(FLAG !== undefined)(
    "kills an engine child at B3 on the real backend; the next holder's fence stops its group first",
    async () => {
      if (process.env.ANTHROPIC_API_KEY !== undefined) {
        throw new Error(KEY_REFUSAL);
      }
      if (FLAG !== "1") {
        return;
      }
      if (process.platform !== "darwin" || !existsSync("/usr/bin/sandbox-exec")) {
        throw new Error("the real case needs macOS and /usr/bin/sandbox-exec");
      }
      const j = killJob("real", NAME, KEY);
      const home = join(j.root, "home");
      const fence = new sandboxMacos.FenceRegistry(join(home, ".heniochos", "state", "fence"));
      /** The live groups among `run`'s fence rows, by signal 0 only: none is signalled here. */
      const groups = (run: contracts.RunRef) =>
        (fence.read(run) ?? []).flatMap((x) => (x.pgid && !x.exited ? [alive(x.pgid)] : []));
      const reading: Record<string, unknown> = { at: new Date().toISOString(), load: loadavg() };
      const runs: contracts.RunRef[] = [];
      let b4run: contracts.RunRef | undefined;
      await j.run(async () => {
        const b4 = j.spawned({ mode: "start", aim: "b4", real: true }, join(j.root, "b4"), 1);
        b4run = (await b4.next("started", 300_000))?.run as contracts.RunRef;
        reading.b4 = await killOnAim(b4, 300_000);
        const e1 = j.spawned(
          { mode: "start", aim: "b3", argv: SLEEP, real: true },
          join(j.root, "k"),
        );
        reading.commits = (await e1.next("ready", 300_000))?.commits;
        runs.push((await e1.next("started", 300_000))?.run as contracts.RunRef);
        reading.b3 = await killOnAim(e1, 300_000);
        reading.survived = groups(runs[0] as contracts.RunRef);
        await snapshot(j.db(), join(j.root, "k", "store"));
        const e2 = j.spawned(
          { mode: "resume", run: runs[0] as contracts.RunRef, real: true },
          join(j.root, "k"),
        );
        const end = await e2.next("end", 600_000);
        reading.end = { kind: end?.kind, reason: end?.reason, effects: end?.effects };
        reading.after = groups(runs[0] as contracts.RunRef);
      });
      const kinds = (await recordsOf(j.db(), runs[0] as contracts.RunRef)).map((r) => r.kind);
      const from = kinds.indexOf("ledger.run.resumed");
      const at = (k: string) => kinds.indexOf(k, from);
      reading.order = [at("sandbox.fence.applied"), at("effects.effect.settled")];
      reading.teardown = [teardown(home, runs), teardown(join(j.rootOf(1), "home"), [b4run!])];
      reading.closed = await j.close();
      writeFileSync(
        join(realpathSync(tmpdir()), "heniochos-t103-kill-real.json"),
        `${JSON.stringify(reading, null, 2)}\n`,
      );
      const order = reading.order as [number, number];
      expect([(reading.b4 as { aim?: { aim?: string } }).aim?.aim, reading.commits]).toEqual([
        "b4",
        true,
      ]);
      expect([(reading.b3 as { signal?: string }).signal, reading.survived]).toEqual([
        "SIGKILL",
        [true],
      ]);
      expect([from > 0, order[0] > from, order[0] < order[1]]).toEqual([true, true, true]);
      const stops = (reading.teardown as { stopped: number[]; unconfirmed: number[] }[]).flatMap(
        (t) => [...t.stopped, ...t.unconfirmed],
      );
      expect([reading.after, stops, reading.closed]).toEqual([[false], [], [true, true, true]]);
    },
    900_000,
  );
});
