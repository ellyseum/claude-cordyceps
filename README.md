# claude-cordyceps

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg?style=flat-square)](LICENSE)
[![Claude Code Plugin](https://img.shields.io/badge/Claude%20Code-Plugin-blueviolet?style=flat-square)](https://docs.anthropic.com/en/docs/claude-code)

**Peer-LLM consultation as a Claude Code skill.** When you ask Claude to
"consult peers", "spawn council", or "review this with peers", this
plugin wires Claude into the [`@ellyseum/cordyceps`](https://www.npmjs.com/package/@ellyseum/cordyceps)
harness — which spawns Codex, Gemini, Ollama, and additional Claude
variants in parallel and synthesizes their findings through a chair
agent. The point is heterogeneity: a panel from different model
families catches blind spots that any single family shares.

## Why peer consultation matters

Claude is right most of the time and confidently wrong some of the time.
The same is true of every other frontier model — but their failure modes
are uncorrelated. A bug Claude misses is often a bug Codex catches. A
factual claim Gemini gets wrong is often one Qwen via Ollama nails. The
result of running a 4-way council on a code review or plan critique is
materially better than the best single response.

That's not a gimmick. It's a measurable quality lift on tasks that
reward it. This plugin makes it one trigger phrase away.

## Prerequisites

1. **Cordyceps**: install the harness globally.

   ```bash
   npm i -g @ellyseum/cordyceps
   ```

   Tested with `^0.5.0`. Newer point releases should work; if not,
   please [open an issue](https://github.com/ellyseum/claude-cordyceps/issues).

2. **At least one peer driver beyond Claude**, for the diversity benefit.
   Each is optional; the more you install, the better the council.

   | Driver | Install | Auth |
   |---|---|---|
   | `claude-code` | already on PATH if Claude Code is installed | inherits Claude Code's session auth |
   | `codex` | `npm i -g @openai/codex` | `codex login` (one time) |
   | `gemini` | install [Google's `gemini` CLI](https://github.com/google-gemini/gemini-cli) | export `GEMINI_API_KEY` (or use Vertex / GCA) |
   | `ollama` | install [Ollama](https://ollama.com), run `ollama serve`, `ollama pull qwen2.5-coder:7b` | none — fully local |

   Cordyceps probes which of these are reachable on session start; the
   plugin builds the council panel from whatever's available.

## Install (the plugin)

Once cordyceps is installed, register this repo as a marketplace and
install the plugin from it:

```text
/plugin marketplace add ellyseum/claude-cordyceps
/plugin install claude-cordyceps
```

Reload plugins (or restart your session). On the next session start,
the plugin's preflight script runs `cordy doctor` and writes a small
status file the `peers` skill consults when activated.

For local development:

```bash
git clone https://github.com/ellyseum/claude-cordyceps
cd claude-cordyceps
claude --plugin-dir .
```

## Use

Trigger phrases (case-insensitive, anywhere in your message):

- "consult peers" / "consult with peers"
- "spawn council" / "convene council"
- "code review with peers" / "peer review"

Soft cues:

- "what would Codex think about this"
- "review this with peers"
- "second opinion on <file>"

Or use the deterministic slash command:

```text
/peers review src/core/bus.ts
/peers diff
/peers diff --staged
/peers what would the panel think of this design
```

When a phrase matches, the `peers` skill activates. Claude reads the
preflight context, picks the right `cordy council` subcommand, runs it,
and presents the chair's synthesis.

## How it works

```
                   ┌──────────────────────────┐
  SessionStart →   │  bin/preflight.mjs       │
                   │  • detect cordy          │
                   │  • cordy drivers --json  │
                   │  • write preflight.json  │
                   └─────────────┬────────────┘
                                 │
       additionalContext ────────┘    (only if degraded)
                                 │
                                 ▼
   ┌─────────────────────────────────────────────────┐
   │  Claude Code session (with plugin loaded)        │
   │                                                  │
   │  user: "consult peers on src/foo.ts"             │
   │       │                                          │
   │       ▼                                          │
   │  skill activates → reads preflight.json          │
   │       │                                          │
   │       ▼                                          │
   │  cordy council review src/foo.ts                 │
   │    --panel codex,gemini,claude:sonnet,claude:opus│
   │    --chair codex --json                          │
   │       │                                          │
   │       ▼                                          │
   │  presents chair's verdict + minority opinions    │
   └─────────────────────────────────────────────────┘
```

The plugin owns nothing about agent orchestration — it's a thin adapter
that maps natural-language triggers to `cordy council` subcommands and
hands the user the result. All the actual peer-spawning, parallel I/O,
chair synthesis, chunking, error handling, and cleanup live in cordy
itself, so feature improvements in cordy ship to plugin users for free.

## Configuration

None required for v0.1.0. The plugin reads cordy's own driver probes
on every session start — no plugin-side config to keep in sync.

Future versions may add `~/.config/claude-cordyceps/config.json` for
default panel preferences, chair preference, etc. For now, the skill
picks reasonable defaults from the available drivers.

## Limitations

- **Cordyceps is pre-1.0**, so cordy CLI surfaces may evolve. The
  plugin is pinned to a tested cordy range and warns on mismatch.
- **The driver probe runs `cordy --ephemeral drivers --json`** at every
  session start. That spins a transient daemon and probes each
  installed coding CLI; on a warm machine it's a few seconds, on a
  cold start with several drivers installed it can take longer. The
  hook timeout is 30s; if you hit it consistently, file an issue.
- **No telemetry**, no usage tracking, nothing leaves your machine
  except the actual prompts sent to whichever peer LLMs you've
  configured.

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for the dev loop (`--plugin-dir`,
`/reload-plugins`, schema validation).

Bug reports and feature requests welcome via
[GitHub Issues](https://github.com/ellyseum/claude-cordyceps/issues).

## License

MIT — see [`LICENSE`](LICENSE).

Built by [Ellyseum](https://github.com/ellyseum).
