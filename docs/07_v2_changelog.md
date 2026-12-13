# CHANGELOG v2.0 "Đế Chế" — Ember Crown (17:30–20:30)

_Phần tiếp theo của `CHANGELOG.md` (v1.0–v1.1)._

## S1–S2 — Lâu Đài tới cấp 40, thành trì đổi diện mạo
| Hạng mục | Khâu | Nội dung |
|---|---|---|
| Trần cấp 40 | GD | Mọi công trình tối đa 40; đường cong 2 đoạn sau cấp 10 (giá ×1,21/cấp, thời gian ×1,07/cấp), sản lượng và kho tăng tiếp; bậc công trình V (20), VI (30), VII (40) |
| Điều kiện Lâu Đài | GD/DEV | Từ cấp 11 cần Doanh Trại, Nhà Kho, Cổng Thành; từ 21 thêm Bệnh Viện, Sảnh Anh Hùng; từ 31 thêm Tháp Canh, Lò Rèn |
| Thợ xây & đoàn quân | GD | Thợ thứ 3 ở Lâu Đài 15, thứ 4 ở 30; đoàn quân thứ 4 ở 20, thứ 5 ở 30 |
| 9 diện mạo thành trì | ART/DEV | Đồn Gỗ (1) → Pháo Đài Đá (5) → Thành Mái Đỏ (10) → Hoàng Thành Hào Nước (15) → Thành Sao Ngọc Bích (20) → Bạch Ngọc Cung (25) → Xích Long Điện (30) → Phượng Hoàng Kim Thành (35) → Vương Miện Tro Tàn (40); to dần theo cấp trên bản đồ, hào quang từ 20, tàn lửa từ 30 |
| Màn thăng bậc | DEV | "THĂNG BẬC THÀNH TRÌ" khi đổi diện mạo; quà Lâu Đài mỗi cấp, trang bị mỗi 5 cấp |
| QA | QA | Desktop 50/50, mobile 50/50; bot dài hạn tới cấp 40 |

## S3 — Bậc quân T1–T4 (theo phản hồi của chủ dự án lúc 18:15)
| Hạng mục | Khâu | Nội dung |
|---|---|---|
| 16 quân | GD | 4 binh chủng × 4 bậc, mở ở Doanh Trại 1/11/21/31; chỉ số ×1,55/bậc, giá ×1,6, sức mang ×1,2 |
| Nội tại | GD/DEV | T2 Giáp 8%; T3 Giáp 12% + Xuyên giáp 20%; T4 Giáp 15% + Xuyên 25% và tuyệt kỹ: Tường Lửa (bộ, giáp 30%), Mưa Tên Phượng Hoàng (cung, loạt mở màn ×1,8), Long Xung (kỵ, đánh ngay hiệp mở màn), Thánh Hỏa (pháp, xuyên 50%) |
| Art | ART | 12 ảnh mới trên Figma: T2 giáp thép bạc, T3 vàng hoàng gia, T4 hỏa long huyền thoại |
| Giao diện | DEV | Chip chọn bậc có ảnh, dòng nội tại, màn "Mở khóa quân bậc" khi Doanh Trại lên mốc; quân bậc cao có hào quang dưới chân trong trận |

## S4 — Nội dung cuối game
| Hạng mục | Khâu | Nội dung |
|---|---|---|
| Trại quái 30 cấp | GD/DEV | Trại Binh Đoàn Tro (1–10), Doanh Trại Tro Thiêu 🔥 (11–20), Thành Lũy Hắc Hỏa 💀 (21–30); quân ×1,18/cấp sau 10, thưởng ×1,2/cấp; trên bản đồ to hơn, nhuộm màu, có hào quang |
| Học Viện | GD | 15 cấp mỗi nghiên cứu, thêm Kiến Trúc Đế Chế (−3% thời gian xây/cấp) và Thủ Thành Bất Khuất (+3% thủ & máu/cấp) |
| Kho Ngầm | GD/DEV | Nhà Kho bảo vệ 2,5%/cấp sức chứa (tối đa 60%) khỏi bị cướp khi đột kích |
| Trần hiệu ứng | GD | Bệnh Viện tối đa 90% cứu thương, Lò Rèn giảm phí tối đa 75%, Tháp Canh tối đa +110s, Cổng Thành tối đa +100% |
| Thành tựu | GD | Diệt Hỏa Thiêu, Đồ Long Bá Chủ, Lãnh Chúa, Hoàng Đế Tro Tàn |

## Bug phiên v2
| Bug | Mức độ | Khâu gốc | Mô tả | Sửa |
|---|---|---|---|---|
| BUG-v2-01 | Major | DEV | (Chủ dự án báo) bảng công trình nhấp nháy mỗi giây vì vẽ lại cả khung | Khung tạo một lần, cập nhật bằng vá DOM; test giữ nguyên node sau 3s |
| BUG-v2-02 | Critical | DEV | Bản sửa đầu bỏ qua gắn sự kiện → nút Nâng cấp không phản hồi (regression bắt được) | Theo dõi trạng thái bind riêng |
| BUG-v2-03 | Major | GD | Ở cấp 40, Bệnh Viện cứu >100% thương binh, phí rèn âm | Đường cong 2 đoạn + trần |
| BUG-v2-04 | Minor | DEV | Bảng Nhà Kho hiển thị sai sức chứa sau cấp 10 | Dùng chung công thức `capAt` |
| BUG-v2-05 | Major | GD | Bot dài hạn kẹt Lâu Đài 30 vì luyện quân hết tài nguyên | Bot giữ quỹ cho mốc Lâu Đài kế tiếp |

**Kiểm tra:** desktop 59/59, mobile 59/59, balance PASS (trại 11–30 theo Lâu Đài kỳ vọng), bot chiến dịch 33 phút, bot dài hạn Lâu Đài 20 @72p · 30 @350p · 40 @770p.
