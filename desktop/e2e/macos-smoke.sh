#!/bin/bash
# Smoke test for the experimental macOS zip (issue #29), run by .github/workflows/macos-package.yml on a macOS runner:
# unpack the zip the way Finder does, check the ad hoc signature, start the app once, see its window load, run the
# bundled command line, then quit it the way `Muse4AI --quit` does. Nothing is installed into /Applications.
# Usage: bash e2e/macos-smoke.sh release/Muse4AI-<version>-mac-arm64.zip <version>
set -euo pipefail
zip=$1
version=$2
port=9333
work=$(mktemp -d)
data="$HOME/Library/Application Support/MuseStudio"
fail() {
  echo "FAIL: $*" >&2
  find "$data" -name '*.log' -print -exec tail -n 40 {} \; 2>/dev/null || true
  exit 1
}

ditto -x -k "$zip" "$work"
top=$(find "$work" -mindepth 1 -maxdepth 1 -type d -name 'Muse4AI-*-mac-*')
app="$top/Muse4AI.app"
[ -d "$app" ] || fail "no Muse4AI.app in the zip"
[ -x "$top/Install Muse4AI.command" ] || fail "Install Muse4AI.command is missing or not executable"
[ -f "$top/README.txt" ] || fail "README.txt is missing"
codesign --verify --deep --strict "$app" || fail "the app's signature does not verify"
id=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$app/Contents/Info.plist")
[ "$id" = "vn.musestudio.app" ] || fail "bundle id is $id"
echo "PASS unpacked, signature verifies, bundle id $id"

cli="$app/Contents/Resources/cli/muse4ai"
out=$(env -u ELECTRON_RUN_AS_NODE PATH=/usr/bin:/bin "$cli" --version) || fail "the bundled muse4ai did not run"
[ "$out" = "$version" ] || fail "muse4ai --version printed '$out', want '$version'"
echo "PASS bundled muse4ai runs with the app's runtime (no Node.js on PATH): $out"

"$app/Contents/MacOS/Muse4AI" --remote-debugging-port=$port >"$work/app.log" 2>&1 &
pid=$!
loaded=""
for _ in $(seq 1 90); do
  kill -0 "$pid" 2>/dev/null || { cat "$work/app.log" >&2; fail "the app exited on start"; }
  if curl -s --max-time 2 "http://127.0.0.1:$port/json/list" | grep -q 'index.html'; then loaded=1; break; fi
  sleep 1
done
[ -n "$loaded" ] || { cat "$work/app.log" >&2; kill "$pid" 2>/dev/null || true; fail "the window did not load index.html within 90 s"; }
[ -d "$data" ] || fail "no data folder at $data"
echo "PASS the app started, its window loaded, data folder is $data"

"$app/Contents/MacOS/Muse4AI" --quit || fail "Muse4AI --quit returned an error"
for _ in $(seq 1 30); do
  kill -0 "$pid" 2>/dev/null || { echo "PASS Muse4AI --quit ended the running copy"; exit 0; }
  sleep 1
done
kill "$pid" 2>/dev/null || true
fail "the app was still running 30 s after --quit"
