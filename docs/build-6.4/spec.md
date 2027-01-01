# Build 6.4 — nhận PR #49 #50 #51 #53, trả lời #52, phát hành 2.1.1-beta.6 (01/01/2027)

Anh giao 01/01/2027 04:22 UTC: kiểm và phát hành bộ cài. Khi bắt đầu, GitHub có thêm bốn PR và một báo cáo Linux; theo quy tắc cộng đồng, rà và nhận phần đạt trước rồi phát hành chung.

## Phạm vi
1. Bản cài chứa những gì đã có trong nguồn sau beta.5: lựa chọn quyền OAuth chỉ xem / MCP chỉ trả trạng thái (#45), kiểm proxy qua Muse (#46/#48), và bốn PR mới nếu đạt.
2. Rà bốn PR (mã, bài kiểm, CI), nhận bằng merge commit giữ tác giả; phần thêm của mình là commit riêng.
3. Thử bộ cài trên Windows thật trước khi công bố; công bố website + GitHub pre-release.

Ngoài phạm vi: ký Apple; ba điểm hướng chữ tiếng Ả Rập ở Hàng chờ; đổi cách đăng nhập (#44 chờ nhật ký); các ghi nhận 2–4 của #52 (UA trên Linux, chữ gợi ý proxy, cảnh báo safeStorage) — ghi lại, chưa sửa ở bản này.

## Tiêu chí
- **AC-R64-01** Bốn PR được rà từng dòng, bài kiểm của PR đạt, bài kiểm của #49 thất bại khi gỡ phần sửa; nguồn dịch tiếng Nhật của câu mới nằm trong kho dịch và sinh lại không lệch; toàn bộ desktop + web + kiểm kiểu đạt trên nguồn đã gộp.
- **AC-R64-02** Bốn PR được nhận trên GitHub giữ tác giả; nguồn công khai trùng nguồn local; mỗi PR và issue #52 có phản hồi cụ thể.
- **AC-R64-03** Nguồn 2.1.1-beta.6: phiên bản ở package, lockfile, CLI; số bài kiểm trên website/CONTRIBUTING bằng số của bộ kiểm; hướng dẫn OAuth nói "từ 2.1.1-beta.6" ở năm ngôn ngữ.
- **AC-R64-04** Nguồn công khai đạt Windows, Linux, macOS và Audit; tag `v2.1.1-beta.6` trỏ đúng nguồn đó và không bao giờ dời; lượt tag đạt; bốn tệp khớp SHA-256.
- **AC-R64-05** Trên Windows lab: sao lưu khớp, EXE beta.6 nâng cấp beta.5 giữ dữ liệu (đủ nhân viên, health ok), app mở được; kiểm proxy thật qua app trả kết quả khỏe với proxy đang dùng; trang đồng ý OAuth thật có lựa chọn Chỉ xem / Xem và tạo.
- **AC-R64-06** Website (trang tải, changelog, `/releases/latest.json`) công bố 2.1.1-beta.6 ở năm ngôn ngữ với đúng byte và checksum; từng tệp trên CDN tải đủ và khớp hash; GitHub pre-release công bố, ghi công người đóng góp; Audit sau công bố đạt.
