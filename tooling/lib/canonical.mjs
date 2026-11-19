// RFC 8785 canonical JSON over I-JSON, and its `sha256:` digest, with no dependency (ADR-079). The
// frozen-lock gate runs before any dependency executes, TypeScript included (REQ-PLAT-208), so it
// cannot load the built `contracts`. These bytes equal `contracts`' `canonicalize` and `digest`
// (ADR-025): a test holds them to T3's golden vectors and to the built functions.
import { createHash } from "node:crypto";

const refuse = (code, path) => {
  throw Object.assign(new TypeError(`not I-JSON: ${code} at /${path.join("/")}`), { code, path });
};
const plain = (v) => {
  const p = Object.getPrototypeOf(v);
  return p === Object.prototype || p === null;
};

function serialize(v, path) {
  if (v === null || typeof v === "boolean") {
    return JSON.stringify(v);
  }
  if (typeof v === "string") {
    return JSON.stringify(v.isWellFormed() ? v : refuse("lone_surrogate", path));
  }
  if (typeof v === "number") {
    if (!Number.isFinite(v)) {
      refuse("non_finite_number", path);
    }
    if (Number.isInteger(v) && !Number.isSafeInteger(v)) {
      refuse("unsafe_integer", path);
    }
    return JSON.stringify(v);
  }
  if (Array.isArray(v)) {
    const out = [];
    for (let i = 0; i < v.length; i++) {
      out.push(i in v ? serialize(v[i], [...path, i]) : refuse("implicit_absence", [...path, i]));
    }
    return `[${out.join(",")}]`;
  }
  if (typeof v === "object" && plain(v)) {
    const keys = Object.keys(v).sort();
    return `{${keys.map((k) => (v[k] === undefined ? refuse("implicit_absence", [...path, k]) : `${JSON.stringify(k)}:${serialize(v[k], [...path, k])}`)).join(",")}}`;
  }
  return refuse(typeof v === "object" ? "not_plain_object" : typeof v, path);
}

/** The canonical text of an I-JSON value; anything else throws a TypeError with a `code` and `path`. */
export const canonicalJson = (value) => serialize(value, []);
/** `sha256:` and the lower-case hex SHA-256 of the canonical UTF-8 text. */
export const jsonDigest = (value) =>
  `sha256:${createHash("sha256").update(canonicalJson(value), "utf8").digest("hex")}`;
