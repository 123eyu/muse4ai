# Build 5.5 — plan

Order follows what blocks what: accept code first (smallest first), then one combined regression, then the release, then the tracker.

1. PR #35 (CLI options) → apply, tests before/after, merge, follow-up `--pick`.
2. PR #34 (opt-in direct connection) → apply, close the two gaps found in review (route not re-applied on removal; first-run setup and silent test), tests, merge.
3. PR #33 (macOS zip) → apply, harden the install script and the smoke test, move the macOS job into the release workflow so a draft needs all three platforms, merge.
4. PR #32 (dependencies) → apply, whole suite, merge.
5. Older PRs #7, #8, #9, #21, #15 → take what still applies, credit, merge or close.
6. One regression on the combined source: desktop suite, type check, build, website tests; mirror; public Windows/Linux/macOS + Audit.
7. Release 2.1.1-beta.4: version, tag, draft, download and compare SHA-256, publish pre-release; then website Download page (macOS as experimental), changelog, README, updater; publish the site and check it live in four languages.
8. Issues: #31 (closed by #35), #29 and #28 (macOS + direct connection shipped), #27 (fix shipped in beta.1–beta.3), #22 (newer Electron in beta.4; cause is outside the app).

Recovery: beta.3 stays available; a failed tag is left alone and the next number is used. The macOS zip can be dropped from the announcement without touching Windows or Linux.
