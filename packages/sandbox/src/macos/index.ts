/**
 * `@heniochos/sandbox/macos`, the `sandbox` part's default-on local OS backend, its macOS slice (T61;
 * SD-095, SD-096, SD-097; ADR-215 to ADR-217; REQ-POS-613, REQ-SEC-100, -102, -104, -108, -110, -408,
 * -409, REQ-ARCH-1104, REQ-PLAT-314). `createMacosBackend` is the `SandboxProvider` that
 * `@heniochos/sandbox`'s `createSandbox` dispatches macOS to: every command a placement runs goes through
 * `/usr/bin/sandbox-exec` at its fixed path under a deny-default profile generated from the placement's
 * compiled profile (`renderProfile`), with an explicit spawn environment (`buildEnvironment`,
 * `spawnGuard`, `takeImportedSecrets`), a start-up probe and support entry, and the one local
 * process-group `ComputeFence` (`createProcessGroupFence`). It is a subpath of the core package, not a
 * satellite, because it needs only Node's built-ins and a system binary (REQ-DX-100; ADR-215). The Linux
 * helper's native binary is the `sandbox-linux` satellite's, behind `sandbox-local` (T108, T109); Windows is
 * refused by the core.
 */
export {
  MACOS_BACKEND_ID,
  MACOS_BACKEND_VERSION,
  MACOS_CAPABILITIES,
  type MacosBackend,
  type MacosBackendConfig,
  type MacosBackendDeps,
  canonical,
  createMacosBackend,
} from "./backend.js";
export {
  type BuiltEnvironment,
  type OrchestratorEnvironment,
  buildEnvironment,
  importedPresent,
  spawnGuard,
  takeImportedSecrets,
} from "./environment.js";
export {
  type Execution,
  FENCE_REASONS,
  FENCE_RESIDUALS,
  type FenceDeps,
  type FenceRecorder,
  FenceRegistry,
  type FenceResidual,
  createProcessGroupFence,
} from "./fence.js";
export {
  type HelperState,
  type MacosFacts,
  type MacosSupportEntry,
  type StartupWarning,
  checkHelper,
  macosFacts,
  startupWarnings,
  supportEntry,
} from "./host.js";
export {
  KEYCHAIN_SERVICES,
  type LocalRoots,
  PROFILE_VARIANTS,
  type ProfileVariant,
  type RenderOptions,
  SYSTEM_READ_PATHS,
  renderProfile,
} from "./profile.js";
export {
  OUTPUT_LIMIT,
  PROCESS_TABLE,
  type ProcessRow,
  SANDBOX_EXEC,
  INTERACTIVE_BUFFER,
} from "./spawn.js";
