import { describe, it, expect } from 'vitest';
import { resolveGithubToken, type RunGh } from './github-token';

/** A fake `gh` that records its calls and answers with one fixed result. */
function fakeGh(result: ReturnType<RunGh>) {
  const calls: string[][] = [];
  const run: RunGh = (args) => {
    calls.push(args);
    return result;
  };
  return { run, calls };
}

describe('resolveGithubToken', () => {
  it('prefers GITHUB_PERSONAL_ACCESS_TOKEN and never calls gh', () => {
    const gh = fakeGh({ status: 0, stdout: 'from-gh\n' });
    expect(resolveGithubToken({ GITHUB_PERSONAL_ACCESS_TOKEN: 'from-env' }, gh.run)).toEqual({ token: 'from-env' });
    expect(gh.calls).toEqual([]);
  });

  it('falls back to the gh login for github.com when the variable is unset or empty', () => {
    for (const env of [{}, { GITHUB_PERSONAL_ACCESS_TOKEN: '' }, { GITHUB_PERSONAL_ACCESS_TOKEN: '  ' }]) {
      const gh = fakeGh({ status: 0, stdout: 'from-gh\n' });
      expect(resolveGithubToken(env, gh.run)).toEqual({ token: 'from-gh' });
      expect(gh.calls).toEqual([['auth', 'token', '--hostname', 'github.com']]);
    }
  });

  it('says how to log in when gh is logged out', () => {
    const r = resolveGithubToken({}, fakeGh({ status: 1, stdout: '' }).run);
    expect(r.token).toBeUndefined();
    expect(r.notice).toMatch(/GitHub issues skipped.*gh auth login/);
  });

  it('says to install gh when it is missing', () => {
    const r = resolveGithubToken({}, fakeGh({ status: null, stdout: '', errorCode: 'ENOENT' }).run);
    expect(r.token).toBeUndefined();
    expect(r.notice).toMatch(/GitHub issues skipped.*gh.*not installed/);
  });

  it('treats an empty answer from gh as no token', () => {
    expect(resolveGithubToken({}, fakeGh({ status: 0, stdout: '\n' }).run).token).toBeUndefined();
  });
});
