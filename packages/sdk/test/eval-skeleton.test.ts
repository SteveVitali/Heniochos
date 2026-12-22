import "./no-network.js";
// T101e (worker ruling 3 for T101e; ADR-417): the verifier workspace's skeleton makes each staged
// artifact's parent. The macOS backend's `writeFile` makes no parent (`sandbox`'s `macos/backend.ts`), so
// before this a nested artifact (`src/<file>.ts`) was refused at staging and its scoring read
// `verifier_infrastructure`. (a) `skeletonOf` gives the parents once each; (b) a nested artifact is staged
// and scored over the fixture backend with its verifier's `writeFile` refusing a missing parent on disk,
// as the real one does, and the scoring is scorable; (c) an artifact path outside evals' `FILE` schema
// is refused at construction, so no skeleton parent can be absolute or hold `..`.
import { existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { refusal } from "@heniochos/contracts";
import { type RewardFileSpec, createRewardFileVerifier } from "@heniochos/evals";
import { describe, expect, it } from "vitest";
import { VERIFIER_PLACEMENT, skeletonOf } from "../src/defaults/eval-scorer.js";
import { ONE, evalWorld } from "./eval-support.js";

describe("the verifier's skeleton makes each staged artifact's parent (T101e; ADR-417)", () => {
  it("(a) gives a nested artifact's parent beside the outputs' and the instrument files', once each", () => {
    const spec = {
      outputs: { json: "logs/verifier/reward.json", txt: "logs/verifier/reward.txt" },
      instrument: [{ file: "tests/a.test.ts", digest: `sha256:${"1".repeat(64)}` }],
      artifacts: ["src/answer.ts", "src/gen.ts", "lib/deep/x.ts", "README.md"],
    } as unknown as RewardFileSpec;
    expect(skeletonOf(spec)).toEqual(["logs/verifier", "tests", "src", "lib/deep"]);
  });

  it("(b) stages a nested artifact and scores it on a backend whose writeFile makes no parent", async () => {
    const e = await evalWorld("eval-skeleton");
    const verifiers = join(e.root, "verifier");
    const refused: string[] = [];
    // The verifier's handle refuses a file whose parent is missing on disk, as the macOS backend does.
    const provider = e.b.provider as unknown as { setup: (ref: never) => Promise<object> };
    const setup = provider.setup.bind(provider);
    provider.setup = async (ref) => {
      const h = (await setup(ref)) as { writeFile: (...a: unknown[]) => Promise<unknown> };
      if ((ref as { placement?: string }).placement !== VERIFIER_PLACEMENT) {
        return h;
      }
      const parentMade = (path: string) =>
        dirname(path) === "." ||
        readdirSync(verifiers).some((d) => existsSync(join(verifiers, d, dirname(path))));
      return {
        ...h,
        writeFile: async (path: string, ...rest: unknown[]) => {
          if (parentMade(path)) {
            return h.writeFile(path, ...rest);
          }
          refused.push(path);
          return refusal("entry_unreachable", "no writable file can be at that path", ["path"]);
        },
      };
    };
    const run = await e.k.c.eval(e.request({ version: ONE.version }));
    const trial = run.ok ? run.value.trials[0] : undefined;
    expect([refused, trial?.scoring.record.outcome.kind, e.verified()]).toEqual([[], "scored", 1]);
  });

  it("(c) refuses at construction an artifact the FILE schema refuses, so no parent is absolute or holds ..", async () => {
    const e = await evalWorld("eval-skeleton-file");
    const record = ONE.cases[0] as Parameters<ReturnType<typeof e.verifier>>[0];
    const code = (artifacts: readonly string[]) => {
      try {
        createRewardFileVerifier(e.verifier({ artifacts })(record));
        return "ok";
      } catch (x) {
        return (x as { refusal?: { code?: string } }).refusal?.code;
      }
    };
    expect(["../x.ts", "/abs/x.ts", "src/../x.ts", "src//x.ts"].map((a) => code([a]))).toEqual(
      Array(4).fill("config_invalid"),
    );
    expect(code(["src/answer.ts"])).toBe("ok");
  });
});
