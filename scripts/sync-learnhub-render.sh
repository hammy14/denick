#!/usr/bin/env bash
# Copy the canonical Learn Hub render package into each site repo. The package is
# authored once in denick/shared/learnhub-render and embedded (copied) into each
# site's src/ — the sites are separate repos with no shared build, so a copyable
# module is the simplest reliable distribution. Re-run after editing the package.
set -e
SRC="/Users/endimac/denick/shared/learnhub-render"
for dest in /Users/endimac/cardsparky/src/learnhub-render /Users/endimac/cardvaultindex/src/learnhub-render; do
  mkdir -p "$dest"
  cp "$SRC"/*.jsx "$SRC"/*.js "$dest"/
  echo "synced -> $dest"
done
