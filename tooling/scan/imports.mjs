// Static extraction of module references and runtime-specific API uses, with the TypeScript
// parser (no type checking, no evaluation). Positions are 1-based line and column.
import ts from "typescript";

export const CODE_FILE = /\.(c|m)?[jt]sx?$/;

export function scanSource(text, fileName) {
  const sf = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true);
  const imports = [];
  const runtimeApis = [];
  const at = (node) => {
    const { line, character } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
    return { line: line + 1, column: character + 1 };
  };
  const ref = (literal, node = literal) =>
    imports.push({
      specifier: literal && ts.isStringLiteralLike(literal) ? literal.text : null,
      ...at(node),
    });
  const isRuntimeName = (n) => n === "Bun" || n === "Deno";
  const visit = (node) => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
      ref(node.moduleSpecifier);
    } else if (
      ts.isImportEqualsDeclaration(node) &&
      ts.isExternalModuleReference(node.moduleReference)
    ) {
      ref(node.moduleReference.expression);
    } else if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === "require"))
    ) {
      ref(node.arguments[0], node);
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
      ref(node.argument.literal);
    } else if (ts.isIdentifier(node) && isRuntimeName(node.text)) {
      const p = node.parent;
      const isMemberName =
        (ts.isPropertyAccessExpression(p) ||
          ts.isPropertyAssignment(p) ||
          ts.isPropertySignature(p) ||
          ts.isMethodDeclaration(p)) &&
        p.name === node;
      const viaGlobal =
        ts.isPropertyAccessExpression(p) &&
        ts.isIdentifier(p.expression) &&
        /^(globalThis|global|self|window)$/.test(p.expression.text);
      if (!isMemberName || viaGlobal) {
        runtimeApis.push(at(node));
      }
    } else if (
      ts.isElementAccessExpression(node) &&
      ts.isStringLiteralLike(node.argumentExpression) &&
      isRuntimeName(node.argumentExpression.text)
    ) {
      runtimeApis.push(at(node));
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return { imports, runtimeApis };
}

/** The package an import specifier names (`@scope/name` or `name`), or null for paths and URLs. */
export function packageOf(specifier) {
  if (/^(\.|\/|[a-z][a-z0-9+.-]*:)/i.test(specifier)) {
    return null;
  }
  const parts = specifier.split("/");
  return specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
}
