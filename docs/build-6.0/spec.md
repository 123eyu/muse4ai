# Build 6.0 — community round 29/12/2026 (PR #42, PR #43, issues #44, #39)

Scope: review and land the two open pull requests, answer the two open issues. No new installer in this build.

## Acceptance criteria
- **AC-C6-01** PR #43 (Dependabot, 8 libraries in `desktop/`): its checks pass and the full desktop suite passes with it; merged.
- **AC-C6-02** PR #42 (Arabic + right-to-left, by x19af): every changed file reviewed; type check and full desktop suite pass; the app is opened in Arabic and in English and both layouts are intact; merged with the author kept.
- **AC-C6-03** Follow-up to PR #42 (separate commit): no class of the app is renamed by the change (`rounded-lg`, `border-line`); a test keeps screens on logical direction classes; the Japanese labels added by the PR survive the catalog generator; the Arabic guide dictionary is complete.
- **AC-C6-04** The website keeps four languages (en, vi, zh, ja): no `/ar` page, hreflang, sitemap or menu entry, and a website link built for Arabic is the English address. Arabic is in the app and its built-in guide.
- **AC-C6-05** Issue #44: the sign-in window writes which step it is stuck on (connection, session, Muse's own error page) to the app log, once per change, with status words only; the reporter gets the reading of their log line and the next things to try. The cause on their machine is not claimed.
- **AC-C6-06** Source on GitHub carries all of the above and its Audit and Windows EXE runs pass; contributors are thanked in their pull requests.
