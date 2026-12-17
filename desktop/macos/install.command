#!/bin/bash
# Muse4AI for macOS (experimental, not signed by a developer ID): installs the Muse4AI.app that sits beside this file.
#   1. quits a running Muse4AI   2. copies the app to /Applications   3. clears the download quarantine
#   4. signs it ad hoc on this Mac (macOS refuses to start an app whose signature no longer matches)   5. opens it
# Your data (~/Library/Application Support/MuseStudio) is not touched.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
src="$here/Muse4AI.app"
dst="/Applications/Muse4AI.app"
if [ ! -d "$src" ]; then
  echo "Muse4AI.app is not in this folder: $here" >&2
  exit 1
fi
osascript -e 'quit app "Muse4AI"' >/dev/null 2>&1 || true
# Muse4AI asks first when jobs are still running: wait until it has really quit before replacing it.
for _ in $(seq 1 30); do
  pgrep -x Muse4AI >/dev/null || break
  sleep 1
done
if pgrep -x Muse4AI >/dev/null; then
  echo "Muse4AI is still running. Quit it (menu bar icon > Quit) and run this again." >&2
  exit 1
fi
echo "Installing Muse4AI to /Applications ..."
rm -rf "$dst"
ditto "$src" "$dst"
xattr -cr "$dst"
codesign --force --deep --sign - "$dst"
echo "Done. Opening Muse4AI."
open "$dst"
