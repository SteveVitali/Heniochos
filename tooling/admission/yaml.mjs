// The YAML subset pnpm writes (lockfile v9 and pnpm-workspace.yaml), read with no dependency so the
// frozen-lock gate runs before any dependency executes (REQ-PLAT-208; ADR-079). Block mappings and
// sequences, quoted and plain scalars, one-level flow collections and full-line comments. Anything
// else (anchors, tags, block scalars, tabs) throws: the gate fails closed rather than guess.
const unsupported = (n) => {
  throw new SyntaxError(`yaml-unsupported at line ${n}`);
};

/** Top-level comma split of a flow body, outside quotes and brackets. */
function splitFlow(s, n) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quote) {
      if (c === quote) {
        quote = null;
      }
      continue;
    }
    if (c === "'" || c === '"') {
      quote = c;
    } else if (c === "{" || c === "[") {
      depth++;
    } else if (c === "}" || c === "]") {
      depth--;
    } else if (c === "," && depth === 0) {
      parts.push(s.slice(start, i));
      start = i + 1;
    }
  }
  if (quote || depth) {
    unsupported(n);
  }
  const last = s.slice(start);
  return last.trim() ? [...parts, last] : parts;
}

/** Index of the `:` ending a mapping key in `s`, or -1. */
function keyEnd(s) {
  if (s[0] === "'" || s[0] === '"') {
    let i = 1;
    while (i < s.length && !(s[i] === s[0] && s[i + 1] !== s[0])) {
      i += s[i] === s[0] ? 2 : 1;
    }
    return s[i + 1] === ":" ? i + 1 : -1;
  }
  const m = /:(?=\s|$)/.exec(s);
  return m ? m.index : -1;
}

function scalar(raw, n) {
  const s = raw.trim();
  if (s[0] === "'") {
    return s.length > 1 && s.endsWith("'") ? s.slice(1, -1).replace(/''/g, "'") : unsupported(n);
  }
  if (s[0] === '"') {
    try {
      return JSON.parse(s);
    } catch {
      return unsupported(n);
    }
  }
  if (s[0] === "{" || s[0] === "[") {
    if (!s.endsWith(s[0] === "{" ? "}" : "]")) {
      unsupported(n);
    }
    const items = splitFlow(s.slice(1, -1), n);
    if (s[0] === "[") {
      return items.map((x) => scalar(x, n));
    }
    return Object.fromEntries(
      items.map((x) => {
        const t = x.trim();
        const k = keyEnd(t);
        return k < 0 ? unsupported(n) : [scalar(t.slice(0, k), n), scalar(t.slice(k + 1), n)];
      }),
    );
  }
  if (/^[&*!|>%@`]/.test(s) || /\s#/.test(s)) {
    unsupported(n);
  }
  if (s === "" || s === "null" || s === "~") {
    return null;
  }
  if (s === "true" || s === "false") {
    return s === "true";
  }
  return /^-?(0|[1-9]\d{0,14})$/.test(s) ? Number(s) : s;
}

/** Parses the subset into plain objects, arrays and scalars. */
export function parseYaml(text) {
  const lines = [];
  text.split("\n").forEach((raw, i) => {
    if (raw.includes("\t")) {
      unsupported(i + 1);
    }
    const body = raw.trimEnd();
    if (body.trim() && !body.trim().startsWith("#") && body !== "---") {
      lines.push({ indent: body.length - body.trimStart().length, text: body.trim(), n: i + 1 });
    }
  });
  let at = 0;
  function node(indent) {
    if (at >= lines.length || lines[at].indent < indent) {
      return null;
    }
    const own = lines[at].indent;
    if (lines[at].text.startsWith("- ") || lines[at].text === "-") {
      const out = [];
      while (at < lines.length && lines[at].indent === own && lines[at].text.startsWith("-")) {
        const rest = lines[at].text.slice(1).trim();
        if (!rest || keyEnd(rest) >= 0) {
          unsupported(lines[at].n);
        }
        out.push(scalar(rest, lines[at++].n));
      }
      return out;
    }
    const out = {};
    while (at < lines.length && lines[at].indent === own) {
      const { text: t, n } = lines[at++];
      const k = keyEnd(t);
      if (k < 0) {
        unsupported(n);
      }
      const key = String(scalar(t.slice(0, k), n));
      if (Object.hasOwn(out, key) || key === "__proto__") {
        unsupported(n);
      }
      const rest = t.slice(k + 1).trim();
      out[key] = rest
        ? scalar(rest, n)
        : at < lines.length && lines[at].indent > own
          ? node(lines[at].indent)
          : null;
    }
    if (at < lines.length && lines[at].indent > own) {
      unsupported(lines[at].n);
    }
    return out;
  }
  const doc = node(0);
  if (at < lines.length) {
    unsupported(lines[at].n);
  }
  return doc;
}
