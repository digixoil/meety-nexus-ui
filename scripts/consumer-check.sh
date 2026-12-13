#!/usr/bin/env bash
# Packs the package, installs the tarball in a copy of consumer/ outside the repository (no link to
# the sources), type-checks and builds it, checks what the bundle carries, and opens it in Chromium:
# in the Playwright image through Docker, or with CONSUMER_BROWSER=local with the browsers here.
set -euo pipefail
repo="$(cd "$(dirname "$0")/.." && pwd)"
cd "$repo"
npm run build --silent
tarball="$(npm pack --silent | tail -1)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
cp -r consumer/. "$work/"
mv "$tarball" "$work/"
cd "$work"
echo "== install $tarball (and nothing from the repository)"
npm install --no-audit --no-fund --silent "./$tarball"
test ! -L node_modules/@meety-labs/ui || { echo "FAIL  linked instead of installed"; exit 1; }
echo "== contents"
tar -tzf "$tarball" | sed 's|^package/||' | sort | tr '\n' ' '; echo
echo "== one React only"
[ "$(find node_modules -name package.json -path '*/react/package.json' -not -path '*/@types/*' | wc -l)" = 1 ] && echo "ok    one copy of react"
echo "== type-check and build"
npm run build --silent >/dev/null
js="$(ls dist/assets/*.js)"; css="$(ls dist/assets/*.css)"
grep -q 'mn-shell' "$css" && echo "ok    the package style sheet is in the bundle"
if grep -q 'mn-split\|showModal\|data-initials' "$js"; then echo "FAIL  unused components are in the bundle"; exit 1; else echo "ok    unused components are left out (no SplitView, ConfirmDialog, Avatar code)"; fi
echo "bundle: js $(wc -c < "$js") bytes, css $(wc -c < "$css") bytes"
echo "== browser"
if [ "${CONSUMER_BROWSER:-container}" = local ]; then
  cd "$repo"
  node scripts/consumer-check.mjs "$work/dist"
  exit
fi
version="$(node -p "require('$repo/node_modules/@playwright/test/package.json').version")"
docker run --rm --ipc host --user "$(id -u):$(id -g)" -e HOME=/tmp -v "$repo:/work:ro" -v "$work/dist:/site:ro" -w /work \
  "mcr.microsoft.com/playwright:v$version-noble" node scripts/consumer-check.mjs /site
