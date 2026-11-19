// T4 (REQ-SCOPE-103): in-memory archive expansion for the sweeps: recognised by content, nested to a
// bound, and failing closed on what it cannot read.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { run } from "../lib/common.mjs";
import { archiveKind, expandArchive } from "../lib/archive.mjs";
import { parseTar } from "../lib/tar.mjs";
import { tempDir, writeTree } from "./helpers.mjs";
import { childEnv, zip } from "./repo.mjs";

const names = (members) => members.map((m) => m.name).filter((n) => !n.endsWith("/"));

describe("archive expansion", () => {
  it("expands gzip, tar and zip by their bytes, whatever the file is called", () => {
    expect(names(expandArchive(gzipSync("hello\n"), "notes.txt.gz"))).toEqual(["notes.txt"]);
    const dir = writeTree(tempDir(), { "d/a.txt": "a\n" });
    expect(
      run("tar", ["-cf", join(dir, "plain.dat"), "-C", dir, "d"], {
        env: childEnv({ COPYFILE_DISABLE: "1" }),
      }).status,
    ).toBe(0);
    expect(names(expandArchive(readFileSync(join(dir, "plain.dat")), "plain.dat"))).toEqual([
      "d/a.txt",
    ]);
    const z = zip({ "a.txt": "stored\n", "b/c.txt": "deflated\n" });
    expect(expandArchive(z, "x.bin").map((m) => [m.name, m.body.toString()])).toEqual([
      ["a.txt", "stored\n"],
      ["b/c.txt", "deflated\n"],
    ]);
    expect([
      archiveKind(Buffer.from("plain text")),
      expandArchive(Buffer.from("plain text"), "t"),
    ]).toEqual([null, []]);
  });

  it("names nested members outer!inner and refuses nesting past three levels", () => {
    const two = zip({ "inner.zip": zip({ "leaf.txt": "x\n" }) });
    expect(names(expandArchive(two, "outer.zip"))).toEqual(["inner.zip", "inner.zip!leaf.txt"]);
    let deep = zip({ "leaf.txt": "x\n" });
    for (let i = 0; i < 3; i++) {
      deep = zip({ [`level${i}.zip`]: deep });
    }
    expect(() => expandArchive(deep, "deep.zip")).toThrow("nested past the bound");
  });

  it("throws on a corrupt archive so that a sweep fails closed", () => {
    expect(() =>
      expandArchive(Buffer.concat([Buffer.from("PK\x03\x04"), Buffer.alloc(40)]), "z"),
    ).toThrow();
    expect(() => expandArchive(Buffer.from([0x1f, 0x8b, 8, 0]), "g")).toThrow();
    const header = Buffer.alloc(1024);
    header.write("a.txt", 0);
    header.write("zzzzzzzzzzz", 124);
    header.write("ustar", 257);
    expect(() => parseTar(header)).toThrow("corrupt tar entry");
  });
});
