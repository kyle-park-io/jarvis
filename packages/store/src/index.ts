export const VERSION = '0.1.0';

export { resolvePaths, platformPaths, pathsUnder, ensureDirs, type JarvisPaths, type ResolvedPaths } from './paths';
export { loadConfig, ConfigSchema, type JarvisConfig, type GithubRepoConfig } from './config';
export { openDb, openDatabase, type DB } from './db';
export { upsertTask, getTasks, addTimeLog, getWeekLogs, syncSourceTasks } from './repository';
export { renderPlan, writePlan } from './plan-writer';
