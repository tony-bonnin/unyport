#!/bin/sh

set -eu

ROOT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
BINARY=${UNYPORT_DEPLOY_BINARY:-"$ROOT_DIR/dist/unyport"}
CONTAINER=${UNYPORT_DEPLOY_CONTAINER:-unyport}
ENABLED=${UNYPORT_DEPLOY_ENABLED:-0}
REMOTE_BINARY=${UNYPORT_DEPLOY_REMOTE_BINARY:-/usr/local/bin/unyport}

[ "$ENABLED" = 1 ] || { echo '[unyport-deploy] deployment disabled'; exit 0; }
[ "$CONTAINER" = unyport ] || { echo "[unyport-deploy] refused container: $CONTAINER" >&2; exit 1; }
[ -f "$BINARY" ] || { echo "[unyport-deploy] missing binary: $BINARY" >&2; exit 1; }
exec "$ROOT_DIR/../watchers/deploy-alpine-app.sh" "$CONTAINER" "$BINARY"
