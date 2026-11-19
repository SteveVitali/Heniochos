// The language and native-code admission check (REQ-ARCH-913, Q22-1 A; spec §2.4 invariant 6;
// ADR-046), over every workspace member (each part, and the template it is copied from):
// - TypeScript: `src/` holds TypeScript (`.ts`, `.mts`, `.cts`, `.tsx`) and JSON data only, the
//   build is `tsc`, and `engines.node` admits the reference Node LTS line of T1's policy;
// - native code: a `.node` addon loads in process, so it is never admissible. Any other native
//   artifact (a native build file, a native source, an executable found by its magic bytes, a
//   native-build dependency or script) fails unless an admission covers its path: an exec-boundary
//   helper in a satellite row, admitted by an Accepted ADR that names the package;
// - Python: a Python file, or Python run from a script, fails outside a declared interop edge, which
//   an Accepted ADR names and which is never a C0 row (round 1 declares none).
// The admissions are tooling/language/admissions.json; both of its lists are empty at C0. Tooling
// is JavaScript by ADR-002, and spikes/ and docs/ are not parts, so none of them is scanned here.
import { closeSync, existsSync, openSync, readSync, readdirSync, readFileSync } from "node:fs";
import { basename, join, relative, sep } from "node:path";
import { nodeLines } from "../api/semver.mjs";
import { SCOPE, finding, lineOf, readJson, walk } from "../lib/common.mjs";
import { globToRegExp, listMembers } from "../lib/workspace.mjs";
import { POLICY } from "../matrix/node-lines.mjs";
import { readGraph } from "../scan/rules.mjs";

const R = "REQ-ARCH-913";
export const ADMISSIONS = "tooling/language/admissions.json";
const SKIP = new Set(["node_modules", ".turbo", ".git"]);
const DEP_FIELDS = ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"];
const TS_SOURCE = /\.(ts|mts|cts|tsx|json)$/;
const NATIVE_BUILD_FILE = /^(binding\.gyp|.+\.gypi?|Cargo\.(toml|lock)|CMakeLists\.txt)$/;
const NATIVE_SOURCE = /\.(c|cc|cpp|cxx|h|hh|hpp|hxx|rs|zig|go|m|mm|swift|s|asm)$/i;
const PYTHON_FILE =
  /\.(py|pyi|pyw|pyx|pxd|ipynb)$|^(pyproject\.toml|setup\.cfg|Pipfile(\.lock)?|poetry\.lock|requirements[\w.-]*\.txt)$/;
const NATIVE_DEPS = new Set([
  "node-gyp",
  "node-gyp-build",
  "node-pre-gyp",
  "@mapbox/node-pre-gyp",
  "prebuild",
  "prebuild-install",
  "prebuildify",
  "node-addon-api",
  "nan",
  "bindings",
  "cmake-js",
  "@napi-rs/cli",
  "neon-cli",
  "@neon-rs/cli",
  "cargo-cp-artifact",
]);
const word = (alternatives) => new RegExp(`(^|[\\s;&|(])(${alternatives})(?=$|[\\s;&|)])`);
const NATIVE_SCRIPT = word(
  "node-gyp|node-pre-gyp|prebuild|prebuild-install|prebuildify|cmake-js|napi|neon|cargo|rustc|gcc|g\\+\\+|clang|clang\\+\\+",
);
const PYTHON_SCRIPT = word("python|python[23](\\.\\d+)?|pip|pip[23]");
/** ELF, Mach-O (both byte orders, 32 and 64 bit, and universal) magic numbers. */
const MAGIC = ["7f454c46", "feedface", "feedfacf", "cefaedfe", "cffaedfe", "cafebabe"];
const ADR_ID = /^ADR-\d{3}$/;

/** True when the file starts like an executable: ELF, Mach-O, or a PE image (`MZ` with a `PE\0\0` header). */
export function isExecutable(file) {
  const buf = Buffer.alloc(4096);
  const fd = openSync(file, "r");
  const n = readSync(fd, buf, 0, buf.length, 0);
  closeSync(fd);
  if (n >= 4 && MAGIC.includes(buf.subarray(0, 4).toString("hex"))) {
    return true;
  }
  if (n < 64 || buf[0] !== 0x4d || buf[1] !== 0x5a) {
    return false;
  }
  const pe = buf.readUInt32LE(0x3c);
  return pe + 4 <= n && buf.subarray(pe, pe + 4).toString("hex") === "50450000";
}

export const readAdmissions = (root) => readJson(join(root, ADMISSIONS));

/** The file of an ADR id under docs/adr, or null. */
function adrFile(root, id) {
  const dir = join(root, "docs", "adr");
  const name = existsSync(dir)
    ? readdirSync(dir).find((f) => f.startsWith(`${id}-`) && f.endsWith(".md"))
    : undefined;
  return name ? join(dir, name) : null;
}

/** Each admission entry's validity: an Accepted ADR naming the package; a helper in a satellite row; an interop edge never at C0. */
export function checkAdmissions(root, admissions, rows) {
  const text = existsSync(join(root, ADMISSIONS))
    ? readFileSync(join(root, ADMISSIONS), "utf8")
    : "";
  const findings = [];
  const valid = { nativeHelpers: [], interopEdges: [] };
  for (const kind of ["nativeHelpers", "interopEdges"]) {
    for (const e of Array.isArray(admissions?.[kind]) ? admissions[kind] : []) {
      const F = (code) =>
        findings.push(
          finding(
            R,
            code,
            ADMISSIONS,
            typeof e?.package === "string" ? lineOf(text, `"${e.package}"`) : null,
          ),
        );
      const shaped =
        typeof e?.package === "string" &&
        ADR_ID.test(e?.adr ?? "") &&
        (kind === "interopEdges" ||
          (Array.isArray(e.paths) &&
            e.paths.length > 0 &&
            e.paths.every((p) => typeof p === "string")));
      if (!shaped) {
        F("admission-malformed");
        continue;
      }
      const adr = adrFile(root, e.adr);
      const body = adr ? readFileSync(adr, "utf8") : "";
      const row = rows.get(e.package);
      const placement =
        kind === "nativeHelpers" && row?.kind !== "satellite"
          ? "admission-not-satellite"
          : kind === "interopEdges" && row?.tier === "C0"
            ? "interop-edge-at-c0"
            : null;
      const code = !/^- \*\*Status:\*\* Accepted\b/m.test(body)
        ? "admission-adr-missing"
        : !body.includes(e.package)
          ? "admission-adr-unbound"
          : placement;
      if (code) {
        F(code);
      } else {
        valid[kind].push(e);
      }
    }
  }
  if (!Array.isArray(admissions?.nativeHelpers) || !Array.isArray(admissions?.interopEdges)) {
    findings.push(finding(R, "admission-malformed", ADMISSIONS));
  }
  return { findings, valid };
}

/** The finding code for one file of a package (path relative to the package), or null. */
function fileCode(path, file) {
  const name = basename(path);
  if (name.endsWith(".node")) {
    return "native-addon";
  }
  if (NATIVE_BUILD_FILE.test(name)) {
    return "native-build-config";
  }
  if (NATIVE_SOURCE.test(name)) {
    return "native-source";
  }
  if (isExecutable(file)) {
    return "native-binary";
  }
  if (PYTHON_FILE.test(name)) {
    return "python-outside-interop-edge";
  }
  if (path.startsWith("src/") && !TS_SOURCE.test(name)) {
    return "non-typescript-source";
  }
  return null;
}

export function checkLanguage(root, admissions = readAdmissions(root)) {
  const rows = new Map(readGraph(root).map((r) => [`${SCOPE}/${r.package}`, r]));
  const { findings, valid } = checkAdmissions(root, admissions, rows);
  const reference = POLICY.find((p) => p.role === "reference").major;
  for (const m of listMembers(root)) {
    const at = (p) => relative(root, join(m.dir, p)).split(sep).join("/");
    const manifestText = readFileSync(join(m.dir, "package.json"), "utf8");
    const F = (code, p, line = null) => findings.push(finding(R, code, at(p), line));
    const helpers = valid.nativeHelpers.filter((e) => e.package === m.name);
    const admitted = (p) => helpers.some((e) => e.paths.some((g) => globToRegExp(g).test(p)));
    const edge = valid.interopEdges.some((e) => e.package === m.name);
    const man = m.manifest;
    if (!/^tsc(\s|$)/.test(man.scripts?.build ?? "")) {
      F("build-not-typescript", "package.json", lineOf(manifestText, '"scripts"'));
    }
    if (!nodeLines(man.engines?.node).has(reference)) {
      F("reference-runtime-not-admitted", "package.json", lineOf(manifestText, '"engines"'));
    }
    if (man.gypfile === true && !admitted("package.json")) {
      F("native-build-config", "package.json", lineOf(manifestText, '"gypfile"'));
    }
    for (const field of DEP_FIELDS) {
      for (const name of Object.keys(man[field] ?? {})) {
        if (NATIVE_DEPS.has(name) && !admitted("package.json")) {
          F("native-build-dependency", "package.json", lineOf(manifestText, `"${name}"`));
        }
      }
    }
    for (const [name, script] of Object.entries(man.scripts ?? {})) {
      if (typeof script !== "string") {
        continue;
      }
      if (NATIVE_SCRIPT.test(script) && !admitted("package.json")) {
        F("native-build-script", "package.json", lineOf(manifestText, `"${name}"`));
      }
      if (PYTHON_SCRIPT.test(script) && !edge) {
        F("python-outside-interop-edge", "package.json", lineOf(manifestText, `"${name}"`));
      }
    }
    for (const file of walk(m.dir, SKIP)) {
      const p = relative(m.dir, file).split(sep).join("/");
      const code = fileCode(p, file);
      const allowed =
        code === "python-outside-interop-edge"
          ? edge
          : code?.startsWith("native-") && code !== "native-addon"
            ? admitted(p)
            : false;
      if (code && !allowed) {
        F(code, p);
      }
    }
  }
  return findings;
}

export const languageAdmissionCheck = {
  run({ root }) {
    const admissions = readAdmissions(root);
    return {
      findings: checkLanguage(root, admissions),
      details: {
        nativeHelpers: admissions.nativeHelpers?.length ?? 0,
        interopEdges: admissions.interopEdges?.length ?? 0,
      },
    };
  },
};
