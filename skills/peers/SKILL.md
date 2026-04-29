---
name: peers
description: |
  Drive `cordy` (the @ellyseum/cordyceps CLI) to consult peer LLMs from
  different model families — Codex (OpenAI), Gemini (Google), Ollama
  (local), and additional Claude variants — for any task where
  cross-model input improves the answer: code reviews, plan critiques,
  red-teaming, brainstorming, decision exploration, fact-checking,
  meta-reviews of reviews. Activate when the user asks for ANY of:
  "consult peers", "spawn council", "convene council", "ask the panel",
  "brainstorm with peers / multiple LLMs", "review this with peers",
  "code review with peers", "plan review", "second opinion", "red team
  this", "what would <name-of-model> think", or any unambiguous request
  for cross-model input. Skip on trivial / time-sensitive tasks.
---

# Cordy peer consultation

This skill teaches you how to drive `cordy` for cross-model
consultation. It's a **capability skill**, not a recipe — figure out
the right shape for the user's actual ask.

## The thesis

Models from different training lineages have uncorrelated blind spots.
A bug Claude misses is often a bug Codex catches. A claim Gemini gets
wrong is often one a local Ollama model nails. On any task that
rewards multiple perspectives, a panel from different families lifts
quality measurably. The mechanics below are what enable that.

## Pre-flight: check cordy + drivers (do this first, every time)

Before any `cordy` invocation, read the preflight cache. Path priority
(first existing wins):

1. `${CLAUDE_PLUGIN_DATA}/preflight.json`
2. `${XDG_CACHE_HOME}/claude-cordyceps/preflight.json`
3. `~/.cache/claude-cordyceps/preflight.json`

```bash
for p in \
  "${CLAUDE_PLUGIN_DATA:+$CLAUDE_PLUGIN_DATA/preflight.json}" \
  "${XDG_CACHE_HOME:+$XDG_CACHE_HOME/claude-cordyceps/preflight.json}" \
  "$HOME/.cache/claude-cordyceps/preflight.json"; do
  [ -n "$p" ] && [ -f "$p" ] && cat "$p" && break
done
```

Shape:

```json
{
  "cordy":   { "installed": true, "version": "0.5.0" },
  "drivers": [{ "id": "codex", "available": true, "compat": "supported" }, ...]
}
```

If no cache exists, probe inline: `cordy --ephemeral drivers --json`.

**If `cordy.installed === false`:** tell the user it's missing,
provide `npm i -g @ellyseum/cordyceps`, and **ask permission before
running it**. Some users are on locked-down machines or have policies
against global npm installs.

**If no drivers `available`:** point the user at the README's
per-driver setup section.

## What cordy gives you

Cordy is a local daemon plus CLI. Two surfaces:

- **High-level subcommands** that encapsulate finished workflows.
  Today there are two: `cordy council review <path>` (silo'd file
  review with chair synthesis) and `cordy council diff [base]`
  (same, for git diffs, with `--staged` and `--scope` modifiers).
  When the user's intent maps to one of these, **use it** — don't
  re-implement.

- **Low-level primitives** for everything else:
  - `cordy spawn <driver> --name <id> [--mode=exec] [--model <m>]`
  - `cordy send <id> "<prompt>" --timeout <s>`
  - `cordy list` / `cordy state <id>`
  - `cordy kill <id>`

Drivers are addressed by id (e.g. `codex`, `gemini`, `ollama`,
`claude-code`) or short alias (`cx`, `gm`, `ol`, `claude`). For
Claude, you can pick a model with `--model sonnet` / `--model opus`,
or use the panel-string shorthand `claude:sonnet`.

Use `--mode=exec` whenever possible — much cleaner output than PTY
mode, no TUI parsing surprises.

## Common shapes (use as ingredients, not recipes)

These are **shapes**, not prescribed flows. Pick what fits the user's
ask; combine them; deviate as needed.

- **Single peer query.** One spawn, one send, one kill. For "ask
  Codex/Gemini/Ollama what they think about X" with no synthesis
  needed.

- **Silo'd panel + chair.** N peers review the same input
  independently (no peer sees another's output), then a chair agent
  synthesizes findings into a unified answer. For code review and
  plan critique, `cordy council review` / `cordy council diff` ship
  this. For non-file targets (a plan written in chat, a design
  document) you do the orchestration manually with the primitives —
  parallel sends to siloed agents, then ask a chair to synthesize.

- **Adversarial pair.** Two peers, opposing roles ("argue FOR X" /
  "argue AGAINST X"). For decision exploration. You synthesize the
  trade-offs.

- **Divergent panel.** Same prompt to N peers, no chair. For
  brainstorming. Cluster the responses; surface the variety.

- **Tiered escalation.** Cheap-first (local Ollama), escalate to
  cloud peers only when the answer is uncertain. For high-volume
  fact-checks.

- **Meta-review.** Spawn a peer and feed it another peer's output as
  input ("Reviewer A said X about <file>. Do you agree? What did they
  miss?"). High signal — the second peer's critique often surfaces
  what the first AND you missed.

## Building the invocation

Whichever shape you pick, build cordy flags from the preflight context:

- **Panel**: pick from drivers where `available: true`. Aim for
  cross-family diversity (one of: codex, gemini, ollama; plus one or
  two Claude variants). Two Claude models (sonnet + opus) is fine
  when stakes are high — they catch different things despite shared
  lineage.
- **Chair** (when synthesizing): prefer `codex` for cleanest exec
  output. Fall back to `claude:opus` → `claude:sonnet`. Avoid Ollama
  as chair — synthesis is the place local models tend to drop quality.
- **Timeout**: ~300s for a single peer; 600s for a council on a real
  file or diff; 900s for large content with chunking.
- **`--json`**: when you want to consume per-peer output structured.
  When you want to print the chair's verdict directly, omit it.

## Spawning concurrent peers safely (low-level patterns)

When the high-level subcommands don't fit:

- **Unique agent names per task.** Prefix with a session-scoped id
  (`PFX=task-$$`) so concurrent invocations don't collide.
- **Send in parallel via background subshells + `wait`** (or the Bash
  tool's `run_in_background` parameter for proper tracking).
- **Always kill spawned agents when done**, even on error paths.

```bash
PFX=task-$$
for d in codex gemini claude:opus; do
  cordy spawn "$d" --name "$PFX-$d" --mode=exec
done
for d in codex gemini claude:opus; do
  ( cordy send "$PFX-$d" "$PROMPT" --timeout 600 > "/tmp/$PFX-$d.txt" ) &
done
wait
# ... read each output, synthesize ...
for d in codex gemini claude:opus; do cordy kill "$PFX-$d"; done
```

## Failure modes

- **Driver auth failure.** Cordy emits a clear error; surface it.
  Tell the user what env var or login the failing driver needs.
- **Timeout.** Bump `--timeout`, shrink the prompt, or use cordy's
  built-in chunking (in `council review`).
- **Peers disagree.** Don't collapse to majority — the minority
  opinion is often where the real insight is. Surface the
  disagreement.
- **All available drivers same family.** Diversity benefit is
  reduced. Tell the user; offer to proceed or pause for them to
  install another driver.

## Anti-patterns

- Don't activate on chitchat. "Sounds good" / "that works" are not
  consult requests.
- Don't auto-install `cordy` or any driver CLI without permission.
- Don't write to `~/.cordyceps/` — that's cordy's own state dir. Use
  `${CLAUDE_PLUGIN_DATA}` or `~/.cache/claude-cordyceps/`.
- Don't fabricate peer responses. If a peer errored or timed out,
  say so plainly.
- Don't burn an Ollama call when a faster cloud peer is available
  unless the user specifically asked for cheap / local.
- Don't re-implement what cordy ships. If `cordy council diff`
  exists, use it instead of writing a manual diff-review loop.
