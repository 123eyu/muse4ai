Muse4AI for macOS - EXPERIMENTAL
================================
AI agent bridge - works with Muse. Open source (MIT). Research, non-commercial. Not affiliated with Meta.

This build runs the same app as Windows and Linux. It is NOT signed with an Apple developer ID and NOT notarized,
so macOS warns before it opens it the first time. An earlier build was used on one Apple-silicon Mac (arm64):
signing in to Muse, creating an employee and giving it image tasks, the agent API over MCP. Tell us what does not
work for you.

INSTALL
  1. Unzip. In the folder, right-click "Install Muse4AI.command" > Open > Open.
     (Double-clicking is refused the first time because the script is not signed.)
  2. It quits a running Muse4AI, copies Muse4AI.app to /Applications, removes the download quarantine, signs the
     app ad hoc on this Mac and opens it. Your data is kept.
  If macOS still says the script cannot be opened: System Settings > Privacy & Security > "Open Anyway".
  By hand, in Terminal:
    ditto Muse4AI.app /Applications/Muse4AI.app
    xattr -cr /Applications/Muse4AI.app
    codesign --force --deep --sign - /Applications/Muse4AI.app

THE KEYCHAIN
  Proxy passwords, the tunnel token and signing keys are encrypted with the macOS keychain ("Muse4AI Safe Storage").
  After installing a new build macOS may ask once for your login password to let Muse4AI read that item:
  choose "Always Allow". An ad hoc signature changes with every build, so the question comes back after each update.

WHERE THINGS ARE
  Data            ~/Library/Application Support/MuseStudio
  Agent API       http://127.0.0.1:47821 (MCP at /mcp), off until you turn it on in Settings > API & agent
  Command line    /Applications/Muse4AI.app/Contents/Resources/cli/muse4ai --help
                  (link it into your PATH:  ln -s /Applications/Muse4AI.app/Contents/Resources/cli/muse4ai /usr/local/bin/muse4ai)

NOT ON macOS YET
  - Remote access (tunnel) and "Domain pointing to this machine" with the built-in HTTPS (Caddy): their helper
    programs are downloaded only for Windows and Linux. An HTTPS proxy of your own in front of 127.0.0.1:47821 works.
  - In-app updates are Windows-only: install a new build with the same script.

UNINSTALL
  Quit Muse4AI (menu bar icon > Quit), then move /Applications/Muse4AI.app to the Trash.
  Your data stays in ~/Library/Application Support/MuseStudio until you delete that folder.
