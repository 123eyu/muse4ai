# Kế hoạch Build 5.3

1. Kiểm an toàn đăng nhập một lần, sửa race/lifecycle và thêm tests; H53-03.
2. Kiểm nguyên nhân video và cấu trúc câu trả lời/nút lựa chọn Muse thật; H53-01/02/04.
3. Làm nối tiếp lựa chọn có ownership và công tắc tự quyết, giới hạn lượt, kiểm thực; H53-04/05.
4. Hồi quy, mirror GitHub, CI Windows/Linux, phát hành bản mới và nâng máy thử; H53-06.
5. Kiểm Muse thật trên bản mới, web/updater, trả lời #27; H53-01/03/06.

Tiến độ 17/12: 1/6 AC PASS (H53-02). H53-01 có kiểm thu ảnh thật từ lượt trước, cần kiểm ảnh gốc trên bản mới; H53-03 đã kiểm riêng + DOM, cần Muse thật; H53-04/05 chưa làm, cần xác nhận dạng nút Muse thật; H53-06 đang dựng beta.5.
Bằng chứng và giới hạn ghi trong ledger.md. Không dựng lại beta.4 hay đổi tag cũ.

Phát hành theo hai phần: 2.1.1-beta.1 là bản vá video và đăng nhập, chỉ công bố sau kiểm thật, không quảng cáo nút/tự quyết chưa làm. Các tag 2.1.0-beta.5/6 chưa phát hành: lần đầu thiếu phụ thuộc ở bốn fixture driver; lần sau quy tắc changelog từ chối bỏ qua hai số beta. Không di chuyển tag cũ hoặc nới bài kiểm; dùng bản vá kế tiếp theo đúng quy tắc phiên bản hiện có. Nối tiếp lựa chọn làm sau khi có bằng chứng upstream, không đoán action payload. Website giữ beta.4 tới khi bộ cài mới được kiểm đủ; một test đồng bộ phiên bản sẽ tạm không đạt trong khoảng này, không đổi kỳ vọng để che lỗi.
