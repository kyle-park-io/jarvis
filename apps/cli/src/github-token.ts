import { spawnSync } from 'node:child_process';

export interface GhResult {
  status: number | null;
  stdout: string;
  /** Set when gh could not be started or was killed, e.g. ENOENT, ETIMEDOUT. */
  errorCode?: string;
}
export type RunGh = (args: string[]) => GhResult;

/** Reading the stored login is local; the limit only covers a hung credential store. */
const GH_TIMEOUT_MS = 10_000;

const defaultRunGh: RunGh = (args) => {
  const r = spawnSync('gh', args, { encoding: 'utf8', timeout: GH_TIMEOUT_MS });
  return { status: r.status, stdout: r.stdout ?? '', errorCode: (r.error as NodeJS.ErrnoException | undefined)?.code };
};

export interface GithubToken {
  token?: string;
  /** Why there is no token and what to do; one line for stderr. */
  notice?: string;
}

/**
 * The token for the GitHub connector: GITHUB_PERSONAL_ACCESS_TOKEN when set,
 * otherwise the login the gh CLI already holds. The gh login has no fixed
 * expiry date, so nobody has to renew a token by hand. gh's own error text is
 * not repeated, so nothing it prints can reach the terminal through Jarvis.
 */
export function resolveGithubToken(env: NodeJS.ProcessEnv, runGh: RunGh = defaultRunGh): GithubToken {
  const fromEnv = env.GITHUB_PERSONAL_ACCESS_TOKEN?.trim();
  if (fromEnv) return { token: fromEnv };

  const r = runGh(['auth', 'token', '--hostname', 'github.com']);
  const fromGh = r.stdout.trim();
  if (r.status === 0 && fromGh !== '') return { token: fromGh };

  const reason =
    r.errorCode === 'ENOENT'
      ? 'the gh CLI is not installed. Install it and run `gh auth login`'
      : r.errorCode !== undefined
        ? `gh did not answer (${r.errorCode}). Try \`gh auth status\``
        : 'gh is not logged in to github.com. Run `gh auth login`';
  return { notice: `GitHub issues skipped: ${reason}, or set GITHUB_PERSONAL_ACCESS_TOKEN.\n` };
}
