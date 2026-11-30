import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * Where each kind of file Jarvis writes lives. Kinds and locations follow
 * kyle-park-io/skills docs/REPO-LIFECYCLE.md 1.3 (XDG Base Directory on
 * Linux/WSL, Go's os.UserConfigDir/UserCacheDir on macOS and Windows).
 *
 * - config: files you write (config.yaml, .env, streams/) and credentials (google-token.json)
 * - data:   what you lose if deleted (jarvis.db, plans/)
 * - state:  run history worth keeping but not moving between machines (audit.log)
 * - cache:  safe to delete anytime (work/ clones)
 */
export interface JarvisPaths {
  config: string;
  data: string;
  state: string;
  cache: string;
}

export interface ResolvePathsOptions {
  env?: Record<string, string | undefined>;
  platform?: NodeJS.Platform;
  home?: string;
  exists?: (p: string) => boolean;
}

export interface ResolvedPaths {
  paths: JarvisPaths;
  /** Set when Jarvis is still reading the 0.2-era ~/jarvis folder; tells the user how to move it. */
  notice?: string;
}

const APP = 'jarvis';

/** Every kind in one folder: what JARVIS_HOME and the 0.2-era ~/jarvis layout mean. */
export function pathsUnder(root: string): JarvisPaths {
  return { config: root, data: root, state: root, cache: root };
}

/** XDG_*_HOME is used only when absolute; the spec says to ignore relative values. */
function xdg(env: Record<string, string | undefined>, name: string, fallback: string): string {
  const value = env[name];
  return value !== undefined && value !== '' && path.posix.isAbsolute(value) ? value : fallback;
}

/** The per-OS default locations, with no JARVIS_HOME and no legacy folder. */
export function platformPaths(
  env: Record<string, string | undefined>,
  platform: NodeJS.Platform,
  home: string,
): JarvisPaths {
  if (platform === 'win32') {
    const p = path.win32;
    const roaming = env.APPDATA || p.join(home, 'AppData', 'Roaming');
    const local = env.LOCALAPPDATA || p.join(home, 'AppData', 'Local');
    return {
      config: p.join(roaming, APP, 'config'),
      data: p.join(local, APP, 'data'),
      state: p.join(local, APP, 'state'),
      cache: p.join(local, APP, 'cache'),
    };
  }
  const p = path.posix;
  if (platform === 'darwin') {
    const support = p.join(home, 'Library', 'Application Support', APP);
    return {
      config: p.join(support, 'config'),
      data: p.join(support, 'data'),
      state: p.join(support, 'state'),
      cache: p.join(home, 'Library', 'Caches', APP),
    };
  }
  return {
    config: p.join(xdg(env, 'XDG_CONFIG_HOME', p.join(home, '.config')), APP),
    data: p.join(xdg(env, 'XDG_DATA_HOME', p.join(home, '.local', 'share')), APP),
    state: p.join(xdg(env, 'XDG_STATE_HOME', p.join(home, '.local', 'state')), APP),
    cache: p.join(xdg(env, 'XDG_CACHE_HOME', p.join(home, '.cache')), APP),
  };
}

function moveNotice(legacy: string, target: JarvisPaths, platform: NodeJS.Platform): string {
  const head =
    `Jarvis is reading ${legacy}, the folder Jarvis 0.2 and earlier used. ` +
    'It keeps working from there. To move to the standard locations:\n';
  if (platform === 'win32') {
    return (
      head +
      `  config.yaml, .env, streams\\, google-token.json  ->  ${target.config}\n` +
      `  jarvis.db, plans\\                                 ->  ${target.data}\n` +
      `  audit.log                                        ->  ${target.state}\n` +
      `  work\\ (or delete it)                             ->  ${target.cache}\n`
    );
  }
  const q = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;
  const mv = (names: string[], to: string) =>
    `  (cd ${q(legacy)} && for f in ${names.join(' ')}; do if [ -e "$f" ]; then mv "$f" ${q(to)}/; fi; done)\n`;
  return (
    head +
    `  mkdir -p ${[target.config, target.data, target.state, target.cache].map(q).join(' ')}\n` +
    mv(['config.yaml', '.env', 'streams', 'google-token.json'], target.config) +
    mv(['jarvis.db', 'jarvis.db-wal', 'jarvis.db-shm', 'plans'], target.data) +
    mv(['audit.log'], target.state) +
    mv(['work'], target.cache) +
    `  rmdir ${q(legacy)}\n`
  );
}

/**
 * Resolution order:
 * 1. JARVIS_HOME set: every kind in that one folder (tests, demos, a second profile).
 * 2. The 0.2-era ~/jarvis folder exists and the new config folder does not:
 *    keep using ~/jarvis and return a notice with the move commands. Never moved
 *    automatically, because a move cut short would leave half the files in each place.
 * 3. Otherwise the per-OS defaults from platformPaths(). If ~/jarvis is still
 *    there next to them, the notice says it is no longer read.
 */
export function resolvePaths(options: ResolvePathsOptions = {}): ResolvedPaths {
  const env = options.env ?? process.env;
  const platform = options.platform ?? process.platform;
  const home = options.home ?? os.homedir();
  const exists = options.exists ?? fs.existsSync;

  const override = env.JARVIS_HOME;
  if (override !== undefined && override !== '') return { paths: pathsUnder(override) };

  const target = platformPaths(env, platform, home);
  const legacy = (platform === 'win32' ? path.win32 : path.posix).join(home, APP); // data-paths: ok 0.2-era folder, read only to tell the user how to move it
  if (exists(legacy) && !exists(target.config)) {
    return { paths: pathsUnder(legacy), notice: moveNotice(legacy, target, platform) };
  }
  if (exists(legacy)) {
    // Both exist: the new folders win, so anything left in ~/jarvis is no longer read.
    return {
      paths: target,
      notice:
        `Jarvis reads ${target.config} and no longer reads ${legacy}. ` +
        `Move anything you still need out of ${legacy}, then delete it.\n`,
    };
  }
  return { paths: target };
}

/** Create the folders Jarvis writes into. config/ is left to the user, who writes its files. */
export function ensureDirs(paths: JarvisPaths): void {
  for (const dir of [paths.data, path.join(paths.data, 'plans'), paths.state, paths.cache]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}
