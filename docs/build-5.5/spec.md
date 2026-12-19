# Build 5.5 — community contributions (PR #32–#35, older PRs, open issues)

Owner request, 19 December 2026, 05:38 UTC: review and finish every open pull request and issue, let the community contribute, and close each one when it is done. Runs without further approval inside this scope.

## Rules
- A contribution is accepted on evidence: its own test fails on the code before it and passes with it, the whole desktop suite and the type check pass, and GitHub's builds pass on the contributor's branch.
- The author keeps the credit: an accepted pull request is merged under the contributor's name, and anything the maintainers add lands as a separate follow-up commit and is described in the pull request.
- The "no proxy, no traffic" rule stays: an account reaches the network without a proxy only when the user chose that for this account. Removing the choice closes the route at once, not after a restart.
- A macOS build is labelled experimental and unsigned everywhere it appears, and is offered only after a macOS runner built it, started it and quit it.
- Nothing is announced that was not checked. Windows stays unsigned, Linux and macOS stay experimental.
- Released tags are never moved. The next installer is 2.1.1-beta.4.

## Acceptance criteria
- AC-CM-01 (PR #35, issue #31): `muse4ai wait` / `task` show the options Muse offered on stderr, stdout stays answer-only, `--json` and exit codes do not change. Follow-up: `reply <code> --pick <n>` sends the n-th shown option exactly as shown. Merged with the author's credit; #31 closed.
- AC-CM-02 (PR #34): the opt-in direct connection exists only after the user adds it, is never suggested, pre-chosen or offered during first-run setup, and only an account whose own proxy is that entry goes out directly. Removing the entry or taking it off an account re-applies the dead-end route and closes the open channel immediately. The user is told before the app tests the entry from the computer's own address. Merged with the author's credit.
- AC-CM-03 (PR #33): `npm run package:mac` builds the experimental Apple-silicon zip; a macOS runner verifies the signature, the bundle id, the bundled command line, a real start and `--quit`. The install script never leaves the user without an app when a copy fails and only stops the current user's copy. A release draft needs the Windows, Linux and macOS jobs to pass. Merged with the author's credit.
- AC-CM-04 (PR #32): the nine dependency updates pass the whole desktop suite, the type check, the build and the three platform jobs.
- AC-CM-05 (PR #7, #8, #9, #15, #21): each is merged with the author's credit, or closed with the reason and what was taken from it.
- AC-CM-06 (issues #22, #27, #28, #29, #31): each gets the verified state of the fix and is closed, or stays open with the named thing it waits on.
- AC-CM-07 (release): tag `v2.1.1-beta.4` builds the Windows EXE and ZIP, the Linux tar.gz and the macOS zip; every downloaded file matches its SHA-256 sidecar before the pre-release is published; the notes credit each contributor.
- AC-CM-08 (announce): the Download page in four languages, the changelog, the README files and the in-app updater agree on beta.4 and on the checked sizes and hashes; the macOS zip is offered as experimental.
- AC-CM-09 (regression): desktop suite + type check, website tests and the public Audit workflow pass on the released source.
