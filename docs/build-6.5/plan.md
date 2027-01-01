# Plan 6.5

1. Sửa mã: `CHROME_UA` theo nền tảng (`selectors.ts` + `accounts.ts`), ghim thứ tự thời gian trong
   `shared/format.ts`, `unicode-bidi: plaintext` cho chữ bị cắt ở `QueueRow.tsx`, ví dụ proxy không mật khẩu trong
   `Settings.tsx`, phép kiểm két sắt bất đồng bộ trong `main.ts`, `ar.NameAppVersion` trong `installer/setup.iss`.
2. Bài kiểm mới: `desktop/test/chrome-ua.test.ts`, `desktop/test/format-rtl.test.ts`; hồi quy desktop + web.
3. Nâng phiên bản 2.1.1-beta.9 (package, lockfile, CLI), ghi chú phát hành 5 ngôn ngữ.
4. Commit, mirror lên kho công khai, tag `v2.1.1-beta.9`, chờ CI dựng Windows / Linux / macOS + Audit.
5. Đưa tệp lên CDN, ghi `content/site.ts` RELEASES, dựng changelog, publish website, kiểm tên miền thật 5 ngôn ngữ.
6. Đăng pre-release GitHub, trả lời issue #52, kiểm nâng cấp trên máy Windows thật.
