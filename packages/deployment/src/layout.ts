/**
 * The C0 home and data-root layout (SD-017; L5 §5.1's table). The layout is computed from host facts
 * the caller injects, never from the real home directory or the environment: the production port that
 * reads them is the composition's to bind. macOS and Linux share the home-relative layout; Windows has
 * no C0 layout, because its owner-only directory check needs a helper that arrives at C1.
 */
import { type Refusal, type Result, err, ok, refusal } from "@heniochos/contracts";

/** The host facts a layout is computed from. */
export interface HostFacts {
  /** The platform, spelled as `process.platform` spells it. */
  readonly platform: string;
  /** The user's home directory: absolute, with no empty, `.` or `..` segment and no trailing slash. */
  readonly home: string;
}

/** The port that supplies the host facts. A composition binds the production one; tests pass a fake home. */
export interface HostPort {
  facts(): HostFacts;
}

/** The platforms with a C0 layout. */
export const LAYOUT_PLATFORMS = ["darwin", "linux"] as const;

/** The directory under the home that holds every installation path. */
export const INSTALLATION_DIRECTORY = ".heniochos";

/** The protection modes the custody root and its KEK file take (L5 §5.1). */
export const CUSTODY_MODES = Object.freeze({ custodyRoot: 0o700, kekFile: 0o600 } as const);

/** The default paths of one local installation. Custody and its keys sit apart from the data root. */
export interface DeploymentLayout {
  /** `<home>/.heniochos`. */
  readonly root: string;
  /** `<root>/data`, the data root. */
  readonly dataRoot: string;
  /** `<root>/data/ledger.db`, the SQLite events and blobs. */
  readonly ledger: string;
  /** `<root>/trust`, the C0 operator admission records. */
  readonly trust: string;
  /** `<root>/keys`, the keystore directory. */
  readonly keys: string;
  /** `<root>/keys/keys.db`. */
  readonly keysDb: string;
  /** `<root>/custody/root`, the custody root that holds the KEK file. */
  readonly custodyRoot: string;
}

const isPlainSegment = (segment: string): boolean =>
  segment !== "" && segment !== "." && segment !== ".." && !segment.includes("\0");

/** The layout for `host`, or a typed refusal for a platform with no C0 layout or a home that is not absolute and normal. */
export function defaultLayout(host: HostFacts): Result<DeploymentLayout, Refusal> {
  if (!(LAYOUT_PLATFORMS as readonly string[]).includes(host.platform)) {
    const why =
      host.platform === "win32"
        ? "the Windows layout needs a helper's owner-only directory check, which is C1"
        : "no C0 layout for this platform";
    return err(refusal("target_unsupported", why, ["host", "platform"]));
  }
  const segments = host.home.split("/").slice(1);
  const isNormal = host.home.startsWith("/") && segments.every(isPlainSegment);
  if (!isNormal) {
    return err(
      refusal("home_invalid", "the home is an absolute path with no empty, . or .. segment", [
        "host",
        "home",
      ]),
    );
  }

  const root = `${host.home}/${INSTALLATION_DIRECTORY}`;
  return ok(
    Object.freeze({
      root,
      dataRoot: `${root}/data`,
      ledger: `${root}/data/ledger.db`,
      trust: `${root}/trust`,
      keys: `${root}/keys`,
      keysDb: `${root}/keys/keys.db`,
      custodyRoot: `${root}/custody/root`,
    }),
  );
}
