# Build 6.7 — Release 2.1.1-beta.10

## Scope and permission
The owner requested verification and release on 2027-01-01. Release the already integrated community changes from build 6.6; no additional product feature or account sign-in changes. Preserve the local-first boundary and existing contributor attribution.

## Acceptance criteria
- AC-R67-01: Package, CLI, changelog and release notes use 2.1.1-beta.10; all three contributors are credited.
- AC-R67-02: Source and tagged CI pass desktop regression, type checks, dependency/secret scans and Windows/Linux/macOS package smoke tests, including the macOS tunnel helper.
- AC-R67-03: All four draft artifacts match their sidecar SHA-256 and GitHub digest; all three website artifacts are downloaded and verified independently.
- AC-R67-04: On the authorized Windows lab, backup is verified before upgrading beta.9 to beta.10. The app starts with the prior employees and schema; Arabic setup title preserves version order.
- AC-R67-05: Verify the packaged vault protection and manual-control return-state changes on isolated Windows test data; no production secrets are corrupted for testing.
- AC-R67-06: Publish the GitHub pre-release and website; read back the live updater and all five localized download pages with correct version, links and checksums.

## Boundaries
Muse sign-in issue #44 still waits for reporter diagnostics. No real media generation is required for this vault/takeover release. Windows remains unsigned; Linux/macOS experimental; no claim of Apple Developer ID signing or notarization.
