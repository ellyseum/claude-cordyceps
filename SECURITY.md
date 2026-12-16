# Security

## Reporting a vulnerability

Report vulnerabilities privately through this repository's Security tab
("Report a vulnerability"), not through a public issue. Response within a few business days.

## Supported versions

Pre-1.0 — only the latest minor on the `0.x` line is supported. Once
`1.0.0` ships, the support window will broaden.

## Threat model

`claude-cordyceps` is a thin Claude Code plugin. It does **not** ship
its own subprocess-spawning or network logic. Everything that involves
subprocess execution or network I/O is handled by the
[`@ellyseum/cordyceps`](https://github.com/ellyseum/cordyceps)
package the plugin invokes.

The plugin's own attack surface is small:

- `bin/preflight.mjs` — runs at SessionStart. Reads stdin? No.
  Network? No. Spawns `cordy` (a binary the user has explicitly
  installed). Writes one JSON file under `${CLAUDE_PLUGIN_DATA}`.
- `skills/cordy/SKILL.md` — instructs Claude to run `cordy council …`
  via the host Bash tool. Subprocess spawning happens inside cordy,
  which is responsible for its own input validation and arg quoting.

For cordy's threat model see
[its SECURITY.md](https://github.com/ellyseum/cordyceps/blob/main/SECURITY.md).
The plugin inherits the relevant bullets — most importantly: **the cordy
daemon's bearer token is shell-execution-equivalent**. Treat it like an
SSH key, don't share `~/.cordyceps/instances/`.
