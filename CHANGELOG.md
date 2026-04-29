# Changelog

All notable changes to this project will be documented here. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
this project will follow [Semantic Versioning](https://semver.org/) once
it hits `1.0.0`. Pre-1.0 minors may include breaking changes.

## [Unreleased]

## [0.1.2] — 2026-04-29

### Changed
- Skill default: **host Claude is the chair**. Recommends
  `cordy council review --no-chair --json` (cordy ≥ 0.5.2) and
  synthesizes the per-reviewer findings in the host session,
  using its full conversation context. Saves the chair-spawn round
  trip and produces synthesis grounded in the user's actual ask.
- Letting cordy chair is now reserved for the rare "give me one
  model's verdict without your interpretation" workflow.
- Fallback documented for cordy < 0.5.2 (no `--no-chair`): pass a
  cheap chair, ignore its synthesis, host synthesizes from
  `reviews[]`.

## [0.1.1] — 2026-04-29

### Changed
- `bin/preflight.mjs`: prefer `cordy --version` for the version probe
  (cordyceps ≥ 0.5.1). Falls back to `cordy help` + `cordy doctor`
  parsing on older builds. Cleaner on the happy path; behavior
  unchanged on cordy 0.5.0.

## [0.1.0] — 2026-04-29

First public release.

### Added
- Plugin: `claude-cordyceps`. Skill: `cordy`. Slash invocation:
  `/cordy <free-form ask>`.
- `cordy` skill: a **capability** skill (not a single-workflow recipe)
  that teaches Claude how to drive `cordy` for cross-model
  consultation. Shapes covered as ingredients: single-peer query,
  silo'd panel + chair synthesis, adversarial pair, divergent
  brainstorm panel, tiered escalation, persistent sidecar,
  meta-review. Activates on explicit cross-model phrases
  ("consult peers" / "spawn council" / "ask the panel" / "code
  review with peers" / "brainstorm with peers" / "ask Codex/Gemini
  about this" / "what would <model> think"). Soft phrases ("second
  opinion", "peer review", "plan review", "red team this") activate
  only with a target artifact + cross-model signal — otherwise the
  skill asks one clarifying question first.
- Skill auto-aliases to `/cordy` (Claude Code exposes plugin skills
  unprefixed when there's no name collision; the canonical qualified
  form is `claude-cordyceps:cordy`).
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
