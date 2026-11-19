// In-memory expansion of archives (REQ-SCOPE-103: the members of tracked archives and of packed
// tarballs are swept without writing them anywhere). Archives are recognised by their magic bytes,
// not their names: gzip (and a tar inside it), tar (ustar) and zip (stored or deflated members).
// Nested archives are expanded to a bounded depth and every expansion is bounded in size; past a
// bound, or on a corrupt or unsupported archive, expansion throws so that the caller fails closed.
import { basename } from "node:path";
import { gunzipSync, inflateRawSync } from "node:zlib";
import { parseTar } from "./tar.mjs";

export const MAX_EXPANDED_BYTES = 256 * 1024 * 1024;
const MAX_DEPTH = 3;

const isGzip = (b) => b.length >= 2 && b[0] === 0x1f && b[1] === 0x8b;
const isZip = (b) =>
  b.length >= 4 &&
  b[0] === 0x50 &&
  b[1] === 0x4b &&
  ((b[2] === 3 && b[3] === 4) || (b[2] === 5 && b[3] === 6));
const isTar = (b) => b.length >= 512 && b.subarray(257, 262).toString("latin1") === "ustar";

/** The archive kind of a buffer, or null when it is not one this module expands. */
export const archiveKind = (b) => {
  if (isGzip(b)) {
    return "gzip";
  }
  return isZip(b) ? "zip" : isTar(b) ? "tar" : null;
};

function parseZip(buf) {
  let end = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 0xffff); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) {
    throw new Error("zip without an end record");
  }
  const count = buf.readUInt16LE(end + 10);
  let p = buf.readUInt32LE(end + 16);
  if (count === 0xffff || p === 0xffffffff) {
    throw new Error("zip64 is not supported");
  }
  const members = [];
  for (let k = 0; k < count; k++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) {
      throw new Error("corrupt zip directory");
    }
    const flags = buf.readUInt16LE(p + 8);
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLength = buf.readUInt16LE(p + 28);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.subarray(p + 46, p + 46 + nameLength).toString("utf8");
    p += 46 + nameLength + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
    if (flags & 1) {
      throw new Error("encrypted zip member");
    }
    if (buf.readUInt32LE(local) !== 0x04034b50) {
      throw new Error("corrupt zip member");
    }
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + size);
    if (method === 0) {
      members.push({ name, body: data });
    } else if (method === 8) {
      members.push({ name, body: inflateRawSync(data, { maxOutputLength: MAX_EXPANDED_BYTES }) });
    } else {
      throw new Error("unsupported zip compression");
    }
  }
  return members;
}

/**
 * Every member of the archive in `buf`, nested members named `outer!inner`; `name` names the
 * archive itself (a gzip of a single file yields one member, its name without `.gz`). Throws on a
 * corrupt, encrypted, unsupported or oversized archive, so a caller fails closed.
 */
export function expandArchive(buf, name, depth = 0) {
  const kind = archiveKind(buf);
  let members;
  if (kind === "gzip") {
    const inner = gunzipSync(buf, { maxOutputLength: MAX_EXPANDED_BYTES });
    members = isTar(inner)
      ? parseTar(inner)
      : [{ name: basename(name).replace(/\.gz$/i, "") || "member", body: inner }];
  } else if (kind === "zip") {
    members = parseZip(buf);
  } else if (kind === "tar") {
    members = parseTar(buf);
  } else {
    return [];
  }
  const out = [];
  let total = 0;
  for (const m of members) {
    total += m.body.length;
    if (total > MAX_EXPANDED_BYTES) {
      throw new Error("archive expands past the bound");
    }
    out.push(m);
    if (!archiveKind(m.body)) {
      continue;
    }
    if (depth + 1 >= MAX_DEPTH) {
      throw new Error("archive nested past the bound");
    }
    for (const n of expandArchive(m.body, m.name, depth + 1)) {
      total += n.body.length;
      if (total > MAX_EXPANDED_BYTES) {
        throw new Error("archive expands past the bound");
      }
      out.push({ name: `${m.name}!${n.name}`, body: n.body });
    }
  }
  return out;
}
