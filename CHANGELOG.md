# Changelog

All notable changes to this project will be documented here. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
this project will follow [Semantic Versioning](https://semver.org/) once
it hits `1.0.0`. Pre-1.0 minors may include breaking changes.

## [Unreleased]

## [0.1.0] — 2026-04-29

First public release.

### Added
- `peers` skill: activates on "consult peers" / "spawn council" /
  "code review with peers" trigger phrases (and softer cues), maps
  intent to `cordy council review` / `cordy council diff`, and
  presents the chair's synthesis.
- `/peers` slash command: deterministic entrypoint that bypasses
  natural-language activation.
- SessionStart preflight (`bin/preflight.mjs`): detects `cordy` on
  PATH, probes drivers via `cordy --ephemeral drivers --json`, writes
  `${CLAUDE_PLUGIN_DATA}/preflight.json` for the skill, emits
  additionalContext only when degraded.
- Graceful fallback when `cordy` is missing — the preflight tells
  Claude to ask the user's permission before running the install.
- Cross-platform Node ESM preflight (no Bash dependencies).
- Marketplace manifest at `.claude-plugin/marketplace.json` so
  `/plugin install ellyseum/claude-cordyceps` resolves directly.
- README, CONTRIBUTING, SECURITY, MIT LICENSE.

### Tested with
- `@ellyseum/cordyceps@0.5.0`
- Claude Code on Linux / WSL.
