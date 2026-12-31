# Build 6.3 — nhận PR #48, sửa độ bền kiểm proxy

## Phạm vi và quyết định
Anh duyệt nhận PR và sửa bổ sung ngày 31/12/2026. Nhận #48 bằng merge commit để giữ tác giả; #47 là phương án trùng, đóng kèm cảm ơn và lý do. Không phát hành tag hoặc bộ cài mới; beta.5 trên website không đổi.

## Tiêu chí nghiệm thu
- AC-PX63-01: Kiểm proxy và kiểm IP tài khoản đều kiểm Muse qua đúng proxy trước. Muse 400/401/403/404/407/429/5xx hoặc lỗi mạng không được báo khỏe; IPinfo 429/500/timeout không làm proxy đang tới được Muse thành hỏng. Không tự chuyển sang kết nối trực tiếp.
- AC-PX63-02: IPinfo chỉ là metadata; giữ IP/quốc gia đã biết khi đọc lỗi, dùng cache thành công 5 phút và gộp lượt đồng thời trên cùng cấu hình/credentials. IP mới phải là IPv4/IPv6 hợp lệ, quốc gia chỉ nhận mã hai chữ cái; không cache dữ liệu sai. Phản hồi IPinfo giữ tối đa 64 KiB, không giữ nội dung trang Muse; timeout kết thúc một lần và phản hồi muộn không ghi cache.
- AC-PX63-03: Các ca hồi quy và ca biên trên đạt; nguồn Nhật của dòng mới được lưu vào kho dịch và sinh lại không mất dòng. Toàn bộ desktop và website đạt, kiểm kiểu sạch.
- AC-PX63-04: PR #48 được nhận giữ lịch sử tác giả, phần sửa thêm là commit riêng; #47 đóng superseded, #46 đóng completed và trả lời cụ thể giới hạn bộ cài. Mã local và public trùng các tệp đã sửa.
- AC-PX63-05: Kiểm GitHub Audit trên commit bổ sung đạt; ghi kết quả Windows/Linux/Mac đúng thực tế, không gọi merge nguồn là phát hành bộ cài. Giữ #44 mở chờ nhật ký của người báo.

## Không thuộc phạm vi
Không thay UI kho proxy hoặc schema, không sửa đăng nhập #44 khi chưa có dữ liệu mới, không đụng bản dịch/hình ảnh ngoài dòng PR. Không tạo lời hứa về số lượt/ngày của IPinfo hoặc tự đổi provider.