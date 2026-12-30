# Build 6.2 — issue #45: quyền OAuth và riêng tư MCP

## Phạm vi
Chỉ app desktop: không bật Cloud, không đổi quyền sở hữu hay đường tải REST. Tương thích kết nối cũ; bản cài beta.5 đã phát hành không đổi trong đợt này.

## Tiêu chí nghiệm thu
- AC-OAC-01: Challenge ban đầu gợi ý `read`; khi app xin tạo, trang đồng ý bắt chọn chỉ xem hoặc xem+tạo (không chọn sẵn). Quản lý vẫn cần tích riêng, gồm cả tạo. Không chọn/giả trường không cấp hơn quyền đã xin. Refresh giữ đúng tập đã cấp.
- AC-OAC-02: Read-only gọi trực tiếp tool tạo bị từ chối trước tạo công việc. Kết nối mới không đọc được công việc của kết nối khác. Chủ sở hữu vẫn tải bằng REST xác thực.
- AC-OAC-03: Người dùng chọn status-only riêng cho mỗi kết nối OAuth, độc lập quyền viết; lựa chọn đi cùng approval qua refresh và restart, không là scope quyền của khách. Mọi tool result chỉ chứa metadata cho phép (ID, trạng thái, version, loại, bytes, checksum nếu có), không văn bản tự do/link/preview/tên/prompt/câu trả lời/lỗi thô, kể cả nested, task, chain, export và client text-only. Không gọi thumbnail. Kết nối không chọn giữ kết quả cũ.
- AC-OAC-04: Trang xin quyền và Cài đặt có bản dịch năm ngôn ngữ; kiểm trang xin quyền trong Chromium, kiểm hồi quy app, tài liệu hướng dẫn và agent kit cập nhật.
- AC-OAC-05: Mã nguồn và bằng chứng được lưu, mirror GitHub đạt kiểm tổng, trả lời và đóng #45 với phạm vi đã kiểm/bản cài chưa đổi.

## Không thuộc phạm vi
Không phát hành EXE/tag mới, không kiểm gửi thật qua Muse, không sửa #44 hoặc lỗi RTL khác. Không xóa link lịch sử khách đã lưu; status-only không là sandbox hay cơ chế giảm quyền REST.
