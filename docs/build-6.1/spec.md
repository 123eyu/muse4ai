# Build 6.1 — release 2.1.1-beta.5 and Arabic on real Windows (29/12/2026)

Owner request (29/12 04:50 UTC): finish the four items left open by build 6.0.

## Scope
1. Ship what is in source only: Arabic with the right-to-left layout (PR #42, x19af), eight library updates (PR #43), the sign-in diagnostics for issue #44.
2. Check Arabic on a real Windows machine: fonts, the installer's pages, the upgrade over beta.4.
3. Review the three Arabic sentences of the Muse Video 2 block that were not written by the contributor.
4. Account for the installer build of the last push.

Out of scope: screenshots stay English (owner's decision, 29/12); Apple signing; anything that needs a new account.

## Acceptance criteria
- **AC-R61-01** Source for 2.1.1-beta.5: version in the package, lockfile and CLI; every sentence that lists the installer's languages names five; the test count on the site, README and CONTRIBUTING equals the suite's own count; desktop suite and typecheck pass.
- **AC-R61-02** The public source passes Windows, Linux, macOS and Audit; the tag `v2.1.1-beta.5` points at that source and is never moved; the tagged run passes; the four files match their published SHA-256.
- **AC-R61-03** The website's download page, changelog and `/releases/latest.json` announce 2.1.1-beta.5 in all five languages with the same bytes and checksums as the files; each hosted file is downloaded in full and hashed; the GitHub pre-release is published and credits x19af (PR #42).
- **AC-R61-04** On the Windows lab: the beta.5 EXE upgrades the installed beta.4 with data kept (same employees, store readable, health ok); with Arabic chosen, the real app window shows `dir=rtl`, Arabic text drawn with a real Arabic font (no missing-glyph boxes) and no sideways overflow; the installer's Arabic pages are compiled from the Arabic messages. The lab's own language is restored afterwards.
- **AC-R61-05** The three Arabic sentences are checked by back-translation against the English source and their terms match the contributor's own wording elsewhere in `ar.ts`; the contributor is asked to review them. They stay marked "not reviewed by a native speaker" until someone does.
- **AC-R61-06** The roadmap, ledger and issue #44 say what beta.5 contains; the last push before the release is accounted for.
