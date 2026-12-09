// REQ-ARCH-101's static part (T78a; ADR-261): a Harness-plane package keeps no durable store, so
// its state is rebuilt from Run-plane facts. The AdoptionGraph gate holds three findings, each
// `harness-store.*`:
// - `edge`: a Harness row, or a Harness package's runtime manifest field or import, on a ledger
//   store package (graph.mjs and isolation.mjs);
// - `sqlite`: a runtime import of `node:sqlite` (isolation.mjs);
// - `write`: a file-system write in runtime source, this module's syntax walk (gate.mjs).
// A write is a write-capable binding of `node:fs` or `node:fs/promises`, or a call through one. A
// method name alone is never one, so `ExecHandle.writeFile` passes; an `open` passes when its flags
// are read-only.
import ts from "typescript";

const FS_MODULES = new Set(["fs", "node:fs", "fs/promises", "node:fs/promises"]);
/**
 * The write-capable functions of both modules, by name, each with its `Sync` and callback forms.
 */
const WRITES =
  /^(append|write|mkd|rm|unlink|rename|copy|cp|truncate|ftruncate|symlink|link|[fl]?ch(mod|own)|[fl]?utimes|createWriteStream)/u;
const OPENS = new Set(["open", "openSync"]);
/** The open flags that can create, change or remove a file. */
const WRITE_FLAGS = new Set(["O_WRONLY", "O_RDWR", "O_CREAT", "O_TRUNC", "O_APPEND"]);

/**
 * Whether an open's flags are read-only: absent, `r`, `rs` or `sr`, or `|`-joined `O_` constants
 * with no write flag.
 */
function isReadOnly(flags) {
  if (flags === undefined) {
    return true;
  }
  if (ts.isStringLiteralLike(flags)) {
    return /^(r|rs|sr)$/u.test(flags.text);
  }
  if (ts.isBinaryExpression(flags) && flags.operatorToken.kind === ts.SyntaxKind.BarToken) {
    return isReadOnly(flags.left) && isReadOnly(flags.right);
  }
  const name = ts.isPropertyAccessExpression(flags) ? flags.name.text : flags.getText();
  return /^O_[A-Z]+(?:_[A-Z]+)*$/u.test(name) && !WRITE_FLAGS.has(name);
}

const isFsSpecifier = (node) =>
  node !== undefined && ts.isStringLiteralLike(node) && FS_MODULES.has(node.text);

/**
 * The names one file binds from the two modules: namespaces (default, `* as` or `promises`) and
 * opens.
 */
function fsBindings(sf, out) {
  const namespaces = new Set();
  const opens = new Set();
  for (const st of sf.statements) {
    const clause = ts.isImportDeclaration(st) ? st.importClause : undefined;
    if (!clause || clause.isTypeOnly || !isFsSpecifier(st.moduleSpecifier)) {
      continue;
    }
    if (clause.name) {
      namespaces.add(clause.name.text);
    }
    const bindings = clause.namedBindings;
    if (bindings && ts.isNamespaceImport(bindings)) {
      namespaces.add(bindings.name.text);
    }
    for (const element of bindings && ts.isNamedImports(bindings) ? bindings.elements : []) {
      const imported = (element.propertyName ?? element.name).text;
      if (element.isTypeOnly) {
        continue;
      } else if (WRITES.test(imported)) {
        out.push(element);
      } else if (OPENS.has(imported)) {
        opens.add(element.name.text);
      } else if (imported === "promises") {
        namespaces.add(element.name.text);
      }
    }
  }
  return { namespaces, opens };
}

/**
 * The nodes of `sf` that write a file through `node:fs`: a named import of a write function, a
 * write member of a namespace binding, and an open called with flags that may write. A dynamic
 * import or `require` of either module cannot be read statically, so it is one too.
 */
export function fsWrites(sf) {
  const out = [];
  const { namespaces, opens } = fsBindings(sf, out);
  const isNamespace = (e) => ts.isIdentifier(e) && namespaces.has(e.text);
  // `fs.name`, or `fs.promises.name`, through a namespace binding.
  const isMember = (e) =>
    ts.isPropertyAccessExpression(e) &&
    (isNamespace(e.expression) ||
      (ts.isPropertyAccessExpression(e.expression) &&
        e.expression.name.text === "promises" &&
        isNamespace(e.expression.expression)));
  const visit = (node) => {
    if (ts.isCallExpression(node)) {
      const callee = node.expression;
      const isLoad =
        callee.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(callee) && callee.text === "require");
      const isOpen =
        (ts.isIdentifier(callee) && opens.has(callee.text)) ||
        (isMember(callee) && OPENS.has(callee.name.text));
      if (
        (isLoad && isFsSpecifier(node.arguments[0])) ||
        (isOpen && !isReadOnly(node.arguments[1]))
      ) {
        out.push(node);
      }
    } else if (isMember(node) && WRITES.test(node.name.text)) {
      out.push(node);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}
