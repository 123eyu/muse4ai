# Build 6.6 — Implementation plan

1. Apply reviewed PR diffs individually, preserving contributor attribution locally; keep GitHub merges separate from maintainer changes (AC-C66-05).
2. Add regression tests for the two reviewer findings, failed fsync, and retry after window hide failure. Fix the shared vault and takeover paths (AC-C66-01/02).
3. Run contribution tests and related regression; run final desktop regression with bounded workers, review integrated changes (AC-C66-03/04).
4. Merge reviewed GitHub heads, synchronize fixed source through the existing leak-checked mirror, read back, and reply to contributors/issue #55 (AC-C66-05).
5. Record CI and explicit limits. Do not publish an installer or change beta.9 downloads.
