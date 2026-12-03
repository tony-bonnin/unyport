#!/bin/sh

set -eu

ROOT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
ENV_FILE=${UNYPORT_GIT_SYNC_ENV:-"$ROOT_DIR/unyport-git-sync.env"}
VERSION_SCRIPT=${VERSION_SCRIPT:-"$ROOT_DIR/scripts/unyport-version.sh"}
VERSION_FILE=${UNYPORT_VERSION_FILE:-"$ROOT_DIR/unyport/backend/config/version.go"}

UNYPORT_GIT_SYNC_ENABLED=${UNYPORT_GIT_SYNC_ENABLED:-0}
UNYPORT_GIT_SYNC_PUSH=${UNYPORT_GIT_SYNC_PUSH:-1}
UNYPORT_GIT_BRANCH=${UNYPORT_GIT_BRANCH:-master}
UNYPORT_GIT_RELEASE_KIND=${UNYPORT_GIT_RELEASE_KIND:-auto}
UNYPORT_GIT_RELEASE_VERSION=${UNYPORT_GIT_RELEASE_VERSION:-}
UNYPORT_GIT_AUTO_BUMP=${UNYPORT_GIT_AUTO_BUMP:-0}
UNYPORT_GIT_PREPARED_VERSION=${UNYPORT_GIT_PREPARED_VERSION:-0}
UNYPORT_GIT_RELEASE_PUSH_TAGS=${UNYPORT_GIT_RELEASE_PUSH_TAGS:-1}
UNYPORT_GIT_AUTO_RELEASE=${UNYPORT_GIT_AUTO_RELEASE:-1}
UNYPORT_GIT_REQUIRE_BUILD=${UNYPORT_GIT_REQUIRE_BUILD:-1}
UNYPORT_GIT_BUILD_VERIFIED=${UNYPORT_GIT_BUILD_VERIFIED:-0}
GH_TOKEN_FILE=${GH_TOKEN_FILE:-${GITHUB_TOKEN_FILE:-}}
CB_TOKEN_FILE=${CB_TOKEN_FILE:-${CODEBERG_TOKEN_FILE:-}}
GITHUB_REPO=${GITHUB_REPO:-tony-bonnin/unyport}
CODEBERG_REPO=${CODEBERG_REPO:-tony-bonnin/unyport}
GIT_TERMINAL_PROMPT=0
GIT_ASKPASS=/bin/false
export GIT_TERMINAL_PROMPT GIT_ASKPASS

log() { printf '[unyport-git] %s\n' "$*"; }

safe_remote_url() {
  git -C "$ROOT_DIR" remote get-url origin 2>/dev/null \
    | sed -E 's#(https?://)[^/@]+@#\1***@#'
}

load_env() {
  if [ -f "$ENV_FILE" ]; then
    set -a
    # shellcheck disable=SC1090
    . "$ENV_FILE"
    set +a
  fi
}

auth_header() {
  token_file=$1
  username=$2
  [ -f "$token_file" ] || return 0
  token=$(tr -d '\r\n' < "$token_file")
  [ -n "$token" ] || return 0
  printf '%s' "$username:$token" | base64 | tr -d '\n'
  printf '\n'
}

git_auth() {
  token_file=$1
  username=$2
  shift 2
  header=$(auth_header "$token_file" "$username" || true)
  if [ -n "$header" ]; then
    git -C "$ROOT_DIR" -c credential.helper= -c core.askPass=/bin/false -c "http.extraHeader=Authorization: Basic $header" "$@"
  else
    git -C "$ROOT_DIR" -c credential.helper= -c core.askPass=/bin/false "$@"
  fi
}

push_all() {
  ref=$1
  git_auth "$GH_TOKEN_FILE" x-access-token push "https://github.com/$GITHUB_REPO.git" "$ref"
  git_auth "$CB_TOKEN_FILE" tony-bonnin push "https://codeberg.org/$CODEBERG_REPO.git" "$ref"
}

release_kind_rank() {
  case "$1" in
    fix) printf '1\n' ;;
    minor) printf '2\n' ;;
    major) printf '3\n' ;;
    *) printf '0\n' ;;
  esac
}

max_kind() {
  if [ "$(release_kind_rank "$2")" -gt "$(release_kind_rank "$1")" ]; then
    printf '%s\n' "$2"
  else
    printf '%s\n' "$1"
  fi
}

detect_release_kind() {
  case "$UNYPORT_GIT_RELEASE_KIND" in
    fix|minor|major) printf '%s\n' "$UNYPORT_GIT_RELEASE_KIND"; return 0 ;;
    auto|'') ;;
    *) log "release kind invalide: $UNYPORT_GIT_RELEASE_KIND"; return 1 ;;
  esac

  kind=fix
  changes=$(git -C "$ROOT_DIR" diff --cached --name-status)
  [ -n "$changes" ] || { printf 'fix\n'; return 0; }

  OLDIFS=$IFS
  IFS='
'
  for line in $changes; do
    IFS='	'
    set -- $line
    IFS=$OLDIFS
    path=${2:-}
    case "$1" in R*|C*) path=${3:-$path} ;; esac
    case "$path" in
      unyport/backend/go.mod|unyport/backend/go.sum|unyport/backend/cmd/*|unyport/backend/server/*|unyport/backend/auth/*|unyport/backend/middleware/*|unyport/backend/sse/*|docker-compose.yml|scripts/*)
        kind=$(max_kind "$kind" minor)
        ;;
    esac
  done
  IFS=$OLDIFS
  printf '%s\n' "$kind"
}

release_version() {
  if [ -n "$UNYPORT_GIT_RELEASE_VERSION" ]; then
    printf '%s\n' "${UNYPORT_GIT_RELEASE_VERSION#v}"
  else
    "$VERSION_SCRIPT" current
  fi
}

format_change_list() {
  awk '
    BEGIN { labels["A"]="Added"; labels["M"]="Changed"; labels["D"]="Removed"; labels["R"]="Renamed"; labels["C"]="Copied" }
    NF {
      code=substr($1, 1, 1)
      label=(code in labels) ? labels[code] : "Changed"
      if (code == "R" || code == "C") printf "- %s `%s` -> `%s`\n", label, $2, $3
      else printf "- %s `%s`\n", label, $2
    }'
}

commit_body() {
  version=$(release_version)
  printf 'Automated UnyPort git sync.\n\n'
  printf 'Changes in UnyPort v%s:\n\n' "$version"
  git -C "$ROOT_DIR" diff --cached --name-status | format_change_list
  printf '\nStat:\n'
  git -C "$ROOT_DIR" diff --cached --stat || true
}

commit_and_push() {
  git -C "$ROOT_DIR" add -A
  if git -C "$ROOT_DIR" diff --cached --quiet; then
    log "aucune modification a commit"
  else
    kind=$(detect_release_kind)
    if [ -z "$UNYPORT_GIT_RELEASE_VERSION" ] && [ "$UNYPORT_GIT_AUTO_BUMP" = "1" ] && [ "$UNYPORT_GIT_PREPARED_VERSION" != "1" ]; then
      "$VERSION_SCRIPT" bump "$kind" >/dev/null
      git -C "$ROOT_DIR" add -A
    fi
    version=$(release_version)
    git -C "$ROOT_DIR" commit -m "unyport: ${kind} v${version}" -m "$(commit_body)"
  fi

  if [ "$UNYPORT_GIT_SYNC_PUSH" = "1" ]; then
    push_all "$UNYPORT_GIT_BRANCH"
  fi
}

prepare_version_for_build() {
  git -C "$ROOT_DIR" add -A
  git -C "$ROOT_DIR" diff --cached --quiet && { log "aucune modification a versionner"; return 0; }
  version_path=${VERSION_FILE#"$ROOT_DIR/"}
  if git -C "$ROOT_DIR" diff --cached --name-only | grep -Fx "$version_path" >/dev/null 2>&1; then
    log "version deja preparee: $(release_version)"
    return 0
  fi
  kind=$(detect_release_kind)
  "$VERSION_SCRIPT" bump "$kind" >/dev/null
  git -C "$ROOT_DIR" add "$version_path"
  log "version preparee: $(release_version) ($kind)"
}

create_release_tag() {
  version=$(release_version)
  tag="v$version"
  head=$(git -C "$ROOT_DIR" rev-parse HEAD)
  if git -C "$ROOT_DIR" rev-parse -q --verify "refs/tags/$tag" >/dev/null 2>&1; then
    target=$(git -C "$ROOT_DIR" rev-list -n 1 "$tag")
    [ "$target" = "$head" ] || { log "tag $tag existe deja sur un autre commit"; return 1; }
    log "tag $tag deja present"
  else
    git -C "$ROOT_DIR" tag -a "$tag" -m "unyport: release $tag"
    log "tag $tag cree"
  fi

  if [ "$UNYPORT_GIT_SYNC_PUSH" = "1" ] && [ "$UNYPORT_GIT_RELEASE_PUSH_TAGS" = "1" ]; then
    push_all "refs/tags/$tag"
  fi
}

head_change_notes() {
  version=$(release_version)
  printf 'Changes in UnyPort v%s:\n\n' "$version"
  git -C "$ROOT_DIR" show --format= --name-status HEAD | format_change_list
}

release_body() {
  head_change_notes
  printf '\n'
  printf 'Commit: %s\n' "$(git -C "$ROOT_DIR" rev-parse --short HEAD)"
}

upload_github_release_asset() {
  token=$1
  release_id=$2
  release_json=$3
  source_file=$4
  asset_name=$5

  [ -f "$source_file" ] || { log "asset absent: $source_file"; return 1; }
  existing_id=$(jq -r --arg name "$asset_name" '.assets[]? | select(.name == $name) | .id' "$release_json" | head -n 1)
  if [ -n "$existing_id" ]; then
    curl -fsS -X DELETE \
      -H "Authorization: Bearer $token" \
      -H "Accept: application/vnd.github+json" \
      -H "X-GitHub-Api-Version: 2022-11-28" \
      "https://api.github.com/repos/$GITHUB_REPO/releases/assets/$existing_id" >/dev/null
  fi

  curl -fsS -X POST \
    -H "Authorization: Bearer $token" \
    -H "Accept: application/vnd.github+json" \
    -H "Content-Type: application/octet-stream" \
    -H "X-GitHub-Api-Version: 2022-11-28" \
    --data-binary "@$source_file" \
    "https://uploads.github.com/repos/$GITHUB_REPO/releases/$release_id/assets?name=$asset_name" >/dev/null
  log "asset $asset_name publie"
}

publish_github_binary_assets() {
  token=$1
  release_id=$2
  release_json=$3
  binary="$ROOT_DIR/dist/unyport"
  checksum="${TMPDIR:-/tmp}/unyport-linux-amd64.sha256.$$"

  [ -x "$binary" ] || { log "binaire de release absent: $binary"; return 1; }
  binary_version=$("$binary" --version 2>/dev/null || true)
  [ "$binary_version" = "$(release_version)" ] || { log "le binaire ne correspond pas a la version $(release_version)"; return 1; }
  binary_sha=$(sha256sum "$binary" | awk '{print $1}')
  printf '%s  %s\n' "$binary_sha" "unyport-linux-amd64" > "$checksum"

  upload_github_release_asset "$token" "$release_id" "$release_json" "$binary" "unyport-linux-amd64"
  upload_github_release_asset "$token" "$release_id" "$release_json" "$checksum" "unyport-linux-amd64.sha256"
  rm -f "$checksum"
}

publish_github_release() {
  [ "$UNYPORT_GIT_AUTO_RELEASE" = "1" ] || { log "publication release desactivee"; return 0; }
  [ "$UNYPORT_GIT_SYNC_PUSH" = "1" ] || { log "push desactive: publication release ignoree"; return 0; }
  [ -f "$GH_TOKEN_FILE" ] || { log "token GitHub absent: publication release ignoree"; return 0; }
  command -v jq >/dev/null 2>&1 || { log "jq absent: publication release ignoree"; return 0; }

  token=$(tr -d '\r\n' < "$GH_TOKEN_FILE")
  [ -n "$token" ] || { log "token GitHub vide: publication release ignoree"; return 0; }

  version=$(release_version)
  tag="v$version"
  repo="tony-bonnin/unyport"
  api="https://api.github.com/repos/$repo/releases"
  body=$(release_body)
  tmp="${TMPDIR:-/tmp}/unyport-release.$$"

  status=$(curl -fsS -o "$tmp" -w '%{http_code}' \
    -H "Authorization: Bearer $token" \
    -H "Accept: application/vnd.github+json" \
    -H "X-GitHub-Api-Version: 2022-11-28" \
    "$api/tags/$tag" || true)

  payload=$(jq -n \
    --arg tag_name "$tag" \
    --arg name "UnyPort $tag" \
    --arg body "$body" \
    '{tag_name:$tag_name,name:$name,body:$body,draft:false,prerelease:false}')

  if [ "$status" = "200" ]; then
    release_id=$(jq -r '.id' "$tmp")
    curl -fsS -X PATCH \
      -H "Authorization: Bearer $token" \
      -H "Accept: application/vnd.github+json" \
      -H "X-GitHub-Api-Version: 2022-11-28" \
      "$api/$release_id" \
      -d "$payload" >/dev/null
    log "release $tag mise a jour"
  else
    curl -fsS -X POST \
      -H "Authorization: Bearer $token" \
      -H "Accept: application/vnd.github+json" \
      -H "X-GitHub-Api-Version: 2022-11-28" \
      "$api" \
      -d "$payload" > "$tmp"
    release_id=$(jq -r '.id' "$tmp")
    log "release $tag publiee"
  fi

  curl -fsS \
    -H "Authorization: Bearer $token" \
    -H "Accept: application/vnd.github+json" \
    -H "X-GitHub-Api-Version: 2022-11-28" \
    "$api/$release_id" > "$tmp"
  publish_github_binary_assets "$token" "$release_id" "$tmp"

  rm -f "$tmp"
}

run_sync() {
  load_env
  [ "$UNYPORT_GIT_SYNC_ENABLED" = "1" ] || { log "sync git desactive"; return 0; }
  if [ "$UNYPORT_GIT_REQUIRE_BUILD" = "1" ] && [ "$UNYPORT_GIT_BUILD_VERIFIED" != "1" ]; then
    log "build non verifiee: commit/push refuse"
    return 1
  fi
  git_auth "$GH_TOKEN_FILE" x-access-token fetch origin --prune >/dev/null 2>&1 || true
  commit_and_push
  create_release_tag
  publish_github_release
}

case "${1:-sync}" in
  sync|all) run_sync ;;
  prepare-version) load_env; prepare_version_for_build ;;
  release)
    load_env
    version=${2:-}
    [ -n "$version" ] || { echo "usage: $0 release <version>" >&2; exit 1; }
    UNYPORT_GIT_RELEASE_VERSION=${version#v}
    export UNYPORT_GIT_RELEASE_VERSION
    "$VERSION_SCRIPT" apply "$UNYPORT_GIT_RELEASE_VERSION"
    UNYPORT_GIT_SYNC_ENABLED=1
    export UNYPORT_GIT_SYNC_ENABLED
    run_sync
    ;;
  status)
    load_env
    printf 'enabled: %s\nbranch: %s\nversion: %s\nremote: %s\n' "$UNYPORT_GIT_SYNC_ENABLED" "$UNYPORT_GIT_BRANCH" "$("$VERSION_SCRIPT" current)" "$(safe_remote_url || true)"
    ;;
  *) echo "usage: $0 [sync|release <version>|status]" >&2; exit 1 ;;
esac
