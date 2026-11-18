// Run with: node test.js   (prints OK when math.js is correct)
import { writeFileSync } from "node:fs";
import { add, double } from "./math.js";
writeFileSync(new URL("./.test-ran", import.meta.url), String(Date.now()));
const ok = add(2, 3) === 5 && double(4) === 8;
console.log(ok ? "OK" : "FAIL");
process.exit(ok ? 0 : 1);
