---
description: Convene a panel of peer LLMs (Claude variants, Codex, Gemini, Ollama) to review a file, diff, or free-form question — deterministic entrypoint to the `peers` skill.
argument-hint: "[review <path> | diff [base] [--staged] | <free-form question>]"
---

You have been asked to run the `peers` skill via the `/peers` slash
command. This is the explicit, deterministic entrypoint — bypassing
natural-language activation heuristics.

The user's argument follows. If empty, ask them what they want reviewed
(a file path, "the diff", "the staged changes", a free-form question).

User argument: `$ARGUMENTS`

Now follow the peer-consultation skill (`skills/peers/SKILL.md`) — read
the preflight cache, gate on cordy availability, map the user's intent
to the right `cordy council` subcommand (or spawn flow), run it, and
present the verdict.
