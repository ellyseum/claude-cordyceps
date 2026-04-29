# Contributing

## Dev loop

1. Clone:
   ```bash
   git clone https://github.com/ellyseum/claude-cordyceps
   cd claude-cordyceps
   ```

2. Run Claude Code with this plugin from your local checkout:
   ```bash
   claude --plugin-dir .
   ```
   Or symlink into `~/.claude/plugins/` and restart.

3. After editing plugin files, in a Claude Code session, run:
   ```text
   /reload-plugins
   ```
   New skill / hook / command edits pick up without a full restart.

4. Schema validation (catches plugin.json + skill frontmatter + hooks
   schema drift before commit):
   ```bash
   claude plugin validate .
   ```

## Smoke testing

The plugin's behavior depends on what's installed. To exercise the full
matrix, install at least two of: `codex`, `gemini`, `ollama`. Then in a
Claude Code session:

- **Trigger phrase activation:** type "spawn council on README.md" and
  confirm the `peers` skill activates and runs `cordy council review`.
- **Slash command:** `/cordy:peers diff` should run `cordy council diff` and
  return a synthesized verdict.
- **Missing-cordy graceful fallback:** temporarily rename `cordy` (or
  test on a machine without it) and confirm the preflight nudges
  install rather than crashing.
- **Single-driver degradation:** temporarily move all peer CLIs but
  `claude` off PATH; confirm the plugin warns about reduced diversity
  and proceeds (or asks).

## Plugin structure

```
.claude-plugin/
├── plugin.json            # manifest
└── marketplace.json       # discovery for /plugin install

bin/preflight.mjs          # SessionStart hook payload
hooks/hooks.json           # registers preflight on SessionStart
skills/cordy:peers/SKILL.md      # the activation logic
commands/cordy:peers.md          # /cordy:peers slash command
```

## Code style

Plugin is intentionally small and Node-only. No build step, no
TypeScript, no transpilation. Plain ESM (`.mjs`). Cross-platform —
stick to Node stdlib in `bin/preflight.mjs`.

## What goes where

- **Activation triggers, intent → command mapping, presenting verdicts:**
  inside `skills/cordy:peers/SKILL.md`. This is the prose Claude reads when
  the skill activates.
- **Detect cordy, probe drivers, build the status file:** inside
  `bin/preflight.mjs`. Always exit 0; never block session startup.
- **Per-driver setup help, panel selection logic:** the skill body —
  Claude builds the `--panel` flag from `preflight.json` at activation
  time.

If you find yourself wanting to spawn agents directly, send prompts, or
parse cordy output: that's almost always a sign you should use a
higher-level `cordy council` subcommand instead. Open an issue
upstream at [@ellyseum/cordyceps](https://github.com/ellyseum/cordyceps)
if a needed flow doesn't exist.

## Reporting bugs

[GitHub Issues](https://github.com/ellyseum/claude-cordyceps/issues).
Include OS, Node version, cordy version (`cordy doctor` output), and
what you typed.
