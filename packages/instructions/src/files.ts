/**
 * The read-only filesystem port scope selection reads through (K5 §3.2's `FileSnapshot`;
 * REQ-KRN-702, -703), and its Node adapter. The port never follows a link: a listing reports a link
 * and whether its target stays inside the root, so a caller refuses an escape or an alias before it
 * probes one. A read binds to the identity the listing saw (device, inode, size and modification
 * time), so a file swapped between selection and read is refused `source_changed`, never used. On
 * darwin a read opens with `O_NOFOLLOW_ANY`, so a directory swapped for a link after its listing is
 * refused too, and every read opens non-blocking, so a FIFO put at a listed name is refused at once.
 */
import type { BigIntStats } from "node:fs";
import { constants } from "node:fs";
import { lstat, open, readdir, realpath } from "node:fs/promises";
import { join, sep } from "node:path";
import { type Refusal, type Result, err, ok } from "@heniochos/contracts";
import { refuse } from "./kinds.js";

export type EntryKind = "file" | "directory" | "link" | "other";
/** One directory entry: a link carries `inside`, whether its resolved target stays inside the root. */
export interface ListedEntry {
  readonly name: string;
  readonly kind: EntryKind;
  readonly identity: string;
  readonly size: number;
  readonly inside?: boolean;
}
export interface InstructionFiles {
  /** A root's resolved path: it must be an existing directory. */
  root(path: string): Promise<Result<string, Refusal>>;
  /** One directory's entries below a resolved root, in byte order, never following a link; `undefined` when the directory does not exist. */
  list(
    root: string,
    dir: readonly string[],
  ): Promise<Result<readonly ListedEntry[] | undefined, Refusal>>;
  /** A file's bytes, read only while it is still the file `identity` names. */
  read(
    root: string,
    path: readonly string[],
    identity: string,
  ): Promise<Result<Uint8Array, Refusal>>;
}

/** The key two names collide under: Unicode compatibility normalization, then case folding. */
export const foldName = (name: string): string => name.normalize("NFKC").toLowerCase();
/** A root-relative path's segments: never absolute, never an empty, `.` or `..` segment, a backslash or a NUL. */
export function segments(path: string): Result<readonly string[], Refusal> {
  if (path === "") {
    return ok([]);
  }
  const parts = path.split("/");
  if (parts.some((s) => s === "" || s === "." || s === ".." || /[\\\0]/u.test(s))) {
    return err(
      refuse("path_escape", "a target is a root-relative path with no empty, `.` or `..` segment"),
    );
  }
  return ok(parts);
}
const bytes = (a: string, b: string) => Buffer.compare(Buffer.from(a), Buffer.from(b));
const identityOf = (s: BigIntStats) => `${s.dev}:${s.ino}:${s.size}:${s.mtimeNs}`;
/**
 * darwin's `O_NOFOLLOW_ANY` (`<sys/fcntl.h>`, 0x20000000), which Node's `fs.constants` does not name: an
 * open refuses a link at any component of its path, where `O_NOFOLLOW` refuses one only as the last. It
 * never combines with `O_NOFOLLOW` (`EINVAL`), and only darwin defines it (ADR-361).
 */
const O_NOFOLLOW_ANY = 0x20000000;
/** Whether resolved path `p` is `root` or inside it. */
export const within = (root: string, p: string): boolean => p === root || p.startsWith(root + sep);

/** The Node adapter over `node:fs/promises`. Every read opens non-blocking with `O_NOFOLLOW_ANY` on darwin, `O_NOFOLLOW` elsewhere, and checks the open file's identity before reading. */
export function nodeFiles(): InstructionFiles {
  return {
    async root(path) {
      try {
        const real = await realpath(path);
        return (await lstat(real)).isDirectory()
          ? ok(real)
          : err(refuse("root_ambiguous", "a root is a directory"));
      } catch {
        return err(refuse("root_ambiguous", "a root is an existing directory"));
      }
    },
    async list(root, dir) {
      const at = join(root, ...dir);
      let names: string[];
      try {
        names = (await readdir(at)).sort(bytes);
      } catch (e) {
        return (e as { code?: string }).code === "ENOENT"
          ? ok(undefined)
          : err(refuse("source_changed", "a selected directory could not be listed"));
      }
      const out: ListedEntry[] = [];
      for (const name of names) {
        const s = await lstat(join(at, name), { bigint: true }).catch(() => undefined);
        if (!s) {
          return err(
            refuse("source_changed", "a listed entry disappeared before it was inspected"),
          );
        }
        const plain: EntryKind = s.isFile() ? "file" : "other";
        const kind: EntryKind = s.isSymbolicLink() ? "link" : s.isDirectory() ? "directory" : plain;
        const inside =
          kind === "link"
            ? await realpath(join(at, name)).then(
                (p) => within(root, p),
                () => false,
              )
            : undefined;
        out.push({
          name,
          kind,
          identity: identityOf(s),
          size: Number(s.size),
          ...(inside === undefined ? {} : { inside }),
        });
      }
      return ok(out);
    },
    async read(root, path, identity) {
      const at = join(root, ...path);
      const handle = await (
        process.platform === "darwin"
          ? open(at, constants.O_RDONLY | constants.O_NONBLOCK | O_NOFOLLOW_ANY)
          : open(at, constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW)
      ).catch(() => undefined);
      if (!handle) {
        return err(
          refuse("source_changed", "the selected file could not be opened as a regular file"),
        );
      }
      try {
        const s = await handle.stat({ bigint: true });
        if (identityOf(s) !== identity) {
          return err(refuse("source_changed", "the file read is not the file selected"));
        }
        const data = await handle.readFile();
        return BigInt(data.length) === s.size
          ? ok(new Uint8Array(data))
          : err(refuse("source_changed", "the file changed while it was read"));
      } finally {
        await handle.close();
      }
    },
  };
}
