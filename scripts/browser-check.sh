#!/usr/bin/env bash
# Runs scripts/browser-check.mjs in the Playwright image of the pinned version (Chromium with its
# libraries). Builds the playground first. Set BROWSER_CHECK=local to use a local Chromium.
set -euo pipefail
cd "$(dirname "$0")/.."
npx vite build --config playground/vite.config.ts --logLevel warn
if [ "${BROWSER_CHECK:-container}" = local ]; then
  exec node scripts/browser-check.mjs
fi
version="$(node -p "require('@playwright/test/package.json').version")"
exec docker run --rm --ipc host --user "$(id -u):$(id -g)" -e HOME=/tmp -v "$PWD:/work" -w /work \
  "mcr.microsoft.com/playwright:v$version-noble" node scripts/browser-check.mjs
