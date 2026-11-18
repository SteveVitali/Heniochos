// L1 process-boundary probe (Go): same shape as helper-rs. Parses `-- cmd args...` and execs.
// Standard library only.
package main

import (
	"fmt"
	"os"
	"os/exec"
	"syscall"
)

func main() {
	sep := -1
	for i, a := range os.Args {
		if a == "--" {
			sep = i
			break
		}
	}
	if sep < 0 || sep+1 >= len(os.Args) {
		fmt.Fprintln(os.Stderr, "usage: helper -- cmd [args...]")
		os.Exit(64)
	}
	path, err := exec.LookPath(os.Args[sep+1])
	if err != nil {
		fmt.Fprintln(os.Stderr, "lookup failed:", err)
		os.Exit(127)
	}
	err = syscall.Exec(path, os.Args[sep+1:], os.Environ())
	fmt.Fprintln(os.Stderr, "exec failed:", err)
	os.Exit(127)
}
