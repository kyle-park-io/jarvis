# Getting started

The path from a fresh clone to your first daily plan.

For what each command does once it's running, see
[capabilities.md](capabilities.md) — this document does not restate the
command list.

## Prerequisites

Required:

- Node **>=22.13**
- pnpm
- git

Everything else is optional, and only unlocks a specific feature:

| Optional | Unlocks |
|---|---|
| `gh` CLI, logged in | The GitHub issues connector, `pnpm jarvis do` |
| A GitHub personal access token with issue read | The GitHub issues connector without `gh`, or with less access than your `gh` login |
| `claude` CLI, logged in (Claude subscription) | `pnpm jarvis do` |
| A Google **Workspace** account | Calendar committed-hours |

**Personal `@gmail.com` accounts cannot use Calendar** — this is a restriction
Google imposes on the official Calendar MCP server, not a misconfiguration, so
don't spend time on it unless you have a Workspace account. See
[integrations.md](integrations.md) for the full story.

## Setup

There is no build step — the CLI runs directly from source via `tsx`.

### 1. Clone and install

```bash
git clone https://github.com/kyle-park-io/jarvis.git
cd jarvis
pnpm install
```

### 2. Create the config folder

Jarvis keeps everything it reads and writes **outside this code repo**, in
one folder per kind: what you write goes in the config folder, the database
and plans in the data folder. This guide uses the Linux and WSL paths
(`~/.config/jarvis`, `~/.local/share/jarvis`); the macOS and Windows folders,
and the `JARVIS_HOME` override, are in [data-contract.md](data-contract.md#where-the-files-live).

```bash
mkdir -p ~/.config/jarvis/streams
```

### 3. Write `~/.config/jarvis/config.yaml`

Keys and defaults are defined in `packages/store/src/config.ts`. The schema
is strict — an unknown key is a hard parse error, so start from exactly this
and add to it deliberately:

```yaml
dailyCapacityHours: 8
streams:
  - id: personal
    name: Personal
    weeklyBudgetHours: 8
```

### 4. Write your first stream file

Create `~/.config/jarvis/streams/personal.md`. Two rules aren't obvious from looking
at the file, so both matter:

- The **filename** (minus `.md`) is the stream id, and it must match a
  `streams[].id` in `config.yaml` — `streams/personal.md` pairs with the
  `personal` stream above.
- Each line is `- [ ] Title @YYYY-MM-DD ~Nh`: `@date` is an optional
  deadline, `~Nh` is an optional hour estimate, and `- [x]` marks a task
  done. Both modifiers can be omitted, as in the second line below.

```markdown
# Personal
- [ ] Draft the quarterly plan @2026-07-24 ~3h
- [ ] Reply to the design thread
```

### 5. Run it

```bash
pnpm jarvis today
```

This prints today's plan and writes `~/.local/share/jarvis/plans/<today's date>.md`. There
is no `jarvis` binary on `PATH` — every command is invoked through the root
`pnpm jarvis <command>` script.

## Secrets

Secrets live in `.env` in the config folder (`~/.config/jarvis/.env` on
Linux and WSL), never in this repo. Copy the template and fill in only what you need:

```bash
cp .env.example ~/.config/jarvis/.env
```

See [`.env.example`](../.env.example) for the full list of variables and what
each one is for.

## Optional: the GitHub connector

1. Log in with `gh auth login`. To use a narrower token instead, put
   `GITHUB_PERSONAL_ACCESS_TOKEN` in `~/.config/jarvis/.env`; it takes
   precedence over `gh`.
2. Add a `github.repos` entry to `config.yaml`, mapping a repository to a
   stream:

   ```yaml
   github:
     repos:
       - repo: owner/name
         stream: personal
   ```

## Optional: `jarvis do` (execution)

`jarvis do <owner/repo#N>` drafts a PR for a GitHub issue. It requires the
`gh` and `claude` CLIs from the prerequisites above, plus an explicit
allowlist entry — add the repository to `execution.repos`:

```yaml
execution:
  repos:
    - owner/name
```

**Safety property:** Jarvis only ever pushes a new branch and opens a
**draft** PR in an isolated clone. It never modifies `main`, and a repository
not listed in `execution.repos` is refused outright — including when
`config.yaml` itself is missing or unreadable, which falls back to an empty
allowlist rather than an open one.

## Optional: Google Calendar

Committed-hours support requires a Google **Workspace** account (see
Prerequisites above) and a one-time OAuth setup. Follow
[`docs/guides/google-calendar-setup.md`](guides/google-calendar-setup.md) —
that guide owns the setup steps, so they aren't repeated here.

## Next steps

- [capabilities.md](capabilities.md) — every command and feature, with an
  honest status marker for each.
- [integrations.md](integrations.md) — the external services, MCP servers,
  and credentials behind those features.
