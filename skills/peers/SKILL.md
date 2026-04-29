---
name: peers
description: Consult peer LLMs (Claude variants, Codex, Gemini, Ollama) for code reviews, plan reviews, fact-checks, and blind-spot scans via the `cordy` CLI. **MUST be invoked when the user says** (case-insensitive, anywhere in their message) any of these explicit triggers — "consult peers", "consult with peers", "spawn council", "convene council", "code review with peers", "peer review". Soft cues — "what would <model> think", "review this with peers" — also activate. Skip on unrelated tasks.
---

# Peer consultation via cordy

Claude isn't right about everything. When stakes warrant it — code reviews,
plan reviews, fact-checks of confident claims, blind-spot scans — a panel
of peer LLMs from different model families provides a real quality lift.
This skill drives that panel through the `cordy` CLI shipped by the
`@ellyseum/cordyceps` npm package.

## Pre-flight gate (do this first, every time)

Before invoking any `cordy` command, read the preflight cache. The file
lives in (priority order — first existing wins):

1. `${CLAUDE_PLUGIN_DATA}/preflight.json` — set automatically by current
   Claude Code when running inside this plugin's hook context.
2. `${XDG_CACHE_HOME}/claude-cordyceps/preflight.json` — fallback.
3. `~/.cache/claude-cordyceps/preflight.json` — final fallback on POSIX.

Read whichever exists:

```bash
for p in \
  "${CLAUDE_PLUGIN_DATA:+$CLAUDE_PLUGIN_DATA/preflight.json}" \
  "${XDG_CACHE_HOME:+$XDG_CACHE_HOME/claude-cordyceps/preflight.json}" \
  "$HOME/.cache/claude-cordyceps/preflight.json"; do
  [ -n "$p" ] && [ -f "$p" ] && cat "$p" && break
done
```

If none exists (e.g. preflight failed or the session started before the
plugin loaded), fall back to running the probe inline: `cordy --ephemeral drivers --json`.

The file's shape:

```json
{
  "cordy": { "installed": true, "version": "0.5.0" },
  "drivers": [
    { "id": "claude-code", "available": true,  "compat": "supported" },
    { "id": "codex",       "available": true,  "compat": "supported" },
    { "id": "gemini",      "available": false },
    { "id": "ollama",      "available": true,  "compat": "supported" }
  ]
}
```

### If `cordy.installed === false`

Tell the user `cordy` is not installed. Provide the install command:

```
npm i -g @ellyseum/cordyceps
```

**Ask permission before running it.** Never auto-install on the user's
behalf. Some users are on locked-down machines or have policies against
global npm installs. After they confirm, run the install via Bash, then
re-run this skill.

### If no drivers are `available`

Tell the user no peer drivers are reachable. Mention the per-driver
prerequisites from the README:

- `codex` → `npm i -g @openai/codex` then `codex login`
- `gemini` → install Google's `gemini` CLI; export `GEMINI_API_KEY`
- `ollama` → install Ollama, run `ollama serve`, pull a model
- `claude-code` → already on PATH if Claude Code is installed

### If only one driver is available

The peer-consultation value is heterogeneity. With one driver, you'd be
asking the same model family for a second opinion. Tell the user this
and offer to either (a) proceed anyway with reduced diversity, or (b)
suggest they install one of the others first.

## Map intent to a `cordy council` invocation

Cordyceps already ships the multi-reviewer + chair-synthesis flow as
first-class subcommands. **Do not re-implement spawn / send / kill — call
the subcommand.**

| User intent | Command |
|---|---|
| "Review this file: <path>" | `cordy council review <path>` |
| "Review this code" (no path given — ask, or use the diff) | `cordy council diff` |
| "Review my changes" / "review my uncommitted work" | `cordy council diff` |
| "Review the staged changes" | `cordy council diff --staged` |
| "Review my branch against main" | `cordy council diff main..HEAD` |
| "Review changes in <dir>" | `cordy council diff --scope <dir>` |
| Generic "consult peers about <topic>" with no file in mind | spawn one peer of each available family with the same prompt; synthesize manually (rarer path; see "Free-form consultation" below) |

## Build flags from the preflight context

- **`--panel`**: comma-separated driver list. Default panel = the
  drivers where `available: true`, with at most one driver per family
  (claude / codex / gemini / ollama). If two Claude models are needed,
  use `claude:sonnet,claude:opus`.
- **`--chair`**: who synthesizes. Prefer `codex` (cleanest exec output)
  if available, else `claude:opus`, else `claude:sonnet`, else any
  available driver.
- **`--timeout`**: 600 (seconds) is a reasonable default for a real
  council on a non-trivial file. Bump to 900 for large diffs.

Example invocation:

```bash
cordy council review src/core/bus.ts \
  --panel codex,gemini,claude:sonnet,claude:opus \
  --chair codex \
  --timeout 600 \
  --json
```

`--json` gives you structured per-reviewer findings + the chair's
synthesis. The chair's markdown is the user-facing verdict; the
per-reviewer JSON is for transparency if asked.

## Present the verdict

After the command returns:

1. Print the chair's synthesis as the primary answer.
2. Note any reviewers that errored or timed out (cordy includes this in
   the JSON). Don't hide failures.
3. If a reviewer disagreed with the synthesis, surface the disagreement
   — minority opinions are often where the real insight is.

## Free-form consultation (no file)

If the user just wants peer takes on a non-file question (e.g., "what
would Codex think about this design"), use the manual flow:

```bash
cordy spawn codex --name ask-codex --mode=exec
cordy send ask-codex "<question>" --timeout 300
cordy kill ask-codex
```

Repeat for each peer; synthesize yourself. Always kill spawned agents
when done.

## Anti-patterns

- **Don't activate on small chitchat.** "Sounds good" is not a request
  for peer consultation.
- **Don't auto-install cordy.** Permission first, every time.
- **Don't write to `~/.cordyceps/`.** That's cordy's own state directory.
- **Don't burn an Ollama call when faster options are available** unless
  the user specifically asked for cheap local reasoning.
- **Don't fabricate peer responses.** If a peer errored or timed out,
  say so.

## Examples

**Code review of a file:**

```
User: consult peers on src/core/bus.ts

You:
  [read preflight, see drivers: codex, gemini, claude:sonnet, ollama]
  cordy council review src/core/bus.ts --panel codex,gemini,claude:sonnet --chair codex --timeout 600 --json
  [present chair's verdict + minority opinions]
```

**Spawn council on the diff:**

```
User: spawn council on my uncommitted changes

You:
  cordy council diff --panel codex,gemini,claude:opus --chair codex --timeout 600 --json
  [present verdict]
```

**Cordy not installed:**

```
User: consult peers

You: cordy isn't installed on this machine. To enable peer consultation, run:
       npm i -g @ellyseum/cordyceps
     Want me to run that for you? (yes/no)
```
