// Globals (describe/it/expect) so the same file runs under `vitest run --globals` and `bun test`.
import { append, project } from "../src/index.ts";
describe("append", () => {
  for (let n = 1; n <= 25; n++) {
    it(`assigns seq ${n}`, () => {
      let log = [] as ReturnType<typeof append>;
      for (let i = 0; i < n; i++) log = append(log, "tool.call");
      expect(log.at(-1)?.seq).toBe(n);
    });
  }
  it("projects counts", () => {
    expect(project(append(append([], "a"), "a"))).toEqual({ a: 2 });
  });
});
