// L1 PTY availability probe.
// Usage: <runtime> pty-probe.mjs --method node-pty|bun-terminal|script
// Runs a shell command that reports whether stdin/stdout are TTYs and the terminal size, and prints
// one JSON line: { method, ok, tty, size, ms, error? }.
import { createRequire } from "node:module";
import { spawn } from "node:child_process";

const argv = process.argv.slice(2);
const method = argv[argv.indexOf("--method") + 1];
const SH = "if [ -t 0 ] && [ -t 1 ]; then echo TTY-YES; else echo TTY-NO; fi; stty size";
const env = { PATH: "/usr/bin:/bin", TERM: "xterm-256color" };
const parse = (out) => ({
  tty: /TTY-YES/.test(out) ? "yes" : /TTY-NO/.test(out) ? "no" : "unknown",
  size: (out.match(/(\d+) (\d+)/) ?? [null])[0],
});

const t0 = performance.now();
const done = (out, extra = {}) => {
  const p = parse(out);
  console.log(JSON.stringify({ method, ok: p.tty === "yes", ...p, ms: +(performance.now() - t0).toFixed(3), ...extra }));
};

try {
  if (method === "node-pty") {
    const require = createRequire(import.meta.url);
    const pty = require("node-pty");
    let out = "";
    const p = pty.spawn("/bin/sh", ["-c", SH], { name: "xterm-256color", cols: 100, rows: 30, cwd: "/", env });
    p.onData((d) => (out += d));
    await new Promise((resolve) => p.onExit(resolve));
    await new Promise((r) => setTimeout(r, 20));
    done(out);
  } else if (method === "bun-terminal") {
    let out = "";
    const proc = globalThis.Bun.spawn(["/bin/sh", "-c", SH], {
      env,
      terminal: { cols: 100, rows: 30, data: (_t, d) => (out += new TextDecoder().decode(d)) },
    });
    await proc.exited;
    await new Promise((r) => setTimeout(r, 20));
    proc.terminal.close();
    done(out);
  } else if (method === "script") {
    // macOS script(1): allocates a PTY for the command without any native addon.
    let out = "";
    const c = spawn("/usr/bin/script", ["-q", "/dev/null", "/bin/sh", "-c", SH], { env, stdio: ["ignore", "pipe", "pipe"] });
    c.stdout.on("data", (d) => (out += d));
    c.stderr.on("data", (d) => (out += d));
    await new Promise((resolve) => c.on("close", resolve));
    done(out);
  } else {
    throw new Error(`unknown method ${method}`);
  }
} catch (e) {
  console.log(JSON.stringify({ method, ok: false, error: String(e && e.message ? e.message : e).slice(0, 300), ms: +(performance.now() - t0).toFixed(3) }));
}
