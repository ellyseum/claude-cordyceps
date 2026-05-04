# Changelog

All notable changes to this project will be documented here. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
this project will follow [Semantic Versioning](https://semver.org/) once
it hits `1.0.0`. Pre-1.0 minors may include breaking changes.

## [Unreleased]

## [0.2.0] — 2026-05-03

### Added
- New `grinder` skill — autonomous looped repo workflow. For each work
  unit (phase, bucket, item — whatever the user calls them): plan →
  peer-review council → revise (≤2 rounds) → implement → test → diff
  council → commit. Background-ping wake-up between iterations. Loops
  until the roadmap is exhausted or a halt trigger fires. Council
  findings are advisory; the runner is the final decision-maker.
  Persistence is via Claude Code's task tool — work units and per-unit
  grinder steps are TaskCreate'd at run start and TaskUpdate'd on
  every transition, so progress survives auto-compact. Auxiliary state
  (baseline SHA, accumulated changelog entries, deferred findings,
  halt reports) lives at `<repo>/.cordyceps/grinder/`. Activates on
  phrases like "grind the backlog", "auto-grind <X>", "go autonomous
  on this repo", "continue with the <buckets|phases|items>", "use the
  auto repo grinder". Refuses to start with fewer than 2 reachable
  peer drivers.

## [0.1.4] — 2026-04-29

### Fixed
- Preflight cache: `${CLAUDE_PLUGIN_DATA}` is exported into Claude Code's
  skill-text-injection scope but is **not** propagated into Bash tool
  subshells, so a skill bash snippet probing the env var returned empty
  even when the canonical plugin-data dir was set. Preflight now writes
  the cache to **both** `${CLAUDE_PLUGIN_DATA}` (canonical) and
  `${XDG_CACHE_HOME:-$HOME/.cache}/claude-cordyceps` (shell-accessible
  mirror) on every run, so the third fallback in the skill's bash
  snippet always finds it. Skill prose now explains the gotcha.

## [0.1.3] — 2026-04-29

### Changed
- Skill: new "Long-running councils — don't poll, don't monitor"
  section. Codifies the right pattern: Bash `run_in_background: true`
  + auto-notification, no Monitor stream (cordy buffers per-reviewer
  output until all reviewers finish), no `tail`/`wc -c` polling, no
  `sleep` loops.
- Skill: new "Council reviewer modes — Claude defaults to exec"
  section explaining cordy 0.5.3+ behavior and the rare PTY-override
  path via JSON-RPC `council.review`.
- Preflight: `TESTED_RANGE` bumped to `^0.5.3` (Claude reviewers in
  council now default to exec mode upstream).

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
