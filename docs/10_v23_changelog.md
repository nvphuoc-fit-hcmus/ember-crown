# CHANGELOG v2.3 "Đế Vương" — Ember Crown (13–14/12/2026, 23:00 → đêm)

_Tiếp theo `09_v22_changelog.md`._

## Sửa lỗi do chủ dự án báo
| Bug | Mức độ | Khâu gốc | Mô tả | Sửa |
|---|---|---|---|---|
| BUG-v22-03 | Critical | DEV | Đột kích với 16 binh chủng/43.000 quân: loạt bắn mở màn diệt sạch địch, slow-mo kết liễu không trả về + quá nhiều hình → trận đứng ở Hiệp 1 | Slow-mo/kết thúc/bảng kết quả hẹn theo đồng hồ thật; một bên bị diệt → kết thúc sau 1,8 giây; đội hình đông xếp theo cột binh chủng, ít hình hơn |
| BUG-v22-04 | Critical | DEV | Xem lại trận cũ: bảng kết quả không hiện, nút Bỏ qua vô tác dụng (cờ `_resShown` còn sót khi cảnh Battle được tái sử dụng) | Reset cờ trong `init()`; Bỏ qua khi trận đã xong → hiện lại bảng; try/catch bảng kết quả; chốt an toàn 45 giây |

## Art — chất lượng hình ảnh (ưu tiên số 1 theo yêu cầu)
| Hạng mục | Khâu | Nội dung |
|---|---|---|
| Công cụ | ART | Real-ESRGAN x4plus chạy CPU (`tools/sr_batch.py`, `tools/sr_bg.py`) thay cho phóng to bicubic từ thumbnail Figma 256px |
| Bản đồ thế giới | ART | 2 lượt ×16 cho 3 vùng rồi ghép lại: 4096×2420, hết vỡ khối |
| Nền thành | ART | Làm nét ×16 + trộn lớp nét cọ tần số cao từ bản vẽ tay cũ + CLAHE: cỏ, đường đất rõ nét |
| Nền trận / tiêu đề | ART | 2400px |
| Sprite | ART | 31 ảnh từ thumbnail (9 diện mạo thành trì, lính T2–T4, công trình, điểm bản đồ) + 19 ảnh nguồn 512–768px (anh hùng, lính T1, 6 quái, 5 công trình gốc) + 3 mỏ tài nguyên |

## Tính năng
| Hạng mục | Khâu | Nội dung |
|---|---|---|
| Tài khoản | DEV | Đăng ký / đăng nhập / đăng xuất ở màn tiêu đề; mật khẩu băm SHA-256 + muối; mỗi tài khoản một bản lưu; tài khoản đầu tiên nhận tiến trình khách; vẫn có Chơi thử (khách). Lưu trên trình duyệt (trang tĩnh, chưa có máy chủ) |
| Hồ sơ | GD/DEV | Chip ảnh đại diện trên HUD; 14 ảnh đại diện, 8 khung (Gỗ → Thần Long, mở theo Lâu Đài/VIP hoặc 💎), 8 huy hiệu theo thành tích |
| VIP 0–30 | GD | Miễn phí (điểm danh 40 + chuỗi tới +30, rương hoạt động 100 +25, mốc tuần +30, phụ tuyến +10) dừng ở VIP 8 = 5.000 điểm (~2 tháng chơi đều); VIP 9–30 cần điểm nạp (VIP 30 = 2,25 triệu). Mỗi cấp +0,5% công/thủ, +0,4% máu, −1% thời gian xây/luyện, +60 giây miễn phí tăng tốc; thợ xây ở VIP 6/18, đoàn quân ở VIP 10/22; 💎 mỗi ngày từ VIP 5; quà từng cấp |
| 💎 Kim cương | GD/DEV | Tiền tệ cao cấp: xong ngay việc xây (1💎/phút), đổi vật phẩm, mua khung; 6 gói nạp **mô phỏng** (×2 lần đầu, không thu tiền thật) |
| Chiến lực % | DEV | Bảng % công/thủ/máu cho 4 binh chủng theo nguồn (nghiên cứu, VIP, vật phẩm, trang bị) — buff VIP áp vào trận thật |
| Ít chữ | DEV | Thanh trạng thái dạng ảnh + đồng hồ; ẩn mô tả nhiệm vụ; trận chỉ hiện bậc + số lượng; thành nhìn xa chỉ hiện huy hiệu cấp |

**Kiểm tra:** desktop 98/98 PASS (gồm tài khoản S42, VIP S41); mobile — xem báo cáo QA.

## Đợt đêm (00:00–01:30)
| Hạng mục | Khâu | Nội dung |
|---|---|---|
| BUG-v23-01 | Major · DEV | Điện thoại: Đồng Lúa nằm dưới thẻ nhiệm vụ, tutorial chỉ vào chỗ bị che → nới biên camera + dải đất phản chiếu phía trên |
| BUG-v23-02 | Major · DEV | Điện thoại: thanh thao tác nhanh đè lên nút trong bảng (Chiêu mộ) → ẩn khi có bảng |
| Art | ART | Bản đồ thế giới + nền thành trộn lớp nét cọ lên bản Real-ESRGAN; 3 mỏ tài nguyên làm nét |
| QA | QA | desktop 98/98, mobile 98/98 (ảnh chụp toàn bản đồ trên GPU phần mềm chậm → bọc timeout, không ảnh hưởng game) |
