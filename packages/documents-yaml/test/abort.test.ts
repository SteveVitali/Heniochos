// T65c (ADR-230): bounded work rejects an abort with an `Error`. The caller's reason is the rejection
// when it is one; any other reason is the cause of the `Error` it rejects with.
import { describe, expect, it } from "vitest";
import { createYamlParser } from "@heniochos/documents-yaml";
import { TEST_BOUNDS } from "./bounds.js";

const TEXT = "name: a skill";

const rejection = (p: Promise<unknown>): Promise<unknown> =>
  p.then(
    () => undefined,
    (e: unknown) => e,
  );

describe("an abort of bounded work", () => {
  it("rejects with the caller's reason when it is an error, before and during the work", async () => {
    const parser = createYamlParser(TEST_BOUNDS);
    const stopped = new Error("the caller stopped");
    expect(await rejection(parser.parse(TEXT, { signal: AbortSignal.abort(stopped) }))).toBe(
      stopped,
    );
    const ac = new AbortController();
    const pending = rejection(parser.parse(TEXT, { signal: ac.signal }));
    ac.abort(stopped);
    expect(await pending).toBe(stopped);
  });

  it("rejects a reason that is not an error with an error that carries it, before and during the work", async () => {
    const parser = createYamlParser(TEST_BOUNDS);
    const early = await rejection(parser.parse(TEXT, { signal: AbortSignal.abort("stop") }));
    expect(early).toBeInstanceOf(Error);
    expect((early as Error).cause).toBe("stop");
    const ac = new AbortController();
    const pending = rejection(parser.parse(TEXT, { signal: ac.signal }));
    ac.abort("stop");
    const late = await pending;
    expect(late).toBeInstanceOf(Error);
    expect((late as Error).cause).toBe("stop");
  });
});
