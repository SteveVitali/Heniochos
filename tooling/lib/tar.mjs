// Reads the entries of a gzipped tarball (an `npm pack` / `pnpm pack` artifact), or of a tar buffer, in memory.
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

/** Every file entry as { name, body }; throws on a corrupt archive. */
export const readTar = (file) => parseTar(gunzipSync(readFileSync(file)));

/** The entries of an uncompressed tar buffer, in memory. */
export function parseTar(buf) {
  const entries = [];
  let longName = null;
  for (let off = 0; off + 512 <= buf.length;) {
    const header = buf.subarray(off, off + 512);
    if (header.every((b) => b === 0)) {
      break;
    }
    const field = (start, len) =>
      header
        .subarray(start, start + len)
        .toString("utf8")
        .replace(/\0.*$/s, "");
    const size = parseInt(field(124, 12).trim() || "0", 8);
    if (!Number.isSafeInteger(size) || size < 0 || off + 512 + size > buf.length) {
      throw new Error("corrupt tar entry");
    }
    const type = field(156, 1);
    const body = buf.subarray(off + 512, off + 512 + size);
    if (type === "L") {
      longName = body.toString("utf8").replace(/\0.*$/s, "");
    } else if (type === "x") {
      longName = /\d+ path=([^\n]*)\n/.exec(body.toString("utf8"))?.[1] ?? longName;
    } else if (type !== "g") {
      const prefix = field(345, 155);
      entries.push({
        name: longName ?? (prefix ? `${prefix}/${field(0, 100)}` : field(0, 100)),
        body,
      });
      longName = null;
    }
    off += 512 + Math.ceil(size / 512) * 512;
  }
  return entries;
}
