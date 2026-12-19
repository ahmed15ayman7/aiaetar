#!/usr/bin/env bash
# The end-to-end stack: a real API on a real Postgres, the admin and the public site, all on this machine.
#
# Nothing here points at production. Every URL is localhost, the database is a throwaway one created on every start,
# and the API runs in Development so its own DatabaseInitializer migrates and seeds it (MockDataSeeder).
#
#   scripts/e2e-stack.sh start   # (re)create the database and start api, admin and web
#   scripts/e2e-stack.sh stop    # stop the three processes
#   scripts/e2e-stack.sh status  # what is up
#
# Redis is not needed: the API runs with Redis:UseInMemory=true, the same swap the backend integration tests make.
set -euo pipefail

ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
RUN_DIR=${E2E_RUN_DIR:-/tmp/aiaetar-e2e}
DB=${E2E_DB:-aiaetar_e2e}
WEB_DB=${E2E_WEB_DB:-aiaetar_e2e_web}
TEST_DB=${E2E_TEST_DB:-aiaetar_e2e_test}
PGHOST=${PGHOST:-127.0.0.1}
PGPORT=${PGPORT:-5432}
PGUSER=${PGUSER:-aiaetar}
PGPASSWORD=${PGPASSWORD:-aiaetar_local_only}
export PGPASSWORD

# "prod" builds both apps and serves them with next start: a dev server compiles each route on first hit and can be
# killed for memory on a small machine, which is not a gate. E2E_MODE=dev runs next dev instead (faster to iterate).
MODE=${E2E_MODE:-prod}

API_PORT=${API_PORT:-5200}
ADMIN_PORT=${ADMIN_PORT:-3001}
WEB_PORT=${WEB_PORT:-3000}
API_URL="http://127.0.0.1:${API_PORT}"
ADMIN_URL="http://127.0.0.1:${ADMIN_PORT}"
WEB_URL="http://127.0.0.1:${WEB_PORT}"

DOTNET=${DOTNET:-$HOME/.dotnet/dotnet}
export DOTNET_ROOT=${DOTNET_ROOT:-$HOME/.dotnet}
export PATH="$HOME/.dotnet:$HOME/.dotnet/tools:$PATH"
# The Playwright Chromium is the only browser on a machine without Chrome; the certificate PDF renderer uses it.
CHROME=${CHROME:-$(ls -d "$HOME"/.cache/ms-playwright/chromium-*/chrome-linux*/chrome 2>/dev/null | head -1)}

log() { printf '%s %s\n' "$(date +%H:%M:%S)" "$*"; }

psql_admin() { psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d postgres -v ON_ERROR_STOP=1 "$@"; }

wait_for_http() {
  local url=$1 name=$2 tries=${3:-180}
  for ((i = 1; i <= tries; i++)); do
    if curl -fsS -o /dev/null --max-time 3 "$url"; then log "$name is up ($url)"; return 0; fi
    sleep 2
  done
  log "$name did not answer at $url"
  return 1
}

# The pid file holds the wrapper that was started, not the process that ends up holding the port: next forks its own
# server, and killing the wrapper leaves that server listening on the old build. A stop therefore frees the port too,
# which is the only thing that decides which build answers.
port_of() {
  case $1 in
    api) echo "$API_PORT" ;;
    admin) echo "$ADMIN_PORT" ;;
    web) echo "$WEB_PORT" ;;
  esac
}

kill_port() {
  local name=$1 port pid
  port=$(port_of "$name")
  pid=$(ss -ltnp 2>/dev/null | grep -E ":$port[[:space:]]" | sed -E 's/.*pid=([0-9]+).*/\1/' | head -1 || true)
  [[ -z $pid ]] && return 0
  kill -TERM "$pid" 2>/dev/null || true
  for _ in $(seq 1 20); do
    kill -0 "$pid" 2>/dev/null || break
    sleep 0.5
  done
  if kill -0 "$pid" 2>/dev/null; then kill -9 "$pid" 2>/dev/null || true; fi
  log "freed port $port ($name, $pid)"
}

stop_all() {
  for name in api admin web; do
    local pidfile="$RUN_DIR/$name.pid"
    if [[ -f $pidfile ]]; then
      local pid
      pid=$(cat "$pidfile")
      if kill -0 "$pid" 2>/dev/null; then
        kill -TERM -"$pid" 2>/dev/null || kill -TERM "$pid" 2>/dev/null || true
        log "stopped $name ($pid)"
      fi
      rm -f "$pidfile"
    fi
    kill_port "$name"
  done
}

start_api() {
  mkdir -p "$RUN_DIR/logs" "$RUN_DIR/storage" "$RUN_DIR/mail"
  log "recreating $DB and $WEB_DB"
  psql_admin -c "DROP DATABASE IF EXISTS $DB;" -c "CREATE DATABASE $DB;" >/dev/null
  psql_admin -c "DROP DATABASE IF EXISTS $WEB_DB;" -c "CREATE DATABASE $WEB_DB;" >/dev/null
  psql_admin -c "DROP DATABASE IF EXISTS $TEST_DB;" -c "CREATE DATABASE $TEST_DB;" >/dev/null

  # Loopback joins the trusted networks here only because this stack runs the site and the API on one machine: in
  # production the site's calls come from a container in the private networks, and here they come from 127.0.0.1. Without
  # it the API cannot tell one visitor from another and every visitor shares one rate-limit bucket.
  log "starting the API on $API_URL (Development, migrating and seeding $DB)"
  (
    cd "$ROOT/backend/Aiaetar.WebAPI"
    ASPNETCORE_ENVIRONMENT=Development \
    ASPNETCORE_URLS="$API_URL" \
    ConnectionStrings__AiaetarDB="Host=$PGHOST;Port=$PGPORT;Database=$DB;Username=$PGUSER;Password=$PGPASSWORD" \
    ConnectionStrings__AiaetarTestDB="Host=$PGHOST;Port=$PGPORT;Database=$TEST_DB;Username=$PGUSER;Password=$PGPASSWORD" \
    Redis__UseInMemory=true \
    Jwt__Key="e2e-signing-key-that-is-at-least-32-bytes-long" \
    Encryption__Keys__1="AQIDBAUGBwgJCgsMDQ4PEBESExQVFhcYGRobHB0eHyA=" \
    Encryption__HmacKey="ZWZnaGlqa2xtbm9wcXJzdHV2d3h5ent8fX5/gIGCg4Q=" \
    Storage__Provider=FileSystem \
    Storage__RootPath="$RUN_DIR/storage" \
    Email__Provider=Pickup \
    Email__PickupDirectory="$RUN_DIR/mail" \
    Pdf__ChromiumPath="$CHROME" \
    Urls__Site="$WEB_URL" \
    Urls__Admin="$ADMIN_URL" \
    Urls__Api="$API_URL" \
    Passkeys__ServerDomain=localhost \
    Passkeys__Origins__0="http://localhost:${ADMIN_PORT}" \
    ForwardedHeaders__KnownNetworks__0="10.0.0.0/8" \
    ForwardedHeaders__KnownNetworks__1="172.16.0.0/12" \
    ForwardedHeaders__KnownNetworks__2="192.168.0.0/16" \
    ForwardedHeaders__KnownNetworks__3="127.0.0.1/32" \
    RateLimiting__AuthPermitLimit=1000 \
    RateLimiting__GeneralPermitLimit=1000 \
    setsid nohup "$DOTNET" run --no-launch-profile --project Aiaetar.WebAPI.csproj \
      >"$RUN_DIR/logs/api.log" 2>&1 &
    echo $! >"$RUN_DIR/api.pid"
  )
  wait_for_http "$API_URL/health/live" api 240 || { tail -40 "$RUN_DIR/logs/api.log"; return 1; }
}

# The site's own database. The web app no longer carries Prisma, so the schema it used to push is applied as SQL:
# the same Media table, plus the three rows the gallery needs. One of those pairs shares a createdAt so the endpoint's
# id tiebreak is exercised rather than assumed.
start_web_db() {
  log "creating the site's media table in $WEB_DB"
  psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d "$WEB_DB" -v ON_ERROR_STOP=1 -q -f "$ROOT/scripts/web-media.sql" \
    >"$RUN_DIR/logs/web-db.log" 2>&1 || { tail -20 "$RUN_DIR/logs/web-db.log"; return 1; }
}

build_frontends() {
  if [[ $MODE != prod ]]; then return 0; fi
  # One at a time: two Next builds at once is more memory than a small machine has.
  log "building admin"
  (cd "$ROOT/admin" && BACKEND_URL="$API_URL" NODE_OPTIONS=--max-old-space-size=1200 npm run build >"$RUN_DIR/logs/admin-build.log" 2>&1) \
    || { tail -30 "$RUN_DIR/logs/admin-build.log"; return 1; }
  log "building web"
  (cd "$ROOT/web" && BACKEND_URL="$API_URL" DATABASE_URL="postgresql://$PGUSER:$PGPASSWORD@$PGHOST:$PGPORT/$WEB_DB" \
      DIRECT_URL="postgresql://$PGUSER:$PGPASSWORD@$PGHOST:$PGPORT/$WEB_DB" NODE_OPTIONS=--max-old-space-size=1200 npm run build >"$RUN_DIR/logs/web-build.log" 2>&1) \
    || { tail -30 "$RUN_DIR/logs/web-build.log"; return 1; }
}

start_frontends() {
  local command=dev
  [[ $MODE == prod ]] && command=start

  # Both servers are capped: on a 2 GB machine two uncapped Next servers plus Chromium are more than there is, and a
  # gate that fails for want of memory is a gate people stop reading.
  export NODE_OPTIONS="--max-old-space-size=512"
  log "starting admin on $ADMIN_URL (next $command)"
  (
    cd "$ROOT/admin"
    BACKEND_URL="$API_URL" ADMIN_URL="$ADMIN_URL" PORT="$ADMIN_PORT" \
      setsid nohup node node_modules/next/dist/bin/next "$command" -p "$ADMIN_PORT" >"$RUN_DIR/logs/admin.log" 2>&1 &
    echo $! >"$RUN_DIR/admin.pid"
  )
  log "starting web on $WEB_URL (next $command)"
  (
    cd "$ROOT/web"
    BACKEND_URL="$API_URL" DATABASE_URL="postgresql://$PGUSER:$PGPASSWORD@$PGHOST:$PGPORT/$WEB_DB" PORT="$WEB_PORT" \
      setsid nohup node node_modules/next/dist/bin/next "$command" -p "$WEB_PORT" >"$RUN_DIR/logs/web.log" 2>&1 &
    echo $! >"$RUN_DIR/web.pid"
  )
  wait_for_http "$ADMIN_URL/login" admin 240 || { tail -40 "$RUN_DIR/logs/admin.log"; return 1; }
  wait_for_http "$WEB_URL/" web 240 || { tail -40 "$RUN_DIR/logs/web.log"; return 1; }
}

case "${1:-start}" in
  start)
    mkdir -p "$RUN_DIR"
    stop_all
    # Build servers and leftover browsers hold hundreds of MB on a small machine; the stack needs it.
    "$DOTNET" build-server shutdown >/dev/null 2>&1 || true
    pkill -f "chrome-linux64/chrome" 2>/dev/null || true
    start_api
    start_web_db
    build_frontends
    start_frontends
    log "stack ready: api $API_URL, admin $ADMIN_URL, web $WEB_URL (logs in $RUN_DIR/logs)"
    ;;
  stop)
    stop_all
    ;;
  status)
    for name in api admin web; do
      pidfile="$RUN_DIR/$name.pid"
      port=$(port_of "$name")
      listening=$(ss -ltnp 2>/dev/null | grep -E ":$port[[:space:]]" | sed -E 's/.*pid=([0-9]+).*/\1/' | head -1 || true)
      if [[ -n $listening ]]; then echo "$name up (pid $listening on $port)"; else echo "$name down"; fi
    done
    ;;
  *)
    echo "usage: $0 {start|stop|status}" >&2
    exit 2
    ;;
esac
