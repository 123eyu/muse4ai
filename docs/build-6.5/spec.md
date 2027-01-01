# Build 6.5 — 2.1.1-beta.7: Arabic reading order, the real operating system, proxy entry and key store

Nguồn: báo cáo máy thật issue #52 (các mục 2–4 còn lại) và ba chỗ lệch hướng chữ tiếng Ả Rập ghi ở
`docs/build-6.1/evidence/windows.md`. Bản 2.1.1-beta.6 đã phát hành; đây là bản sửa nhỏ tiếp theo.

## Tiêu chí nghiệm thu

- **AC-R65-01** — Hàng chờ tiếng Ả Rập: thời gian chạy giữ đúng thứ tự (`23 s`, không còn `s 23`), và một câu
  lệnh tiếng Anh bị cắt giữ dấu ba chấm ở cuối dòng. Kiểm: bài kiểm chuỗi trong `desktop/test/format-rtl.test.ts`
  + trang thử hướng chữ trong Chromium.
- **AC-R65-02** — Cửa sổ bộ cài tiếng Ả Rập giữ đúng thứ tự số phiên bản trên thanh tiêu đề. Kiểm: bộ cài
  `/LANG=ar` trên máy Windows thật.
- **AC-R65-03** — App báo với Muse đúng hệ điều hành nó đang chạy: Windows, Linux, macOS each get their own
  identity; một hệ lạ rơi về Windows chứ không để trống. Kiểm: `desktop/test/chrome-ua.test.ts`.
- **AC-R65-04** — Ô nhập proxy có ví dụ một địa chỉ không kèm tên đăng nhập và mật khẩu. Kiểm: đọc lại ô trong
  giao diện; `parseProxyLine` đã nhận dạng này.
- **AC-R65-05** — Lúc khởi động app dùng phép kiểm két sắt bất đồng bộ của Electron 45 (chờ két sắt sẵn sàng)
  thay vì phép kiểm đồng bộ đã bị ngừng hỗ trợ. Kiểm: mã + hồi quy toàn bộ.
- **AC-R65-06** — 2.1.1-beta.7 được dựng trên GitHub, công bố trên website (5 ngôn ngữ) và GitHub pre-release,
  tệp tải khớp SHA-256; bộ cài nâng cấp trên Windows thật giữ dữ liệu.

## Ngoài phạm vi

- Ba câu tiếng Ả Rập ở khối Muse Video 2 và các bản dịch zh/ja/ar mới: chờ người bản ngữ.
- `encryptString` / `decryptString` vẫn là bản đồng bộ: chuyển cả két sắt sang bất đồng bộ là việc lớn, ghi backlog.
- Issue #44 chờ người báo gửi nhật ký đăng nhập.
