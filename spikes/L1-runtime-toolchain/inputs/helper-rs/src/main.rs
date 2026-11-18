// L1 process-boundary probe: the smallest "helper" shape. A real Linux helper would restrict itself
// here (Landlock, seccomp) before exec; this one only parses `-- cmd args...` and execs, so the
// measurement isolates the cost of one extra exec through a native binary. Standard library only.
use std::os::unix::process::CommandExt;
use std::process::Command;

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let sep = args.iter().position(|a| a == "--").unwrap_or_else(|| {
        eprintln!("usage: helper -- cmd [args...]");
        std::process::exit(64);
    });
    if sep + 1 >= args.len() {
        eprintln!("usage: helper -- cmd [args...]");
        std::process::exit(64);
    }
    let err = Command::new(&args[sep + 1]).args(&args[sep + 2..]).exec();
    eprintln!("exec failed: {err}");
    std::process::exit(127);
}
