# Build 6.6 — Community PRs #54, #56, #57

## Scope
Accept the three reviewed contributions with their original GitHub histories and separate maintainer follow-ups. No installer release, version bump, website content change, Cloud service or production account action.

## Confirmed baseline
Review on 2027-01-01: issue #55 reproduces on current vault source; PR #57 fixes malformed-file handling but still treats an existing empty encoded entry as missing. PR #54 preserves pauses/limits but removes takeover bookkeeping before a failed window hide. PR #56 changes only Python discovery in a ZIP test. Four contribution suites passed 64 tests; existing coordinator/quota/proxy regression passed 77 tests in an isolated combined candidate.

## Acceptance criteria
- AC-C66-01: Preserve malformed/unreadable vault files; only ENOENT starts empty. Existing empty or unknown encoded entries are unreadable, not absent. Failed fsync/write/rename preserves old disk bytes and restores memory.
- AC-C66-02: Takeover restores paused/cooling-down/limited states (including their timer and note) and checks ordinary accounts before scheduling. If hiding the window fails, keep its lease and return-state bookkeeping so Done can be retried; never schedule while the user window remains held. Account removal cleans all takeover markers.
- AC-C66-03: ZIP verification discovers runnable Python 3 using PR #56's platform candidates; a missing Python is reported as a skipped test, not a successful ZIP verification.
- AC-C66-04: Relevant regression passes on the integrated source; review all added source for unintended network destinations, dependencies, advertising and secrets. Tests use only disposable local data.
- AC-C66-05: Merge exact reviewed heads of #54/#56/#57 with original contributor histories, then synchronize separate maintainer fixes; read back public source and merge states. Close #55 only after fixed source is present and say it is not yet in an installer.

## Limits
No claim about Windows native window behavior or Muse sign-in from unit tests. #44 remains outside this change. GitHub CI is tracked separately and never reported green while pending.
