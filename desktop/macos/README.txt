Muse4AI for macOS - EXPERIMENTAL
================================
AI agent bridge - works with Muse. Open source (MIT). Research, non-commercial. Not affiliated with Meta.

This build runs the same app as Windows and Linux. It is NOT signed with an Apple developer ID and NOT notarized,
so macOS warns before it opens it the first time. An earlier build was used on one Apple-silicon Mac (arm64):
signing in to Muse, creating an employee and giving it image tasks, the agent API over MCP. Tell us what does not
work for you.

INSTALL
  1. Unzip. In the folder, double-click "Install Muse4AI.command". macOS refuses it the first time because the
     script is not signed:
       macOS 15 and later: open System Settings > Privacy & Security, scroll to Security, press "Open Anyway" beside
                           "Install Muse4AI.command", then confirm.
       macOS 13 and 14:    right-click the file > Open > Open.
  2. It asks a running Muse4AI to quit, copies the new app beside the installed one, removes the download
     quarantine, signs it ad hoc on this Mac and only then puts it in place and opens it. If anything fails on the
     way, the copy you had stays. Your data is kept.
     It installs to /Applications, or to ~/Applications when your account may not change /Applications.
  By hand, in Terminal (from the unzipped folder):
    ditto Muse4AI.app /Applications/Muse4AI.app
    xattr -cr /Applications/Muse4AI.app
    codesign --force --deep --sign - /Applications/Muse4AI.app
  Check the download first if you like:  shasum -a 256 -c Muse4AI-*-mac-arm64.zip.sha256

THE KEYCHAIN
  Proxy passwords, the tunnel token and signing keys are encrypted with the macOS keychain ("Muse4AI Safe Storage").
  After installing a new build macOS may ask once for your login password to let Muse4AI read that item:
  choose "Always Allow". An ad hoc signature changes with every build, so the question comes back after each update.

WHERE THINGS ARE
  Data            ~/Library/Application Support/MuseStudio
  Agent API       http://127.0.0.1:47821 (MCP at /mcp), off until you turn it on in Settings > API & agent
  Command line    /Applications/Muse4AI.app/Contents/Resources/cli/muse4ai --help
                  To type just "muse4ai", link it into a folder on your PATH (asks for your password):
                    sudo mkdir -p /usr/local/bin
                    sudo ln -sf /Applications/Muse4AI.app/Contents/Resources/cli/muse4ai /usr/local/bin/muse4ai

NOT ON macOS YET
  - Remote access (tunnel) and "Domain pointing to this machine" with the built-in HTTPS (Caddy): their helper
    programs are downloaded only for Windows and Linux. An HTTPS proxy of your own in front of 127.0.0.1:47821 works.
  - In-app updates are Windows-only: install a new build with the same script.
  - "Open when you sign in" has not been checked on a Mac yet.
  - Only Apple silicon (arm64) is built and started by our tests. There is no Intel build to download.

UNINSTALL
  Quit Muse4AI (menu bar icon > Quit), then move /Applications/Muse4AI.app to the Trash.
  Your data stays in ~/Library/Application Support/MuseStudio until you delete that folder.
