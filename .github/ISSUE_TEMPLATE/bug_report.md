---
name: Bug report
about: Something doesn't work the way it should
labels: bug
---

## What happened

<!-- Short description of what you saw -->

## What you expected

<!-- Short description of what you expected -->

## Reproduction

```text
# trigger phrase you used / slash command you typed
/cordy review src/foo.ts
```

## Environment

- claude-cordyceps version:
- Claude Code version:
- cordyceps version: <!-- run: cordy doctor -->
- Node version: <!-- node -v -->
- OS: <!-- macOS 14.5 / Ubuntu 22.04 / Windows 11 / WSL Ubuntu / etc. -->
- Drivers installed: <!-- claude-code, codex, gemini, ollama (paste the relevant section of `cordy doctor`) -->

## Preflight output

<!-- Run this and paste the output: -->
<!--   node $CLAUDE_PLUGIN_ROOT/bin/preflight.mjs -->
<!-- ...or paste $CLAUDE_PLUGIN_DATA/preflight.json -->

## Logs

<!-- If a hook or subprocess errored, paste the relevant error here. -->
