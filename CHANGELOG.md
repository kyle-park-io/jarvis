# Changelog

All notable changes to Jarvis are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

<!--
Maintenance: every PR adds a one-line entry under the matching category in
[Unreleased] — Added / Changed / Fixed / Deprecated / Removed / Security —
tagged with its PR number (#N). On release, rename [Unreleased] to
`## [x.y.z] - YYYY-MM-DD` and start a fresh [Unreleased] block on top.
See CLAUDE.md -> Working rules.
-->

## [Unreleased]

### Changed

- The GitHub connector uses your `gh` login when `GITHUB_PERSONAL_ACCESS_TOKEN` is not set, so there is no token to renew; without either, `today`, `plan` and `alerts` say how to log in and carry on with folder tasks (#24)
- Files move out of `~/jarvis` into one folder per kind: config in `~/.config/jarvis`, the database and plans in `~/.local/share/jarvis`, `audit.log` in `~/.local/state/jarvis`, `work/` clones in `~/.cache/jarvis` (Linux and WSL; macOS and Windows folders in `docs/data-contract.md`). An existing `~/jarvis` keeps working and Jarvis prints the commands to move it; `JARVIS_HOME` still keeps everything in one folder (#22)

### Fixed

- "Today" is the date on your computer's clock instead of the UTC date, so between 00:00 and 09:00 in Seoul `today`, `plan`, `alerts` and `log` no longer use yesterday (#25)

### Added

- CI rejects a pull request title that would make a bad commit subject on `main` — non-English (Korean/CJK) or not Conventional Commits (#20)
- `jarvis do <owner/repo#N>` (Phase 2, experimental): drafts a PR for an allowlisted-repo issue using the local Claude CLI in an isolated clone — never touches main, opens a draft PR as the approval gate, audited to `<dataRoot>/audit.log` (#18)

### Changed

- Declared Node floor is `>=22.13` instead of `>=20`, which is what the toolchain has actually required since the first release — pnpm 11 refuses to run below it, so `pnpm install` fails on Node 20 (#21)
- `jarvis do` draft PRs use a fixed subject (`chore(jarvis): draft for #N`) instead of embedding the issue title, so the text that lands on the target repo's `main` after a squash merge is not external input; the issue title moved to the PR body (#20)

## [0.2.0] - 2026-07-16

### Added

- Live GitHub connector via the official remote MCP server (PAT auth), mapping configured repos to streams (#13)
- Google Calendar committed-hours: `jarvis auth google` (one-time OAuth) then real meeting hours reduce the day's capacity, via the remote Calendar MCP server. Note: that server is gated to Google Workspace / Developer-Preview accounts — personal Gmail is blocked by Google, and Jarvis stays fail-safe (0 hours) then. See `docs/guides/google-calendar-setup.md` (#15)

### Changed

- GitHub connector paginates `list_issues`, pulling all open issues per repo instead of only the first 100 (#14)

## [0.1.0] - 2026-07-15

First tagged release — the read-only MVP. Jarvis reads tasks from sources,
computes each stream's daily time allocation against its weekly budget, and
writes a human-readable plan; time can be logged back with self-correcting pace.

### Added

- Pure allocation engine (`core`) — the I/O-free budgeting core (#1)
- Persistence layer: config, SQLite store, plan writer (`store`) (#2)
- Connector interface + folder connector (`connectors`) (#3)
- Daily-plan scheduler: croner pipeline + source reconciliation (`scheduler`) (#4)
- `jarvis` CLI — completes the read-only MVP (#5)
- `jarvis log` — time logging with self-correcting pace (#6)
- MCP connector framework + GitHub issue mapper (#7)
- Gmail connector + Calendar committed-hours provider (#8)
- Secret loading from `<dataRoot>/.env` + `.env.example` template (#9)

[unreleased]: https://github.com/kyle-park-io/jarvis/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/kyle-park-io/jarvis/releases/tag/v0.2.0
[0.1.0]: https://github.com/kyle-park-io/jarvis/releases/tag/v0.1.0
