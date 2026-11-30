#!/bin/sh
# Serves the built app the way production runs it: the Worker in workerd, through `wrangler dev`, on
# a fresh local D1 with the committed migrations applied. Playwright starts this (see
# playwright.config.ts); `vp run test:e2e` builds first.
#
# build/server/wrangler.json is the config the Cloudflare Vite plugin writes during `vp build`. It
# points at the built Worker, the built assets and the migrations. `vp preview` would serve the same
# build, but persists D1 in .wrangler/state, the database `vp dev` uses, so it wouldn't be fresh.
set -eu
cd "$(dirname "$0")/.."

config=build/server/wrangler.json
state=.wrangler/e2e

if [ ! -f "$config" ]; then
  echo "No build at $config. Run vp run test:e2e, which builds first." >&2
  exit 1
fi

rm -rf "$state"
vp exec wrangler d1 migrations apply DB --local --config "$config" --persist-to "$state"
exec vp exec wrangler dev --config "$config" --persist-to "$state" --port "$PORT"
