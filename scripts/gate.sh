#!/usr/bin/env bash
# The gate: one command that says whether a change may be merged.
#
# It runs everything that has to be green before main moves:
#   1. the backend's unit and integration tests (SQLite in memory: no database needed)
#   2. the dashboard's typecheck, lint and unit tests
#   3. the public site's typecheck, lint and unit tests
#   4. the end-to-end suite against a real stack: a real API on a throwaway Postgres, the dashboard and the public
#      site on production builds, both seeded by MockDataSeeder
#
# Every step runs even when an earlier one failed, so one run tells you everything that is broken, and the exit code
# is non-zero if any of them failed. Logs land in $GATE_LOGS (default /tmp/aiaetar-gate).
#
#   scripts/gate.sh              # the whole gate
#   scripts/gate.sh e2e          # one step: backend | admin | web | e2e
#
# The end-to-end step starts the stack itself (scripts/e2e-stack.sh start, which recreates the database) and stops it
# afterwards unless GATE_KEEP_STACK=1.
set -uo pipefail

ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
LOGS=${GATE_LOGS:-/tmp/aiaetar-gate}
DOTNET=${DOTNET:-$HOME/.dotnet/dotnet}
export DOTNET_ROOT=${DOTNET_ROOT:-$HOME/.dotnet}
export PATH="$HOME/.dotnet:$HOME/.dotnet/tools:$PATH"
mkdir -p "$LOGS"

FAILED=()
PASSED=()

# run <name> <command...>: run one step, keep its log, and record whether it passed.
run() {
  local name=$1; shift
  printf '\n=== %s (%s MB available)\n' "$name" "$(free -m | awk '/^Mem:/ {print $7}')"
  local started=$SECONDS
  if "$@" >"$LOGS/$name.log" 2>&1; then
    PASSED+=("$name ($((SECONDS - started))s)")
    printf '    passed in %ss\n' "$((SECONDS - started))"
  else
    FAILED+=("$name")
    printf '    FAILED after %ss; the end of %s:\n\n' "$((SECONDS - started))" "$LOGS/$name.log"
    tail -30 "$LOGS/$name.log" | sed 's/^/    /'
  fi
}

# The stack is stopped before the backend's tests: on a 2 GB machine a running API, both Next servers and the test
# host together get the test host killed (exit 137) after every test has already passed, which reads as a failure.
# The stack's database. A sandbox restart stops Postgres, and the stack then dies with "connection refused" in the
# e2e step, so the gate starts it when it is not listening rather than failing for a reason nobody asked about.
ensure_postgres() {
  pg_isready -h 127.0.0.1 -p 5432 >/dev/null 2>&1 && return 0
  local ctl
  ctl=$(command -v pg_ctl || true)
  [[ -z $ctl ]] && ctl=$(ls "$HOME"/pg/usr/lib/postgresql/*/bin/pg_ctl 2>/dev/null | head -1)
  [[ -z $ctl ]] && { printf '    no pg_ctl found; start Postgres yourself\n'; return 1; }
  printf '    starting Postgres (%s)\n' "$ctl"
  "$ctl" -D "$HOME/pgdata" -o "-p 5432 -k /tmp -c listen_addresses=127.0.0.1" -l "$HOME/pg.log" start >/dev/null 2>&1 || true
  for _ in $(seq 1 30); do pg_isready -h 127.0.0.1 -p 5432 >/dev/null 2>&1 && return 0; sleep 1; done
  printf '    Postgres did not answer on 127.0.0.1:5432\n'
  return 1
}

backend() {
  (cd "$ROOT" && bash scripts/e2e-stack.sh stop) >/dev/null 2>&1 || true
  # The test run's status is the step's status. The shutdown below always succeeds, so returning it instead would
  # report a failing suite as a passing step.
  local status=0
  # Build, drop the compiler server, then test with --no-build. A single `dotnet test` keeps its compiler server alive
  # for the whole run: at 345 tests on a 2 GB machine that is the difference between finishing and being OOM-killed
  # (exit 137, ~1.3 GB resident) partway through. Shutting the server down between the two halves returns the few
  # hundred MB it holds, so the gate completes unattended instead of needing a hand-run workaround.
  (cd "$ROOT/backend" && "$DOTNET" build Aiaetar.WebAPI.Tests/Aiaetar.WebAPI.Tests.csproj --nologo -v q) || status=$?
  "$DOTNET" build-server shutdown >/dev/null 2>&1 || true
  if [[ "$status" -eq 0 ]]; then
    (cd "$ROOT/backend" && "$DOTNET" test Aiaetar.WebAPI.Tests/Aiaetar.WebAPI.Tests.csproj --nologo -v q --no-build) || status=$?
    "$DOTNET" build-server shutdown >/dev/null 2>&1 || true
  fi
  return "$status"
}
admin() { (cd "$ROOT/admin" && npm run --silent typecheck && npm run --silent lint && npm run --silent test); }
web() { (cd "$ROOT/web" && npm run --silent typecheck && npm run --silent lint && npm run --silent test); }
e2e() {
  ensure_postgres || return 1
  (cd "$ROOT" && E2E_MODE=prod bash scripts/e2e-stack.sh start) || return 1
  local status=0
  (cd "$ROOT/e2e" && npx playwright test) || status=1
  [[ ${GATE_KEEP_STACK:-0} == 1 ]] || (cd "$ROOT" && bash scripts/e2e-stack.sh stop) >/dev/null 2>&1
  return $status
}

STEP=${1:-all}
case "$STEP" in
  backend) run backend backend ;;
  admin) run admin admin ;;
  web) run web web ;;
  e2e) run e2e e2e ;;
  all)
    run backend backend
    run admin admin
    run web web
    run e2e e2e
    ;;
  *) echo "usage: $0 [backend|admin|web|e2e]" >&2; exit 2 ;;
esac

printf '\n=== gate\n'
for step in "${PASSED[@]}"; do printf '    ok   %s\n' "$step"; done
for step in "${FAILED[@]}"; do printf '    FAIL %s\n' "$step"; done
if [[ ${#FAILED[@]} -gt 0 ]]; then
  printf '\n%d step(s) failed. Logs in %s.\n' "${#FAILED[@]}" "$LOGS"
  exit 1
fi
printf '\nAll steps passed.\n'
