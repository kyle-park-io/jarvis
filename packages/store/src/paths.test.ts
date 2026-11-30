import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { resolvePaths, platformPaths, pathsUnder, ensureDirs } from './paths';

const none = () => false;

describe('platformPaths', () => {
  it('uses the XDG defaults on Linux', () => {
    expect(platformPaths({}, 'linux', '/home/u')).toEqual({
      config: '/home/u/.config/jarvis',
      data: '/home/u/.local/share/jarvis',
      state: '/home/u/.local/state/jarvis',
      cache: '/home/u/.cache/jarvis',
    });
  });

  it('honours absolute XDG_*_HOME and ignores relative ones', () => {
    const env = { XDG_CONFIG_HOME: '/cfg', XDG_DATA_HOME: 'relative/data', XDG_STATE_HOME: '', XDG_CACHE_HOME: '/c' };
    expect(platformPaths(env, 'linux', '/home/u')).toEqual({
      config: '/cfg/jarvis',
      data: '/home/u/.local/share/jarvis',
      state: '/home/u/.local/state/jarvis',
      cache: '/c/jarvis',
    });
  });

  it('uses Application Support and Caches on macOS, never Preferences', () => {
    const p = platformPaths({ XDG_CONFIG_HOME: '/ignored' }, 'darwin', '/Users/u');
    expect(p).toEqual({
      config: '/Users/u/Library/Application Support/jarvis/config',
      data: '/Users/u/Library/Application Support/jarvis/data',
      state: '/Users/u/Library/Application Support/jarvis/state',
      cache: '/Users/u/Library/Caches/jarvis',
    });
  });

  it('uses %APPDATA% for config and %LOCALAPPDATA% for the rest on Windows', () => {
    const env = { APPDATA: 'C:\\Users\\u\\AppData\\Roaming', LOCALAPPDATA: 'C:\\Users\\u\\AppData\\Local' };
    expect(platformPaths(env, 'win32', 'C:\\Users\\u')).toEqual({
      config: 'C:\\Users\\u\\AppData\\Roaming\\jarvis\\config',
      data: 'C:\\Users\\u\\AppData\\Local\\jarvis\\data',
      state: 'C:\\Users\\u\\AppData\\Local\\jarvis\\state',
      cache: 'C:\\Users\\u\\AppData\\Local\\jarvis\\cache',
    });
  });

  it('falls back to the profile folders when %APPDATA% is unset on Windows', () => {
    expect(platformPaths({}, 'win32', 'C:\\Users\\u').config).toBe('C:\\Users\\u\\AppData\\Roaming\\jarvis\\config');
  });
});

describe('resolvePaths', () => {
  it('puts every kind under JARVIS_HOME when set', () => {
    const r = resolvePaths({ env: { JARVIS_HOME: '/demo' }, platform: 'linux', home: '/home/u', exists: () => true });
    expect(r).toEqual({ paths: pathsUnder('/demo') });
  });

  it('uses the platform paths when there is no legacy folder', () => {
    const r = resolvePaths({ env: {}, platform: 'linux', home: '/home/u', exists: none });
    expect(r.paths.config).toBe('/home/u/.config/jarvis');
    expect(r.notice).toBeUndefined();
  });

  it('keeps reading ~/jarvis and prints move commands when only the legacy folder exists', () => {
    const r = resolvePaths({ env: {}, platform: 'linux', home: '/home/u', exists: (p) => p === '/home/u/jarvis' });
    expect(r.paths).toEqual(pathsUnder('/home/u/jarvis'));
    expect(r.notice).toContain("mv \"$f\" '/home/u/.config/jarvis'/");
    expect(r.notice).toContain("mv \"$f\" '/home/u/.local/share/jarvis'/");
    expect(r.notice).toContain("rmdir '/home/u/jarvis'");
  });

  it('prefers the new folders once the config folder exists and warns that ~/jarvis is no longer read', () => {
    const r = resolvePaths({ env: {}, platform: 'linux', home: '/home/u', exists: () => true });
    expect(r.paths.config).toBe('/home/u/.config/jarvis');
    expect(r.notice).toContain('no longer reads /home/u/jarvis');
  });

  it('lists destinations instead of shell commands on Windows', () => {
    const r = resolvePaths({ env: {}, platform: 'win32', home: 'C:\\Users\\u', exists: (p) => p === 'C:\\Users\\u\\jarvis' });
    expect(r.notice).toContain('->  C:\\Users\\u\\AppData\\Roaming\\jarvis\\config');
    expect(r.notice).not.toContain('mkdir -p');
  });
});

describe('the move commands in the notice', () => {
  let home: string;
  beforeEach(() => {
    home = fs.mkdtempSync(path.join(os.tmpdir(), 'jarvis-move-'));
  });
  afterEach(() => {
    fs.rmSync(home, { recursive: true, force: true });
  });

  it('move every file to its kind folder and remove ~/jarvis when run in a shell', async () => {
    if (process.platform === 'win32') return;
    const legacy = path.join(home, 'jarvis');
    fs.mkdirSync(path.join(legacy, 'streams'), { recursive: true });
    fs.mkdirSync(path.join(legacy, 'plans'));
    fs.mkdirSync(path.join(legacy, 'work'));
    for (const f of ['config.yaml', '.env', 'jarvis.db', 'audit.log', 'streams/a.md', 'plans/2026-11-30.md']) {
      fs.writeFileSync(path.join(legacy, f), f);
    }
    const r = resolvePaths({ env: {}, platform: 'linux', home });
    const script = r.notice!.split('\n').filter((l) => l.startsWith('  ')).join('\n');
    const { execSync } = await import('node:child_process');
    execSync(script, { shell: '/bin/sh' });

    const after = resolvePaths({ env: {}, platform: 'linux', home });
    expect(after.notice).toBeUndefined();
    expect(fs.existsSync(legacy)).toBe(false);
    expect(fs.readFileSync(path.join(after.paths.config, '.env'), 'utf8')).toBe('.env');
    expect(fs.existsSync(path.join(after.paths.config, 'streams', 'a.md'))).toBe(true);
    expect(fs.existsSync(path.join(after.paths.data, 'jarvis.db'))).toBe(true);
    expect(fs.existsSync(path.join(after.paths.data, 'plans', '2026-11-30.md'))).toBe(true);
    expect(fs.existsSync(path.join(after.paths.state, 'audit.log'))).toBe(true);
    expect(fs.existsSync(path.join(after.paths.cache, 'work'))).toBe(true);
  });
});

describe('ensureDirs', () => {
  let dir: string;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jarvis-paths-'));
  });
  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('creates data/plans, state and cache idempotently and leaves config alone', () => {
    const paths = {
      config: path.join(dir, 'config'),
      data: path.join(dir, 'data'),
      state: path.join(dir, 'state'),
      cache: path.join(dir, 'cache'),
    };
    ensureDirs(paths);
    ensureDirs(paths);
    expect(fs.existsSync(path.join(paths.data, 'plans'))).toBe(true);
    expect(fs.existsSync(paths.state)).toBe(true);
    expect(fs.existsSync(paths.cache)).toBe(true);
    expect(fs.existsSync(paths.config)).toBe(false);
  });
});
