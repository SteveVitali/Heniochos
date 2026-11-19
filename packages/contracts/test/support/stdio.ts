// Fails when the code under test writes to standard output or error, directly or through console.
const METHODS = ["log", "info", "warn", "error", "debug", "trace", "dir", "table"] as const;

export async function withoutStdio<T>(fn: () => T | Promise<T>): Promise<T> {
  const writes: string[] = [];
  const out = process.stdout.write.bind(process.stdout);
  const errw = process.stderr.write.bind(process.stderr);
  const saved = METHODS.map((m) => [m, console[m].bind(console)] as const);
  const deny = (channel: string) => (() => (writes.push(channel), true)) as never;
  process.stdout.write = deny("stdout");
  process.stderr.write = deny("stderr");
  for (const m of METHODS) {
    console[m] = deny(`console.${m}`);
  }
  try {
    const value = await fn();
    if (writes.length > 0) {
      throw new Error(`the part wrote to ${[...new Set(writes)].join(", ")}`);
    }
    return value;
  } finally {
    process.stdout.write = out;
    process.stderr.write = errw;
    for (const [m, f] of saved) {
      console[m] = f as never;
    }
  }
}
