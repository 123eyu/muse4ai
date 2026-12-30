# Kiểm cuối issue #45 — 30/12/2026

- Desktop đầy đủ: 1.401 đạt / 13 bỏ qua, 98 tệp đạt; thêm 7 ca MCP modern sau đó đều đạt (`metadata-rules.txt`). Tổng hiện có 1.408 bài tự động; 2 ca Chromium mới + 1 ca Chromium cũ chạy riêng đều đạt (`chromium.txt`). Không cộng ca Chromium vào số unit pass.
- `tsgo --noEmit -p desktop/tsconfig.json` đạt, không output lỗi.
- Website: 82/82 đạt. Browser mở câu hỏi mới EN/VI/ZH/JA/AR đạt, không pageerror (`web-local.txt`).
- OAuth HTTP + SQLite thật, Muse giả lập: chọn read khi xin read+generate+staff; gọi tạo trực tiếp bị 403 trước tạo việc; refresh giữ read và status-only; service mới mở cùng store giữ lựa chọn; app mới không đọc job/tệp của principal khác. Cùng principal cấp generate + status-only tạo job thử, polling MCP chỉ metadata, REST tải bytes 200.
- MCP synthetic: dấu URL dummy bị loại khỏi job/list/task/chain/export (nested) và lỗi, 2025-03-26/2025-11-25/2026-07-28; thumbnail không gọi. Protocol errors/batch không echo URI/name.
- Chromium thật: không chọn sẵn quyền, chọn read/generate + status-only, nhập pairing, chuyển đúng callback và đổi code lấy scope đúng. Xem ảnh consent: các lựa chọn rõ, không có mã thật.
- Giới hạn: chưa chạy Windows thật hoặc Muse thật; không dựng/phát hành EXE/tag; beta.5 công bố không đổi. Bản dịch mới do em viết, chưa có người bản ngữ rà. Status-only theo approval/token; app có approval cũ full vẫn dùng full qua token cũ cho tới khi thu hồi/reconnect. Không xoá transcript cũ.
