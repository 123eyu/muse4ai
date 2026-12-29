# Build 6.1 — plan
1. Source prep (AC-R61-01) → commit → mirror → source CI.
2. Tag, tagged CI, download + hash (AC-R61-02) — `docs/build-5.5/evidence/lab/prepare.py` with this run's names.
3. Upload three files, write `RELEASES`, generators, web tests, local browser check, publish website, publish pre-release, live checks (AC-R61-03).
4. Windows lab: backup, upgrade, Arabic check through the app's own window, restore language (AC-R61-04).
5. Arabic sentences (AC-R61-05); replies and records (AC-R61-06).
Rollback: the tag is never moved; a bad file means a new beta.6. The website keeps beta.4 until every file is hashed.
