# Build 6.4 — plan
1. Rà + áp bốn PR local (4 commit giữ tác giả) → kiểm → commit bổ sung (nguồn Nhật) (AC-R64-01).
2. Nâng beta.6, số bài kiểm, câu hướng dẫn (AC-R64-03) → hồi quy đầy đủ.
3. Chờ CI của PR → merge trên GitHub → mirror phần bổ sung → CI nguồn (AC-R64-02).
4. Tag, CI tag, tải + hash (AC-R64-04) — `evidence/lab/prepare.py`.
5. Upload CDN → Windows lab: sao lưu, nâng cấp, kiểm proxy + trang đồng ý (AC-R64-05).
6. RELEASES, generators, web test, kiểm local, publish web, pre-release, kiểm live + CDN, Audit, trả lời PR/issue (AC-R64-06).
Rollback: tag không dời; tệp hỏng → beta.7. Website giữ beta.5 tới khi mọi tệp đã hash và Windows lab đạt.
