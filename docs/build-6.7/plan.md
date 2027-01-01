# Build 6.7 — Release plan, revision 1

1. Prepare version and contributor notes (AC-R67-01).
2. Commit and leak-checked mirror; verify source CI before creating the new tag, then verify tagged packages (AC-R67-02).
3. Download, verify and upload artifacts (AC-R67-03).
4. Verify backup, Windows upgrade, native setup title and isolated regression against the packaged code (AC-R67-04/05).
5. Update shared release data, generate changelog/README, test web, publish, verify live pages and updater (AC-R67-06).

Do not publish if data-protection checks fail. Keep beta.9 available for rollback; use existing install/backup paths. Logs and heavy artifacts stay outside the repository; only masked evidence is committed.
