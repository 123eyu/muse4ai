# Build 6.4 — 2.1.1-beta.6 on the Windows lab (01/01/2027)
- Installer fetched by the lab from the site's CDN before the release was public; full SHA-256 equals the tagged CI file (`0AB02BC3…C98E`).
- Backup before the upgrade: 307 files, 60,905,117 bytes, same count, bytes and store hash as the source.
- Upgrade beta.5 → beta.6 through the EXE in the desktop session: installer exit 0 after 29 s; store schema 9; 4 employees; health ok (`windows-upgrade.json`).
- The running app answers `/v1/status` with version 2.1.1-beta.6 and its eight test accounts (`win-status.json`).
- Consent page of the installed app opened in Chromium through the lab's address: **View only** and **View and create** are shown and neither is preselected; **Status only over MCP** is offered; the unauthenticated `/mcp` challenge suggests `scope="read"`. The request was not approved (`win-consent.json`).
- Proxy check in the real window (Settings › Proxy › Check all): 6 of 6 proxies healthy with a fresh exit address and timing, last check 11:57 local time. The picture shows proxy addresses and stays outside the repository.
Not checked here: the new Auto notice (#51) needs an employee holding every ready account; the lab's Muse accounts currently need sign-in, so no real generation was run on beta.6.
