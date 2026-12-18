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

  # The test run's status is the step's status. Every command below is checked, and the step fails if any of them does.
  local status=0
  local project=Aiaetar.WebAPI.Tests/Aiaetar.WebAPI.Tests.csproj

  # Build, drop the compiler server, then test with --no-build. A single `dotnet test` keeps its compiler server alive
  # for the whole run, and on a 2 GB machine that is the difference between finishing and being OOM-killed (exit 137).
  (cd "$ROOT/backend" && "$DOTNET" build "$project" --nologo -v q) || status=$?
  "$DOTNET" build-server shutdown >/dev/null 2>&1 || true
  [[ "$status" -eq 0 ]] || return "$status"

  # One process cannot hold the whole suite on this box any more: at 370 tests it is killed partway through whatever
  # the build servers do. The suite is therefore run as several passes over disjoint groups of test classes, each
  # small enough to fit. The groups are built from the runner's own discovery, not from a list kept here, so a new
  # test class joins a pass automatically and nothing is left out.
  local list expected classes
  list=$( (cd "$ROOT/backend" && "$DOTNET" test "$project" --nologo --no-build --list-tests 2>/dev/null) )
  expected=$(printf '%s\n' "$list" | grep -c '^  Aiaetar\.')
  classes=$(printf '%s\n' "$list" | sed -n 's/^\(  \)\(Aiaetar\.[A-Za-z0-9_.]*\).*/\2/p' | sed 's/(.*//' | sed 's/\.[^.]*$//' | sort | uniq -c | awk '{print $2" "$1}')
  if [[ -z "$classes" ]]; then
    printf '    the test runner listed no tests; refusing to report a pass\n'
    return 1
  fi

  # The split follows what has been measured on this box: the unit and architecture classes together fit in one
  # process (135 of them ran to completion), while the integration classes, each of which starts its own web host,
  # do not fit together (225 of them were killed partway through). So the classes that are not integration tests form
  # one pass, and the integration classes are split into GATE_BACKEND_INTEGRATION_PASSES passes of their own.
  # Both groups are built from the runner's own discovery, so a new class joins a pass automatically.
  local integ=${GATE_BACKEND_INTEGRATION_PASSES:-2}
  local filters
  filters=$(printf '%s\n' "$classes" | awk -v integ="$integ" '
    { cls[NR]=$1; n[NR]=$2; if ($1 ~ /\.Integration\./) gi[++ni]=NR; else bi[++nb]=NR }
    END {
      f=""; load=0;
      for (i=1; i<=nb; i++) { f=(f=="" ? "FullyQualifiedName~" cls[bi[i]] : f "|FullyQualifiedName~" cls[bi[i]]); load+=n[bi[i]] }
      if (f != "") printf "1\t%s\t%d\n", f, load;
      # biggest integration class first, each going to the pass carrying the least so far
      for (i=1; i<=ni; i++) for (j=i+1; j<=ni; j++) if (n[gi[j]] > n[gi[i]]) { t=gi[i]; gi[i]=gi[j]; gi[j]=t }
      for (p=1; p<=integ; p++) { iload[p]=0; ifilt[p]="" }
      for (i=1; i<=ni; i++) {
        best=1;
        for (p=2; p<=integ; p++) if (iload[p] < iload[best]) best=p;
        iload[best]+=n[gi[i]];
        ifilt[best]=(ifilt[best]=="" ? "FullyQualifiedName~" cls[gi[i]] : ifilt[best] "|FullyQualifiedName~" cls[gi[i]]);
      }
      for (p=1; p<=integ; p++) if (ifilt[p] != "") printf "%d\t%s\t%d\n", p+1, ifilt[p], iload[p];
    }')
  local total_passes
  total_passes=$(printf '%s\n' "$filters" | grep -c . || true)

  local ran=0 pass filter planned log
  while IFS=$'\t' read -r pass filter planned; do
    [[ -z "$pass" ]] && continue
    log="$LOGS/backend-pass-$pass.log"
    printf '    pass %s of %s: about %s tests\n' "$pass" "$total_passes" "$planned"
    local started=$SECONDS
    if (cd "$ROOT/backend" && "$DOTNET" test "$project" --nologo -v q --no-build --filter "$filter") >"$log" 2>&1; then
      printf '    pass %s passed in %ss\n' "$pass" "$((SECONDS - started))"
    else
      status=1
      printf '    pass %s FAILED after %ss; the end of %s:\n\n' "$pass" "$((SECONDS - started))" "$log"
      tail -30 "$log" | sed 's/^/    /'
    fi
    local pass_total
    pass_total=$(sed -n 's/^  total: \([0-9]*\).*/\1/p' "$log" | head -1)
    ran=$((ran + ${pass_total:-0}))
    "$DOTNET" build-server shutdown >/dev/null 2>&1 || true
  done <<< "$filters"

  # Nothing is allowed to fall between the passes: what ran has to be exactly what the runner discovered.
  if [[ "$ran" -ne "$expected" ]]; then
    printf '    the passes ran %s tests but the runner discovered %s: a test fell outside every pass\n' "$ran" "$expected"
    status=1
  else
    printf '    all %s tests ran across %s passes\n' "$ran" "$total_passes"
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
