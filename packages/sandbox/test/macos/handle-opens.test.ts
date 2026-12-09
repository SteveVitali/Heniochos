import "./no-network.js";
// FIX.2 AC4 to AC7 (ADR-361; REQ-SEC-100, REQ-SEC-104, REQ-SEC-500): the macOS handle's host-side acts
// open link-free at every component (darwin's `O_NOFOLLOW_ANY`) and non-blocking, act only on regular
// files, read a write's pre-image through the write's own descriptor, answer a moved pre-image
// `pre_image_mismatch`, and walk `list` and `snapshot` link-free. Each case is the handle's own call
// over support.ts' world in its own temporary root, with no command run, so no `sandbox-exec` starts.
// Links are made with `symlinkSync` and the FIFO with `/usr/bin/mkfifo` (no shell), each under the
// case's root, and the case closes its own FIFO descriptor.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmodSync,
  closeSync,
  constants,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  readSync,
  readdirSync,
  renameSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { type Digest, RefusedError } from "@heniochos/contracts";
import type { FileEntry } from "@heniochos/contracts/compute";
import { afterEach, describe, expect, it } from "vitest";
import { type World, backend, dispose, placement, profileOf, world } from "./support.js";

const bytes = (s: string) => new TextEncoder().encode(s);
const sha = (b: Uint8Array) => `sha256:${createHash("sha256").update(b).digest("hex")}` as Digest;
const SECRET = "fake outside marker\n";
const UNREACHABLE = { code: "entry_unreachable", path: ["path"] };
const MISMATCH = { code: "pre_image_mismatch", path: ["expectPre"] };

let w: World | undefined;
const held: number[] = [];
afterEach(() => {
  for (const fd of held.splice(0)) {
    closeSync(fd);
  }
  dispose(w);
  w = undefined;
});
/** The world's handle over a read-write workspace, as `cases.ts`' handle cases make it. */
async function handleOf() {
  w = world();
  return { x: w, h: await placement(backend(w).backend, profileOf(w)) };
}
const refusalOf = async (stream: AsyncIterable<FileEntry>, seen: FileEntry[] = []) => {
  try {
    for await (const e of stream) {
      seen.push(e);
    }
  } catch (e) {
    return e instanceof RefusedError ? e.refusal : e;
  }
  return null;
};

describe("AC4: the handle on a link it did not decide", () => {
  /** `lk` to `<outside>/real/deep` and `d` to `lk/../made`: the decision reads `<ws>/d`, the kernel `<outside>/real/made`. */
  async function linkPair() {
    const { x, h } = await handleOf();
    mkdirSync(join(x.outside, "real", "deep"), { recursive: true });
    mkdirSync(join(x.outside, "real", "made"));
    writeFileSync(join(x.outside, "real", "made", "secret.txt"), SECRET);
    symlinkSync(join(x.outside, "real", "deep"), join(x.ws, "lk"));
    symlinkSync("lk/../made", join(x.ws, "d"));
    return { x, h, made: join(x.outside, "real", "made") };
  }

  it("refuses the read, the write and the pre-image read through the pair, and the listing", async () => {
    const { h, made } = await linkPair();
    expect(await h.readFile("d/secret.txt")).toMatchObject(UNREACHABLE);
    expect(await h.writeFile("d/new.txt", bytes("new\n"))).toMatchObject(UNREACHABLE);
    expect(existsSync(join(made, "new.txt"))).toBe(false);
    for (const expectPre of [sha(bytes(SECRET)), sha(bytes("other\n"))]) {
      expect(await h.writeFile("d/secret.txt", bytes("over\n"), { expectPre })).toMatchObject(
        UNREACHABLE,
      );
    }
    expect(readFileSync(join(made, "secret.txt"), "utf8")).toBe(SECRET);
    const seen: FileEntry[] = [];
    expect(await refusalOf(h.list("d"), seen)).toMatchObject(UNREACHABLE);
    expect(seen).toEqual([]);
    expect(readdirSync(made)).toEqual(["secret.txt"]);
  });

  it("opens a link-free path with the flag, under the checkout and under the case's root", async () => {
    const { x } = await handleOf();
    for (const p of [fileURLToPath(import.meta.url), join(x.ws, "src", "main.txt")]) {
      closeSync(openSync(p, constants.O_RDONLY | 0x20000000));
    }
  });
});

describe("AC5: the pre-image, regular files and the code", () => {
  it("rewrites exact bytes through the write's own descriptor, shorter and longer", async () => {
    const { x, h } = await handleOf();
    const long = `${"L".repeat(63)}\n`;
    for (const [from, to] of [
      [long, "short"],
      ["short", long],
    ] as const) {
      writeFileSync(join(x.ws, "src", "f.txt"), from);
      expect(await h.writeFile("src/f.txt", bytes(to), { expectPre: sha(bytes(from)) })).toEqual({
        kind: "written",
        post: sha(bytes(to)),
      });
      expect(readFileSync(join(x.ws, "src", "f.txt"), "utf8")).toBe(to);
    }
  });

  it("answers a moved or absent pre-image pre_image_mismatch, writing and making nothing", async () => {
    const { x, h } = await handleOf();
    const wrong = sha(bytes("not the file\n"));
    expect(await h.writeFile("src/main.txt", bytes("over\n"), { expectPre: wrong })).toMatchObject(
      MISMATCH,
    );
    expect(readFileSync(join(x.ws, "src", "main.txt"), "utf8")).toBe("workspace file\n");
    expect(
      await h.writeFile("src/absent.txt", bytes("made\n"), { expectPre: wrong }),
    ).toMatchObject(MISMATCH);
    expect(existsSync(join(x.ws, "src", "absent.txt"))).toBe(false);
  });

  it("refuses a directory and a FIFO for every act, and a read-only file before the compare", async () => {
    const { x, h } = await handleOf();
    const fifo = join(x.ws, "src", "pipe");
    execFileSync("/usr/bin/mkfifo", [fifo]);
    const own = openSync(fifo, constants.O_RDWR | constants.O_NONBLOCK);
    held.push(own);
    for (const p of ["src", "src/pipe"]) {
      expect.soft(await h.readFile(p), p).toMatchObject(UNREACHABLE);
      expect.soft(await h.writeFile(p, bytes("x\n")), p).toMatchObject(UNREACHABLE);
      expect
        .soft(await h.writeFile(p, bytes("x\n"), { expectPre: sha(bytes("")) }), p)
        .toMatchObject(UNREACHABLE);
    }
    expect(() => readSync(own, new Uint8Array(8), 0, 8, null)).toThrow(
      expect.objectContaining({ code: "EAGAIN" }),
    );
    writeFileSync(join(x.ws, "src", "ro.txt"), "read only\n");
    chmodSync(join(x.ws, "src", "ro.txt"), 0o444);
    expect(
      await h.writeFile("src/ro.txt", bytes("x\n"), { expectPre: sha(bytes("other\n")) }),
    ).toMatchObject(UNREACHABLE);
    expect(readFileSync(join(x.ws, "src", "ro.txt"), "utf8")).toBe("read only\n");
  });
});

describe("AC6: the walk, link-free", () => {
  it("ends a listing whose directory is swapped for a link after it was yielded", async () => {
    const { x, h } = await handleOf();
    mkdirSync(join(x.ws, "src", "sub"));
    writeFileSync(join(x.ws, "src", "sub", "a.txt"), "inside\n");
    mkdirSync(join(x.outside, "o"));
    writeFileSync(join(x.outside, "o", "secret.txt"), SECRET);
    const it = h.list("src", { recursive: true, digests: true })[Symbol.asyncIterator]();
    const seen: FileEntry[] = [];
    for (let r = await it.next(); !r.done; r = await it.next()) {
      seen.push(r.value);
      if (r.value.path === "src/sub") {
        break;
      }
    }
    renameSync(join(x.ws, "src", "sub"), join(x.ws, "src", "aside"));
    symlinkSync(join(x.outside, "o"), join(x.ws, "src", "sub"));
    await expect(it.next()).rejects.toMatchObject({ refusal: UNREACHABLE });
    expect(seen.map((e) => e.path)).toEqual(["src/main.txt", "src/sub"]);
    expect(seen.some((e) => e.digest === sha(bytes(SECRET)))).toBe(false);
  });

  it("lists a link entry by its path and kind alone, and refuses a root it cannot enter", async () => {
    const { x, h } = await handleOf();
    symlinkSync(join(x.outside, "notes.txt"), join(x.ws, "src", "ln"));
    const seen: FileEntry[] = [];
    expect(await refusalOf(h.list("src", { digests: true }), seen)).toBeNull();
    expect(seen.find((e) => e.path === "src/ln")).toEqual({ path: "src/ln", kind: "symlink" });
    for (const p of ["src/main.txt", "absent"]) {
      expect(await refusalOf(h.list(p)), p).toMatchObject(UNREACHABLE);
    }
  });

  it("gives an ordinary listing the landed walk's paths, kinds, sizes, modes and digests", async () => {
    const { x, h } = await handleOf();
    mkdirSync(join(x.ws, "src", "dir"));
    writeFileSync(join(x.ws, "src", "dir", "b.txt"), "nested file\n");
    const seen: FileEntry[] = [];
    expect(await refusalOf(h.list("src", { recursive: true, digests: true }), seen)).toBeNull();
    const landed = (rel: string) => {
      const s = lstatSync(join(x.ws, rel));
      return {
        path: rel,
        kind: s.isDirectory() ? "directory" : "file",
        size: s.size,
        mode: s.mode & 0o7777,
        ...(s.isFile() ? { digest: sha(readFileSync(join(x.ws, rel))) } : {}),
      };
    };
    expect(seen).toEqual(["src/dir", "src/dir/b.txt", "src/main.txt"].map(landed));
  });
});

describe("AC7: the source guard", () => {
  const source = readFileSync(
    fileURLToPath(new URL("../../src/macos/backend.ts", import.meta.url)),
    "utf8",
  );
  /** What the guard refuses in a module's text, up to the provider's `create`. */
  const violations = (text: string) => {
    const out: string[] = [];
    for (const call of ["readFileSync(", "existsSync(", "lstatSync("]) {
      if (text.includes(call)) {
        out.push(call);
      }
    }
    for (let at = text.indexOf("openSync("); at >= 0; at = text.indexOf("openSync(", at + 1)) {
      let depth = 0;
      let end = at + "openSync".length;
      do {
        depth += text[end] === "(" ? 1 : text[end] === ")" ? -1 : 0;
        end += 1;
      } while (depth > 0 && end < text.length);
      const call = text.slice(at, end);
      if (!call.includes("O_NOFOLLOW_ANY") || !call.includes("O_NONBLOCK")) {
        out.push(call);
      }
    }
    if (!/^const O_NOFOLLOW_ANY = 0x20000000;$/mu.test(text)) {
      out.push("O_NOFOLLOW_ANY");
    }
    return out;
  };

  it("holds every act before the provider's create link-free, non-blocking and off path reads", () => {
    const end = source.indexOf("async create(");
    expect(end).toBeGreaterThan(0);
    const text = source.slice(0, end);
    expect(text).toMatch(/openSync\(/u);
    expect(violations(text)).toEqual([]);
    // `snapshot`'s landed walk, put back, fails the guard.
    const landed = "out.set(p, { d: sha(readFileSync(p)), m: lstatSync(p).mode & 0o7777 });";
    expect(violations(text + landed)).toEqual(["readFileSync(", "lstatSync("]);
  });
});
