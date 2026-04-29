---
description: Convene peer LLMs (Claude variants, Codex, Gemini, Ollama) for review, brainstorm, plan critique, fact-check, or whatever else benefits from cross-model input. Free-form — describe what you want and the skill picks the right shape.
argument-hint: "<what you want the peers to do — e.g. 'review src/foo.ts', 'brainstorm names for X', 'critique my plan', 'fact-check this claim'>"
---

You have been invoked via the `/cordy:peers` slash command.

The user's request: **$ARGUMENTS**

Now follow the `peers` skill (in `skills/peers/SKILL.md`):

1. Run the pre-flight gate (read `preflight.json`; if `cordy` is
   missing, ask the user before installing).
2. Read the user's request above and pick the right consultation shape
   from the catalog (single peer, silo'd panel + chair, adversarial
   pair, divergent panel, tiered escalation, or meta-review).
3. If the request maps to `cordy council review <path>` or
   `cordy council diff [base] [--staged] [--scope <path>]`, use the
   subcommand directly. Otherwise drop to primitives.
4. Build the panel and chair from the available drivers in the
   preflight cache.
5. Run the consultation and present the result. Surface
   disagreements; don't fabricate failures.

If `$ARGUMENTS` is empty or ambiguous, ask the user a one-line
clarifying question (what they want reviewed / brainstormed / asked).
