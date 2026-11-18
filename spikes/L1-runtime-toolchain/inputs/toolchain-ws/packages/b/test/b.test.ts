import { replay } from "../src/index.ts";
describe("replay", () => {
  for (let n = 1; n <= 25; n++) {
    it(`replays ${n} events`, () => {
      const kinds = Array.from({ length: n }, (_, i) => (i % 2 ? "model.response" : "tool.result"));
      const p = replay(kinds);
      expect((p["model.response"] ?? 0) + (p["tool.result"] ?? 0)).toBe(n);
    });
  }
});
