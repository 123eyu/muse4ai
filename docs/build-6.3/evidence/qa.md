# QA — Build 6.3

## Phạm vi
Nguồn local sau PR #48 (78fbedfd) + phần sửa riêng. Linux/Node, Electron được mock trong test; không gọi proxy hoặc tài khoản thật. Không là kiểm trên Windows/Muse thật.

## Trước/sau
- Trước sửa: `accounts-proxy.test.ts` 20 đạt, 5 lỗi: 3 IP không hợp lệ, quốc gia văn bản tự do, metadata quá 64 KiB. `before.txt`.
- Sau sửa: 25/25 account-proxy + 34/34 coordinator = 59/59 đạt. `after.txt`.
- Bốn HTTP 400/401/404/429 kiểm cả testProxy lẫn account exitIp, không tra IPinfo sau khi Muse từ chối.
- Metadata sai/oversize không cache nhưng không làm hỏng kết quả Muse; IPv6 hợp lệ, cache TTL, dedup, thay cấu hình, timeout và phản hồi muộn đã kiểm.
- `scripts/i18n/build.py`: không thiếu mục Nhật; không tạo thay đổi ngoài nguồn fixes.app-ja.json; dòng PR giữ nguyên khi sinh lại.

## GitHub
- PR #48: public merge f0707282b551e875e525c730802202e63cd2511c; ba commit của liuziyi được giữ.
- Workflow PR 52813322221 attempt 3: Windows, Linux, Mac zip và Mac tunnel helper đều success. Release skipped vì đây không phải tag.
- Không tag, không thay beta.5 đã phát hành.

## Chốt kiểm
Toàn bộ desktop/web/typecheck và Audit follow-up đã đạt (checks.md, github-audit.json). Mirror 95fd7389d9 read-back 848 tệp đạt; #47 đã đóng superseded, #46 completed; đã bình luận cả #47/#48/#46. Xem github-items.json và mirror.txt.
