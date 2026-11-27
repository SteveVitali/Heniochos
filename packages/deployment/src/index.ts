/**
 * `@heniochos/deployment`, C0 (SD-017; REQ-PLAT-300, -310, -323, -325; L5 §3 and §5): the kernel-free
 * deployment-validation package, part label `platform`, outside the 40-part map (Amendment 1, OQ-05).
 * `createDeploymentSupervisor` validates a local `DeploymentProfile` over injected custody, store and
 * engine ports, starts the roles custody first, gates the engine's custody calls so that custody's loss
 * fails closed, exposes `degraded` through `status`, and drains. `defaultLayout` gives the home and
 * data-root layout from injected host facts. Importing the package has no side effect.
 */
export {
  CUSTODY_MODES,
  type DeploymentLayout,
  type HostFacts,
  type HostPort,
  INSTALLATION_DIRECTORY,
  LAYOUT_PLATFORMS,
  defaultLayout,
} from "./layout.js";
export {
  type AdmittedLimits,
  C0_PLATFORMS,
  DEPLOYMENT_LIMITS,
  DEPLOYMENT_ROLES,
  DEPLOYMENT_SCHEMA,
  type DeploymentLimitName,
  type DeploymentLimits,
  type DeploymentProfile,
  type DeploymentRefusal,
  type DeploymentRole,
  PROFILE_SCHEMA,
  type RoleBinding,
  TOPOLOGIES,
} from "./profile.js";
export {
  type CustodyConnection,
  type CustodyPort,
  type CustodyRoots,
  type CustodyToken,
  type DeploymentConfig,
  type DeploymentDeps,
  type DeploymentGate,
  type DeploymentHandle,
  type DeploymentHealth,
  type DeploymentReport,
  type DeploymentState,
  type DeploymentSupervisor,
  type DrainReport,
  type EngineConnection,
  type EngineDrain,
  type EnginePort,
  type EngineStart,
  type GateRefusal,
  type RoleCheck,
  type RoleConnection,
  type RoleState,
  type RoleUnavailable,
  type StoreConnection,
  type StorePort,
  type StoreRoots,
  createDeploymentSupervisor,
} from "./supervisor.js";
