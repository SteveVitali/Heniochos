// Preload (fixture): records and refuses every route to code generation, so a validation run under
// it is shown never to reach one: the Function constructor (and the async and generator function
// constructors), eval, and node:vm. TypeBox's JIT compiler reaches the Function constructor.
import { syncBuiltinESMExports } from "node:module";
import vm from "node:vm";

const reached = [];
const trap = (label) => {
  const refuse = () => {
    reached.push(label);
    throw new EvalError(`code generation refused: ${label}`);
  };
  const target = function () {
    // Only callable: the traps refuse every call.
  };
  return new Proxy(target, { apply: refuse, construct: refuse });
};
globalThis.Function = trap("Function");
for (const [fn, label] of [
  [
    function () {
      // Read only for its constructor.
    },
    "Function",
  ],
  [
    async function () {
      // Read only for its constructor.
    },
    "AsyncFunction",
  ],
  [
    function* () {
      // Read only for its constructor.
    },
    "GeneratorFunction",
  ],
  [
    async function* () {
      // Read only for its constructor.
    },
    "AsyncGeneratorFunction",
  ],
]) {
  Object.defineProperty(Object.getPrototypeOf(fn), "constructor", { value: trap(label) });
}
globalThis.eval = trap("eval");
for (const key of [
  "runInThisContext",
  "runInNewContext",
  "runInContext",
  "compileFunction",
  "Script",
  "createContext",
]) {
  vm[key] = trap(`vm.${key}`);
}
syncBuiltinESMExports();
globalThis.__codegen = reached;
