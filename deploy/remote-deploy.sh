#!/bin/sh
set -eu

deploy_path=${DEPLOY_PATH:?DEPLOY_PATH is required}
version=${VERSION:?VERSION is required}
staged_compose=${COMPOSE_FILE:?COMPOSE_FILE is required}

case "$deploy_path" in
  /*) ;;
  *) echo "DEPLOY_PATH must be absolute: $deploy_path" >&2; exit 1 ;;
esac

case "$version" in
  v[0-9]*.[0-9]*.[0-9]*) ;;
  *) echo "Unexpected release version: $version" >&2; exit 1 ;;
esac

active_compose="$deploy_path/compose.yaml"
previous_compose="$deploy_path/compose.yaml.previous"
lock_dir="$deploy_path/.deploy.lock"
previous_exists=false

mkdir -p "$deploy_path"
if ! mkdir "$lock_dir" 2>/dev/null; then
  echo "Another deployment is already running in $deploy_path" >&2
  exit 1
fi

cleanup() {
  rm -f "$staged_compose"
  rmdir "$lock_dir" 2>/dev/null || true
}
trap cleanup EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM

if [ ! -s "$staged_compose" ]; then
  echo "Missing staged Compose file: $staged_compose" >&2
  exit 1
fi

compose() {
  file=$1
  shift
  docker compose --project-directory "$deploy_path" -f "$file" "$@"
}

echo "Validating Compose configuration"
compose "$staged_compose" config -q

echo "Pulling the immutable release image"
compose "$staged_compose" pull

if [ -f "$active_compose" ]; then
  cp -p "$active_compose" "$previous_compose"
  previous_exists=true
fi
cp -p "$staged_compose" "$active_compose"

rollback() {
  echo "Deployment failed; restoring the previous Compose file" >&2
  if [ "$previous_exists" = true ]; then
    cp -p "$previous_compose" "$active_compose"
    compose "$active_compose" pull || true
    compose "$active_compose" up -d --wait --wait-timeout 90 || true
  else
    compose "$active_compose" down || true
    rm -f "$active_compose"
  fi
}

echo "Starting $version"
if ! compose "$active_compose" up -d --wait --wait-timeout 90; then
  rollback
  exit 1
fi

game_port=18276
if [ -f "$deploy_path/.env" ]; then
  configured_port=$(sed -n 's/^[[:space:]]*GAME_PORT[[:space:]]*=[[:space:]]*//p' "$deploy_path/.env" | tail -n 1 || true)
  configured_port=$(printf '%s' "$configured_port" | tr -d '\r' | sed "s/^[\"']//;s/[\"']$//")
  if [ -n "$configured_port" ]; then
    game_port=$configured_port
  fi
fi

health_url="http://127.0.0.1:$game_port/healthz"
health_ok=false
attempt=1
while [ "$attempt" -le 30 ]; do
  health_body=$(curl -fsS --max-time 5 "$health_url" 2>/dev/null || true)
  case "$health_body" in
    *'"status":"ok"'*|*'"status": "ok"'*)
      case "$health_body" in
        *"\"version\":\"$version\""*|*"\"version\": \"$version\""*)
          health_ok=true
          ;;
      esac
      ;;
  esac
  if [ "$health_ok" = true ]; then
    break
  fi
  sleep 2
  attempt=$((attempt + 1))
done

if [ "$health_ok" != true ]; then
  echo "Health check did not report $version at $health_url" >&2
  rollback
  exit 1
fi

echo "Deployed $version successfully"
