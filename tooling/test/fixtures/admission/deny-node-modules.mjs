// Preload (fixture): any module resolved from a node_modules directory throws, so a script run under
// it is shown to execute no installed dependency (REQ-PLAT-208: the gate runs before any does).
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    const r = next(specifier, context);
    if (r.url.includes("/node_modules/")) {
      throw new Error("a dependency was loaded before admission");
    }
    return r;
  },
});
