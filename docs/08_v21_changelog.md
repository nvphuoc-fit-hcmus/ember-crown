# CHANGELOG v2.1 "Chinh Chiến" — Ember Crown (13/12/2026, 19:25–21:00)

_Tiếp theo `07_v2_changelog.md`. Nhánh: `session/2026-12-13-su-kien-giao-chien` → `main`._

## S1 — Vật phẩm buff
| Hạng mục | Khâu | Nội dung |
|---|---|---|
| 9 vật phẩm | GD | Lệnh Công Kích (+20% công/30p), Khiên Thép Bất Hoại (+20% thủ), Huyết Tửu Chiến Binh (+15% máu), Kèn Hành Quân (+50% tốc độ hành quân), Bùa Mùa Màng (+25% sản lượng/60p), Đồng Hồ Cát 5p/60p, Rương Tài Nguyên, Rương Hoàng Gia (tài nguyên ×3 + trang bị Sử thi+ + 2 buff) |
| Quy tắc | GD | Dùng lại cùng loại cộng dồn thời gian (tối đa 24h); giá ×1,1/cấp Lâu Đài (trần ×40); rơi: trại 25%, đột kích 30%, truy nã/thành trì/di tích 100% |
| Chiến đấu | DEV | Buff áp vào trận tấn công (tính theo lúc tới nơi), phòng thủ đột kích, bản xem trước và đề xuất đội hình |
| Art | ART | 1 tấm Figma 4×2 → 8 icon (tools/slice_icons.py) |
| UI | DEV | Nút 🎒 (B), Túi đồ / Cửa hàng, thanh buff góc phải có đồng hồ, hàng "Buff trước trận" trong bảng xuất chinh |

## S2 — Sự kiện ngày / tuần
| Hạng mục | Khâu | Nội dung |
|---|---|---|
| Hằng ngày | GD/DEV | 6/9 nhiệm vụ ngày ngẫu nhiên, chỉ tiêu theo cấp Lâu Đài; điểm hoạt động mở rương 20/40/60/80/100 (100 = Rương Hoàng Gia); làm mới lúc nửa đêm |
| Điểm danh | GD/DEV | Lịch 7 ngày, ngày 7 Rương Hoàng Gia + trang bị Sử thi |
| Sự kiện tuần | GD/DEV | Luân phiên Tuần Săn Quái / Kiến Thiết / Luyện Binh, 5 mốc, chỉ tiêu ×(1+0,06×(cấp−1)); đổi mỗi thứ Hai |
| Vòng Quay Tro Tàn | GD/DEV | 8 ô có trọng số (Rương Hoàng Gia 3%), 1 lượt miễn phí/ngày, lượt thêm 300 Vàng × hệ số cấp |
| Thương Nhân Lữ Hành | GD/DEV | 3 món giảm 40–60%, mua 1 lần, đổi hàng mỗi 4 giờ |

## S3/S6 — Giao chiến
| Hạng mục | Khâu | Nội dung |
|---|---|---|
| Tới nơi | DEV/ART | Camera lia tới mục tiêu, vòng xung kích + tia lửa + rung, băng rôn GIAO CHIẾN! / THÀNH BỊ TẤN CÔNG!; trận xếp hàng chờ không chồng nhau |
| Trong trận | DEV/ART | Thanh đối đầu VS (chân dung, anh hùng, thanh máu tổng, số quân, buff & trang bị), 10 chấm hiệp; mở màn 2 dải băng lao vào + chữ VS; cut-in kỹ năng gradient + vệt tốc độ; bụi khi xông lên; số sát thương nảy, nhãn KHẮC CHẾ! |
| Kết quả | DEV | Ruy băng thắng/thua, 1–3 sao theo tổn thất, khung VS, tóm tắt, thẻ từng binh chủng (còn lại/tử trận/sát thương), MVP, thẻ phần thưởng (tài nguyên, XP, trang bị, vật phẩm) |
| Bản đồ | DEV | Biểu tượng đoàn quân dùng ảnh quân bậc cao nhất, vòng màu theo bậc, hào quang T3+, cờ T·tổng quân |

## S4/S7b — Nhiệm vụ
| Hạng mục | Khâu | Nội dung |
|---|---|---|
| Chương 2 "Đế Chế Trỗi Dậy" | GD | 19 nhiệm vụ chính (21–39) dẫn tới Lâu Đài 40: quân T2/T3/T4 đúng bậc, trại 12/20/25/30, 20 cấp nghiên cứu, 6 Di Tích, Thử Thách đợt 5; màn giới thiệu chương |
| Phụ tuyến | GD/DEV | 22 nhiệm vụ phụ (Kinh tế / Quân sự / Khám phá) mở theo cấp Lâu Đài 2→32; gộp với Việc vặt trong nút 📋 (V) |
| Đổi tên | GD | Thần Tiễn Hoàng Kim (cung T3), Pháp Sư Băng Thép (pháp T2), Đại Pháp Sư Thái Dương (pháp T3) cho khớp art |

## Bug / chỉnh sửa trong phiên
| Bug | Mức độ | Khâu gốc | Mô tả | Sửa |
|---|---|---|---|---|
| BUG-v21-01 | Minor | QA | Test bấm "Bỏ qua" đúng lúc trận vừa kết thúc → bảng kết quả chặn click (race) | Bỏ qua bước bấm nếu bảng đã lên |
| BUG-v21-02 | Minor | DEV | Nhãn "T1" thừa trên quân bậc 1 trong trận | Chỉ hiện từ T2 |
| BUG-v21-03 | Minor | DEV | Chữ CHIẾN THẮNG của Phaser lộ sau bảng kết quả | Mờ đi khi bảng hiện |
| BUG-v21-04 | Major | DEV | Thanh VS tràn màn hình trên điện thoại | `min-width:0`, thu nhỏ chữ/chân dung |
| BUG-v21-05 | Minor | ART | Dải cut-in kỹ năng lộ viền vàng thành khối phẳng | Tăng độ đục gradient |
| BUG-v21-06 | Minor | DEV | Toast che tiêu đề bảng đang mở | Toast xuống đáy khi có bảng |

**Kiểm tra:** desktop 80/80, mobile 80/80, balance PASS, bot phá đảo 26–38 phút (5 lượt), FPS không đổi.
**Figma AI:** 1 lượt (tấm icon vật phẩm).
