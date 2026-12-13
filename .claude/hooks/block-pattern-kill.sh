#!/usr/bin/env bash
set -euo pipefail

command=$(jq -r '.tool_input.command // ""')

if printf '%s' "$command" | grep -Eq '(^|[;&|(]|\$\(|sudo|xargs)[[:space:]]*(pkill|killall)([[:space:]]|$)|pgrep[^;&]*\|[[:space:]]*xargs[[:space:]]+(-[^[:space:]]+[[:space:]]+)*kill|kill[^;&|]*\$\([[:space:]]*pgrep'; then
  cat >&2 <<'EOF'
Blocked: this kills processes by name pattern, which also matches the processes running you. In the software factory, `pkill -f vite` killed the agent's own harness and threw away its finished work.

Stop a process by the PID or background task you started it with. A dev server can stay running: the session that started you cleans it up.
EOF
  exit 2
fi
