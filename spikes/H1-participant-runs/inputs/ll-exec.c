// ll-exec.c -- THROWAWAY H1 spike helper (not product code).
// Apply a Landlock ruleset to the current process, set no_new_privs, then exec a command.
// Usage: ll-exec [--ro PATH]... [--rw PATH]... [--rox PATH]... [--connect PORT]... [--scope] -- CMD ARGS...
//   --ro    read-only access (files and dirs) under PATH
//   --rox   read + execute under PATH
//   --rw    read, write, create, remove, execute under PATH
//   --connect PORT  allow TCP connect to PORT (all other TCP connect/bind denied)
//   --scope deny abstract-unix-socket connects and signals to processes outside the domain (ABI >= 6)
// Everything not granted is denied for the handled access rights. Exits 97 if Landlock cannot be
// enforced (fail closed: the command is never run unconfined).
#define _GNU_SOURCE
#include <errno.h>
#include <fcntl.h>
#include <linux/landlock.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/prctl.h>
#include <sys/stat.h>
#include <sys/syscall.h>
#include <unistd.h>

#ifndef LANDLOCK_ACCESS_FS_REFER
#define LANDLOCK_ACCESS_FS_REFER (1ULL << 13)
#endif
#ifndef LANDLOCK_ACCESS_FS_TRUNCATE
#define LANDLOCK_ACCESS_FS_TRUNCATE (1ULL << 14)
#endif
#ifndef LANDLOCK_ACCESS_FS_IOCTL_DEV
#define LANDLOCK_ACCESS_FS_IOCTL_DEV (1ULL << 15)
#endif

// Local copy of the ABI-6 ruleset attribute (system headers here predate the `scoped` field).
struct ll_ruleset_attr { uint64_t handled_access_fs; uint64_t handled_access_net; uint64_t scoped; };
#define LL_SCOPE_ABSTRACT_UNIX_SOCKET (1ULL << 0)
#define LL_SCOPE_SIGNAL (1ULL << 1)
static int ll_create(const struct ll_ruleset_attr *a, size_t s, uint32_t f) { return syscall(SYS_landlock_create_ruleset, a, s, f); }
static int ll_add(int fd, enum landlock_rule_type t, const void *r, uint32_t f) { return syscall(SYS_landlock_add_rule, fd, t, r, f); }
static int ll_restrict(int fd, uint32_t f) { return syscall(SYS_landlock_restrict_self, fd, f); }

#define FS_READ (LANDLOCK_ACCESS_FS_READ_FILE | LANDLOCK_ACCESS_FS_READ_DIR)
#define FS_EXEC (LANDLOCK_ACCESS_FS_EXECUTE)
#define FS_WRITE (LANDLOCK_ACCESS_FS_WRITE_FILE | LANDLOCK_ACCESS_FS_REMOVE_DIR | LANDLOCK_ACCESS_FS_REMOVE_FILE | \
  LANDLOCK_ACCESS_FS_MAKE_CHAR | LANDLOCK_ACCESS_FS_MAKE_DIR | LANDLOCK_ACCESS_FS_MAKE_REG | LANDLOCK_ACCESS_FS_MAKE_SOCK | \
  LANDLOCK_ACCESS_FS_MAKE_FIFO | LANDLOCK_ACCESS_FS_MAKE_BLOCK | LANDLOCK_ACCESS_FS_MAKE_SYM | LANDLOCK_ACCESS_FS_REFER | \
  LANDLOCK_ACCESS_FS_TRUNCATE)

static void die(const char *m) { fprintf(stderr, "ll-exec: %s: %s\n", m, strerror(errno)); exit(97); }

static void add_path(int rfd, const char *p, uint64_t access, uint64_t handled) {
  struct landlock_path_beneath_attr pb = {0};
  pb.parent_fd = open(p, O_PATH | O_CLOEXEC);
  if (pb.parent_fd < 0) { fprintf(stderr, "ll-exec: skip missing path %s\n", p); return; }
  struct stat st; fstat(pb.parent_fd, &st);
  uint64_t a = access & handled;
  if (!S_ISDIR(st.st_mode)) a &= (LANDLOCK_ACCESS_FS_EXECUTE | LANDLOCK_ACCESS_FS_WRITE_FILE | LANDLOCK_ACCESS_FS_READ_FILE | LANDLOCK_ACCESS_FS_TRUNCATE | LANDLOCK_ACCESS_FS_IOCTL_DEV);
  pb.allowed_access = a;
  if (ll_add(rfd, LANDLOCK_RULE_PATH_BENEATH, &pb, 0)) die(p);
  close(pb.parent_fd);
}

int main(int argc, char **argv) {
  int abi = ll_create(NULL, 0, LANDLOCK_CREATE_RULESET_VERSION);
  if (abi < 1) die("landlock unavailable");
  uint64_t handled_fs = FS_READ | FS_EXEC | FS_WRITE;
  if (abi < 2) handled_fs &= ~LANDLOCK_ACCESS_FS_REFER;
  if (abi < 3) handled_fs &= ~LANDLOCK_ACCESS_FS_TRUNCATE;
  if (abi >= 5) handled_fs |= LANDLOCK_ACCESS_FS_IOCTL_DEV;
  struct ll_ruleset_attr ra = {0};
  ra.handled_access_fs = handled_fs;
  if (abi >= 4) ra.handled_access_net = LANDLOCK_ACCESS_NET_BIND_TCP | LANDLOCK_ACCESS_NET_CONNECT_TCP;
  int scope = 0, i;
  for (i = 1; i < argc && strcmp(argv[i], "--"); i++) if (!strcmp(argv[i], "--scope")) scope = 1;
  if (scope && abi >= 6) ra.scoped = LL_SCOPE_ABSTRACT_UNIX_SOCKET | LL_SCOPE_SIGNAL;
  size_t sz = abi >= 6 ? sizeof(ra) : (abi >= 4 ? 2 * sizeof(uint64_t) : sizeof(uint64_t));
  int rfd = ll_create(&ra, sz, 0);
  if (rfd < 0) die("create_ruleset");
  for (i = 1; i < argc && strcmp(argv[i], "--"); i++) {
    if (!strcmp(argv[i], "--scope")) continue;
    if (i + 1 >= argc) { fprintf(stderr, "ll-exec: missing value for %s\n", argv[i]); exit(97); }
    const char *v = argv[++i];
    if (!strcmp(argv[i - 1], "--ro")) add_path(rfd, v, FS_READ, handled_fs);
    else if (!strcmp(argv[i - 1], "--rox")) add_path(rfd, v, FS_READ | FS_EXEC, handled_fs);
    else if (!strcmp(argv[i - 1], "--rw")) add_path(rfd, v, FS_READ | FS_EXEC | FS_WRITE | LANDLOCK_ACCESS_FS_IOCTL_DEV, handled_fs);
    else if (!strcmp(argv[i - 1], "--connect")) {
      if (abi < 4) continue;
      struct landlock_net_port_attr np = { .allowed_access = LANDLOCK_ACCESS_NET_CONNECT_TCP, .port = (uint64_t)atoi(v) };
      if (ll_add(rfd, LANDLOCK_RULE_NET_PORT, &np, 0)) die("add net rule");
    } else { fprintf(stderr, "ll-exec: unknown option %s\n", argv[i - 1]); exit(97); }
  }
  if (i >= argc - 1) { fprintf(stderr, "ll-exec: no command\n"); exit(97); }
  if (prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0)) die("no_new_privs");
  if (ll_restrict(rfd, 0)) die("restrict_self");
  close(rfd);
  if (getenv("LL_EXEC_REPORT")) fprintf(stderr, "ll-exec: enforced abi=%d net=%s scope=%s uid=%d\n", abi, abi >= 4 ? "on" : "off", (scope && abi >= 6) ? "on" : "off", (int)getuid());
  execvp(argv[i + 1], &argv[i + 1]);
  die("execvp");
}
