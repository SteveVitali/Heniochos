// A fixture-layer API report over a package's public declarations (AC7; T6 builds the real API
// reports). From the entry declaration file it walks every exported symbol and, transitively, the
// package's own declarations those reach, and lists:
// - leaks: a reference into a forbidden module (TypeBox, zod, Effect and other effect systems,
//   observables, Node streams and event emitters); web streams are allowed;
// - asyncs: exported functions (or callable exports) whose return type is a promise.
import { dirname } from "node:path";
import ts from "typescript";

const FORBIDDEN_MODULE =
  /^(typebox|@sinclair\/typebox|zod|effect|@effect\/.*|fp-ts|rxjs|node:stream|stream|node:stream\/promises|stream\/promises|node:events|events)(\/.*)?$/;
const FORBIDDEN_FILE =
  /\/node_modules\/(typebox|@sinclair\/typebox|zod|effect|@effect\/[^/]+|fp-ts|rxjs)\/|\/@types\/node\/(stream|stream\/promises|events)\.d\.ts$/;

export interface ApiReport {
  readonly exports: string[];
  readonly leaks: { readonly export: string; readonly via: string }[];
  readonly asyncs: string[];
}

const thenable = (t: ts.Type): boolean =>
  t.isUnion() ? t.types.some(thenable) : t.getProperty("then") !== undefined;

/** The name a type reference, a heritage expression, a type query or an import type refers through. */
function referenceName(node: ts.Node): ts.Node | undefined {
  if (ts.isTypeReferenceNode(node)) {
    return node.typeName;
  }
  if (ts.isExpressionWithTypeArguments(node)) {
    return node.expression;
  }
  if (ts.isTypeQueryNode(node)) {
    return node.exprName;
  }
  return ts.isImportTypeNode(node) ? node : undefined;
}

export function apiReport(entry: string): ApiReport {
  const program = ts.createProgram([entry], {
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    target: ts.ScriptTarget.ES2024,
    types: ["node"],
    strict: true,
    noEmit: true,
    skipLibCheck: true,
  });
  const checker = program.getTypeChecker();
  const root = dirname(entry);
  const own = (file: string) => file.startsWith(root) && !file.includes("/node_modules/");
  const moduleSymbol = checker.getSymbolAtLocation(program.getSourceFile(entry) as ts.SourceFile);
  const exported = moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : [];
  const resolve = (s: ts.Symbol) =>
    s.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(s) : s;
  const leaks: { export: string; via: string }[] = [];
  const asyncs: string[] = [];
  for (const sym of exported) {
    const name = sym.getName();
    const seen = new Set<ts.Node>();
    const queue: ts.Node[] = [...(resolve(sym).declarations ?? [])];
    while (queue.length > 0) {
      const node = queue.pop() as ts.Node;
      if (seen.has(node)) {
        continue;
      }
      seen.add(node);
      if (
        (ts.isImportTypeNode(node) &&
          ts.isLiteralTypeNode(node.argument) &&
          ts.isStringLiteral(node.argument.literal) &&
          FORBIDDEN_MODULE.test(node.argument.literal.text)) ||
        ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
          node.moduleSpecifier &&
          ts.isStringLiteral(node.moduleSpecifier) &&
          FORBIDDEN_MODULE.test(node.moduleSpecifier.text))
      ) {
        leaks.push({ export: name, via: node.getText() });
      }
      const at = referenceName(node);
      const target = at === undefined ? undefined : checker.getSymbolAtLocation(at);
      for (const d of target ? (resolve(target).declarations ?? []) : []) {
        const file = d.getSourceFile().fileName;
        if (FORBIDDEN_FILE.test(file)) {
          leaks.push({
            export: name,
            via: `${at?.getText()} (${file.slice(file.lastIndexOf("node_modules/") + 13)})`,
          });
        } else if (own(file)) {
          queue.push(d);
        }
      }
      ts.forEachChild(node, (child) => void queue.push(child));
    }
    const target = resolve(sym);
    const type =
      target.flags & ts.SymbolFlags.TypeAlias
        ? checker.getDeclaredTypeOfSymbol(target)
        : checker.getTypeOfSymbol(target);
    for (const sig of type.getCallSignatures()) {
      if (thenable(sig.getReturnType())) {
        asyncs.push(name);
      }
    }
  }
  return {
    exports: exported.map((s) => s.getName()).sort(),
    leaks,
    asyncs: [...new Set(asyncs)].sort(),
  };
}
