# Arabic on real Windows — 2.1.1-beta.5 (29/12/2026, authorized Windows lab, desktop session)

Method: the released EXE (full SHA-256 compared on the machine) run in the desktop session; pictures are of the setup window or the app's own window only (`PrintWindow`), no debugging port. Only two pictures without account names or paths are kept here.

| Check | Result |
| --- | --- |
| Setup with `/LANG=ar` | Window title `تثبيت - Muse4AI الإصدار 2.1.1-beta.5`; the information page is laid out right to left, Arabic letters are joined and carry their marks, buttons التالي / إلغاء الأمر on the left (`win-setup-ar.png`). Setup was closed before the install step; installed version unchanged (beta.4). |
| Backup before upgrade | 307 files, 58,491,971 bytes; same count, bytes and store hash in the copy |
| Upgrade beta.4 → beta.5 | installer exit 0; schema 9; 4 employees; health ok (`windows-upgrade.json`) |
| Language list | Settings › General shows English, Tiếng Việt, 简体中文, 日本語, العربية |
| App in Arabic | After one click on العربية: sidebar on the right, headings and menu in Arabic with joined letters and marks, no empty boxes, the folder path stays left to right (`win-app-ar-settings.png`, top of Settings). Queue and Studio opened in Arabic the same way. |
| Restore | Language set back to Tiếng Việt; app left running on beta.5 |

Seen, not fixed in this release (cosmetic, text direction of mixed content in the Queue):
- a shortened English request shows its “…” at the start of the last line instead of the end;
- an elapsed time such as `23 s` is drawn as `s 23`;
- in the setup window's title bar Windows draws the version as `beta.5-2.1.1`.

Not checked: screens that need a signed-in Muse account doing work in Arabic (no job was sent), the uninstall window in Arabic, a Windows whose own display language is Arabic.
