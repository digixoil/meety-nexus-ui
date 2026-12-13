#!/usr/bin/env bash
# Quality gates of the library, the same locally and in the pipelines.
#   ci/gates.sh unit       install, format, lint, types, unit tests, build with its guards, the pack
#                          is reproducible (needs Node only)
#   ci/gates.sh browser    browser check of the playground and the clean consumer check, run with the
#                          browsers of this machine (in the pipelines: the Playwright image)
#   ci/gates.sh            both; the browser part in the Playwright image through Docker
set -euo pipefail
cd "$(dirname "$0")/.."
what="${1:-all}"

step() { printf '\n==== %s\n' "$1"; }

unit() {
  step "install"
  npm ci --no-audit --no-fund
  step "format, lint, types"
  npm run --silent format:check
  npm run --silent lint
  npm run --silent typecheck
  step "unit tests"
  npm test --silent
  step "build"
  npm run --silent build
  step "the pack is reproducible"
  local first second
  first="$(mktemp -d)"; second="$(mktemp -d)"
  npm pack --silent --pack-destination "$first" >/dev/null
  npm pack --silent --pack-destination "$second" >/dev/null
  if cmp -s "$first"/*.tgz "$second"/*.tgz; then
    echo "ok    $(basename "$first"/*.tgz) $(sha256sum "$first"/*.tgz | cut -c1-16)…"
  else
    echo "FAIL  two packs differ"; exit 1
  fi
  rm -rf "$first" "$second"
  step "audit (dependencies that ship: none but the peers)"
  npm audit --omit=dev --audit-level=high
}

browser() {
  local mode="${1:-local}"
  [ -d node_modules ] || npm ci --no-audit --no-fund
  step "browser check of the playground"
  BROWSER_CHECK="$mode" scripts/browser-check.sh
  step "clean consumer"
  CONSUMER_BROWSER="$mode" scripts/consumer-check.sh
}

case "$what" in
  unit) unit ;;
  browser) browser local ;;
  all) unit; browser container ;;
  *) echo "usage: ci/gates.sh [unit|browser]" >&2; exit 2 ;;
esac
printf '\n==== gates passed (%s)\n' "$what"
