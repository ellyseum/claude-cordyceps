#!/usr/bin/env node
/**
 * claude-cordyceps preflight — runs on Claude Code SessionStart.
 *
 * Detects the `cordy` CLI, asks it which drivers are usable, and emits a
 * SessionStart hook payload so the host Claude Code session knows which
 * peer LLMs are reachable for the `cordy` skill.
 *
 * Cross-platform Node ESM. No third-party deps. Always exits 0 — a
 * non-zero exit on a SessionStart hook just produces noisy logs without
 * blocking startup, but exit 0 keeps the log clean and is the
 * conventional choice.
 */

import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";

const NPM_INSTALL = "npm i -g @ellyseum/cordyceps";
const TESTED_RANGE = "^0.5.3"; // 0.5.3+ defaults Claude reviewers to exec mode (PTY parse-failed in council)

/**
 * Resolve the directory to write preflight.json into.
 *   1. ${CLAUDE_PLUGIN_DATA} when Claude Code sets it for this plugin
 *      (the canonical, persistent state dir).
 *   2. ${XDG_CACHE_HOME}/claude-cordyceps   (fallback for older Claude Code
 *      versions or non-plugin invocations).
 *   3. ~/.cache/claude-cordyceps             (final fallback on POSIX).
 *
 * The skill is documented to read from this same priority order.
 */
function statusDir() {
  if (process.env.CLAUDE_PLUGIN_DATA) return process.env.CLAUDE_PLUGIN_DATA;
  if (process.env.XDG_CACHE_HOME) return join(process.env.XDG_CACHE_HOME, "claude-cordyceps");
  return join(homedir(), ".cache", "claude-cordyceps");
}

function emit(additionalContext) {
  // Single-line JSON; Claude Code parses stdout as the hook payload.
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "SessionStart",
        additionalContext,
      },
    }),
  );
  process.stdout.write("\n");
}

function silent() {
  // Emit nothing — happy path stays quiet to avoid token noise per session.
  // (The skill body still reads preflight.json from disk when activated.)
}

function writeStatus(status) {
  const dir = statusDir();
  try {
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "preflight.json"), JSON.stringify(status, null, 2));
    return { ok: true, path: join(dir, "preflight.json") };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

// Windows ships npm globals as `cordy.cmd` / `cordy.ps1`. spawnSync without
// `shell: true` won't resolve those PATH extensions on Windows, so we set
// shell:true on win32 only — leaving POSIX behavior unchanged.
const SPAWN_OPTS = {
  encoding: "utf8",
  shell: process.platform === "win32",
};

function probeCordy() {
  // Try `cordy --version` first (cordy >= 0.5.1). Fall back to `cordy help`
  // for existence detection on older builds, then extract version from
  // `cordy doctor`'s output. Both paths handle ENOENT vs exec errors.
  const v = spawnSync("cordy", ["--version"], { ...SPAWN_OPTS, timeout: 4000 });
  if (v.error?.code === "ENOENT") return { installed: false };
  if (v.status === 0) {
    const m = (v.stdout || "").match(/(\d+\.\d+\.\d+)/);
    return { installed: true, version: m ? m[1] : "unknown" };
  }

  // Older cordy (< 0.5.1) — `--version` exits non-zero with "Unknown command".
  // Probe with `cordy help`, then dig version out of `cordy doctor` output.
  const r = spawnSync("cordy", ["help"], { ...SPAWN_OPTS, timeout: 4000 });
  if (r.error) {
    if (r.error.code === "ENOENT") return { installed: false };
    return { installed: true, version: "unknown", execError: `${r.error.code}: ${r.error.message}` };
  }
  let version = "unknown";
  const d = spawnSync("cordy", ["doctor"], { ...SPAWN_OPTS, timeout: 4000 });
  if (d.status === 0) {
    const m = (d.stdout || "").match(/Health:\s*[^\n]*?(\d+\.\d+\.\d+)/);
    if (m) version = m[1];
  }
  return { installed: true, version };
}

function probeDrivers() {
  // Use cordy's own probe — version-aware, auth-aware, server-reachability-
  // aware. Don't re-implement with `command -v`.
  // --ephemeral keeps this side-effect-free even if no daemon is running.
  const r = spawnSync(
    "cordy",
    ["--ephemeral", "drivers", "--json"],
    { ...SPAWN_OPTS, timeout: 12000 },
  );
  if (r.error || r.status !== 0) {
    return { ok: false, error: (r.stderr || r.error?.message || "unknown").trim() };
  }
  try {
    const drivers = JSON.parse(r.stdout);
    return {
      ok: true,
      drivers: drivers.map((d) => ({
        id: d.id,
        version: d.version,
        modes: d.modes,
        available: d.probe?.available === true,
        compat: d.probe?.compat,
        warnings: d.probe?.warnings ?? [],
      })),
    };
  } catch (err) {
    return { ok: false, error: `failed to parse cordy drivers --json: ${err.message}` };
  }
}

function main() {
  const cordy = probeCordy();
  const status = {
    schemaVersion: 1,
    ts: new Date().toISOString(),
    testedRange: TESTED_RANGE,
    cordy,
    drivers: [],
  };

  if (!cordy.installed) {
    status.drivers = [];
    const w = writeStatus(status);
    const tail = w.ok ? "" : `\n(Note: preflight cache write failed: ${w.error})`;
    emit(
      `claude-cordyceps: \`cordy\` binary not on PATH. Cross-model consultation is unavailable until the user installs it.\n\n` +
        `Install (do NOT run without permission): \`${NPM_INSTALL}\`\n\n` +
        `If the user invokes the \`cordy\` skill ("consult peers", "spawn council", "/cordy ..."), tell them cordy is missing and ask permission before running the install command.${tail}`,
    );
    return;
  }

  if (cordy.execError) {
    // Binary present but can't be executed (EACCES, EPERM, etc.).
    status.drivers = [];
    writeStatus(status);
    emit(
      `claude-cordyceps: \`cordy\` is installed but couldn't be executed (${cordy.execError}). ` +
        `Check file permissions or the user's shell/exec policy. The cordy skill won't work until this is resolved.`,
    );
    return;
  }

  const probe = probeDrivers();
  if (!probe.ok) {
    status.driverProbeError = probe.error;
    writeStatus(status);
    emit(
      `claude-cordyceps: cordy ${cordy.version} found but driver probe failed (${probe.error}). The \`cordy\` skill may not work until this is resolved.`,
    );
    return;
  }

  status.drivers = probe.drivers;
  const w = writeStatus(status);

  const available = probe.drivers.filter((d) => d.available);
  const labels = available.map((d) => d.id).join(", ") || "(none)";

  // If we couldn't write the status file, the skill won't have a cache to
  // consult — surface that as additionalContext so Claude can still operate.
  if (!w.ok) {
    emit(
      `claude-cordyceps: cordy ${cordy.version} ready, drivers: ${labels}. ` +
        `(Could not write preflight cache: ${w.error}. The \`cordy\` skill will need to re-probe at activation time.)`,
    );
    return;
  }
  // Quiet on the happy path: only emit when degraded. The skill reads
  // preflight.json directly when activated, so Claude doesn't need this
  // info every session.
  if (available.length === 0) {
    emit(
      `claude-cordyceps: cordy ${cordy.version} present but no drivers are available. Install at least one of: claude-code, codex, gemini, ollama. See README for per-driver setup.`,
    );
    return;
  }
  if (available.length < 2) {
    emit(
      `claude-cordyceps: cordy ${cordy.version} ready. Only one driver available (${labels}); cross-model consultation works best with cross-family panels — consider installing one of codex / gemini / ollama for diversity.`,
    );
    return;
  }
  silent();
}

try {
  main();
} catch (err) {
  // Last-resort safety net — never block startup. Write an explicit
  // failure status so the skill doesn't read a stale-but-valid cache
  // from a previous successful run.
  try {
    writeStatus({
      schemaVersion: 1,
      ts: new Date().toISOString(),
      testedRange: TESTED_RANGE,
      cordy: { installed: false },
      drivers: [],
      preflightError: err.message,
    });
  } catch { /* ignore */ }
  emit(`claude-cordyceps: preflight error: ${err.message}`);
}
process.exit(0);
