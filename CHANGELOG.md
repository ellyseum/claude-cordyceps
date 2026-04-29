# Changelog

All notable changes to this project will be documented here. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
this project will follow [Semantic Versioning](https://semver.org/) once
it hits `1.0.0`. Pre-1.0 minors may include breaking changes.

## [Unreleased]

## [0.1.0] — 2026-04-29

First public release.

### Added
- Plugin name: `cordy`. Slash command: `/cordy:peers <free-form ask>`.
- `peers` skill: a **capability** skill (not a single-workflow recipe)
  that teaches Claude how to drive `cordy` for cross-model
  consultation. Patterns covered as ingredients: single-peer query,
  silo'd panel + chair synthesis, adversarial pair, divergent
  brainstorm panel, tiered escalation, meta-review. Activates on
  "consult peers" / "spawn council" / "ask the panel" / "review with
  peers" / "brainstorm with peers" / "second opinion" / "what would
  <model> think" and similar.
- `/cordy:peers` slash command: free-form passthrough — describe what
  you want and the skill picks the shape.
- SessionStart preflight (`bin/preflight.mjs`): detects `cordy` on
  PATH, probes drivers via `cordy --ephemeral drivers --json`, writes
  preflight cache (priority: `${CLAUDE_PLUGIN_DATA}` →
  `${XDG_CACHE_HOME}/claude-cordyceps` → `~/.cache/claude-cordyceps`),
  emits hook additionalContext only when degraded.
- Graceful fallback when `cordy` is missing — preflight tells Claude
  to ask the user's permission before running the install.
- Cross-platform Node ESM preflight; `shell:true` on Windows so
  `cordy.cmd` / `cordy.ps1` shims resolve.
- Marketplace manifest at `.claude-plugin/marketplace.json`. Passes
  `claude plugin validate`.
- README, CONTRIBUTING, SECURITY, MIT LICENSE, GitHub issue templates,
  CI (validate + happy-path and missing-cordy preflight smokes).

### Tested with
- `@ellyseum/cordyceps@0.5.0`
- Claude Code on Linux / WSL.
