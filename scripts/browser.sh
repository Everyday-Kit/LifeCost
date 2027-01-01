#!/bin/bash
set -eu
node_modules/.bin/vite --host 127.0.0.1 --port 5173 --strictPort &
dev=$!
node_modules/.bin/vite preview --host 127.0.0.1 --port 4173 --strictPort &
preview=$!
trap 'kill "$dev" "$preview" || true' EXIT
for port in 5173 4173;do curl -fsS --retry 5 --retry-connrefused http://127.0.0.1:$port/LifeCost/ >/dev/null;done
python3 tests/"${1:-browser}".py
