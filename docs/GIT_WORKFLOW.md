# Quy ước Git của đội

Mỗi task của từng vai trong quy trình được commit **riêng** ngay khi xong, không gom cả phiên vào một commit.

## Định dạng
```
<loại>(<vai>): <tóm tắt ngắn, tiếng Việt>

- chi tiết thay đổi chính
- số liệu kiểm tra (QA x/y, bot n phút, sim PASS…)
Refs: <mã task/bug, vd S3, BUG-v2-01>
```
- **loại:** `feat` (tính năng), `fix` (sửa lỗi), `balance` (chỉnh số), `art`, `audio`, `test`, `docs`, `chore`, `perf`, `release`
- **vai:** `pm`, `gd`, `art`, `dev`, `qa`

## Nhịp một phiên làm việc
1. Đầu phiên: tạo nhánh `session/<yyyy-mm-dd>-<chủ-đề>` từ `main`.
2. Mỗi task xong một commit (GD sửa số → `balance(gd)`, ART thêm ảnh → `art(art)`, DEV → `feat(dev)`/`fix(dev)`, QA thêm test → `test(qa)`).
3. Trước khi gộp: chạy đủ bộ kiểm tra trong README, ghi kết quả vào commit `test(qa)`.
4. Cuối phiên: cập nhật `docs/` (changelog, QA report) bằng commit `docs(pm)`, gộp về `main`, gắn tag phiên bản nếu phát hành (`v2.0`).
