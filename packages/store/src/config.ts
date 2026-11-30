import fs from 'node:fs';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import { z } from 'zod';
import type { WorkStream } from '@jarvis/core';

const StreamSchema = z.object({
  id: z.string(),
  name: z.string(),
  weeklyBudgetHours: z.number().nonnegative(),
  weight: z.number().min(0).max(1).default(0.5),
  workdays: z.array(z.number().int().min(0).max(6)).default([1, 2, 3, 4, 5]),
  active: z.boolean().default(true),
}).strict();

// Compile-time guarantee that a parsed stream is exactly a core WorkStream.
type StreamOut = z.infer<typeof StreamSchema>;
type _AssertStreamMatchesWorkStream =
  StreamOut extends WorkStream ? (WorkStream extends StreamOut ? true : never) : never;
const _streamTypeCheck: _AssertStreamMatchesWorkStream = true;
void _streamTypeCheck;

const GithubRepoSchema = z.object({
  repo: z.string(),
  stream: z.string(),
  state: z.enum(['open', 'closed', 'all']).optional(),
}).strict();

const GithubSchema = z.object({
  repos: z.array(GithubRepoSchema),
}).strict();

const ExecutionSchema = z.object({
  repos: z.array(z.string()),
}).strict();

export type GithubRepoConfig = z.infer<typeof GithubRepoSchema>;

export const ConfigSchema = z.object({
  dailyCapacityHours: z.number().positive().default(8),
  deadlineHorizonDays: z.number().int().positive().default(5),
  fallingBehindPct: z.number().min(0).max(100).default(25),
  droppedBallDays: z.number().int().nonnegative().default(1),
  streams: z.array(StreamSchema).default([]),
  github: GithubSchema.optional(),
  execution: ExecutionSchema.optional(),
}).strict();

export type JarvisConfig = z.infer<typeof ConfigSchema>;

export function loadConfig(configDir: string): JarvisConfig {
  const file = path.join(configDir, 'config.yaml');
  if (!fs.existsSync(file)) {
    throw new Error(
      `No config.yaml in ${configDir}. Create it as docs/getting-started.md step 3 shows, ` +
        'or set JARVIS_HOME to a folder that has one.',
    );
  }
  const raw = fs.readFileSync(file, 'utf8');
  const parsed: unknown = parseYaml(raw) ?? {};
  return ConfigSchema.parse(parsed);
}
