import { describe, expect, it } from "vitest";
import { describeTemplate, templateName } from "../src/index.js";

describe("package template", () => {
  it("describes itself and the Node line it runs on", () => {
    const info = describeTemplate();
    expect(info.name).toBe(templateName);
    expect(info.runtime).toBe(`node ${process.versions.node}`);
  });

  it("runs on the Node line the matrix selected", () => {
    const selected = process.env.HENIOCHOS_NODE_VERSION;
    if (selected) {
      expect(process.version).toBe(selected);
    }
  });
});
