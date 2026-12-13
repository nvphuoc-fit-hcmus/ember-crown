# CHANGELOG v2.2 "Quy Hoạch" — Ember Crown (13/12/2026, 21:10–23:10)

_Tiếp theo `08_v21_changelog.md`. Nhánh: `session/2026-12-13-quy-hoach-thanh` → `main`._

## S1 — Thao tác nhanh
| Hạng mục | Khâu | Nội dung |
|---|---|---|
| 🌾 Thu tất cả | DEV | Một chạm gom tài nguyên chờ trên mọi công trình sản xuất (bỏ qua công trình đang nâng, báo khi kho đầy) |
| ⚡ Nâng cấp nhanh | GD/DEV | Lấp đầy thợ rảnh theo ưu tiên: Lâu Đài → công trình là điều kiện của Lâu Đài → Cổng Thành → Nhà Kho → Doanh Trại → các công trình còn lại (cấp thấp trước); thiếu tài nguyên thì tự thu hoạch rồi thử lại |
| 🤖 Tự động xây | DEV | Bật/tắt; thợ rảnh là nâng tiếp theo cùng thứ tự. Khi vắng mặt, game tua lại từng mốc xây xong để xây nối tiếp (vắng 3 giờ + dư tài nguyên → ~250 lượt nâng) |
| UI | DEV | Thanh 3 nút ở đáy màn hình thành, chấm đỏ số công trình chờ thu / số thợ rảnh |

## S2 — Quy hoạch thành
| Hạng mục | Khâu | Nội dung |
|---|---|---|
| Lâu Đài | ART/DEV | Rộng 520px ở trung tâm, lớn dần tới ~730px ở cấp 40 — luôn là công trình to nhất (các công trình khác 240px) |
| 5 khu | GD/ART/DEV | 👑 Hoàng Cung (Lâu Đài, Sảnh Anh Hùng, Cổng Thành phía trước) · ⚔️ Khu Quân Sự (Doanh Trại, Tháp Canh, Bệnh Viện, Lò Rèn) · 💰 Thương Khố & Mỏ Vàng (Nhà Kho, Chợ, 3 Mỏ) · 🌾 Đồng Lúa (4 Nông Trại) · 🪵 Rừng Gỗ (4 Xưởng Gỗ). Mỗi khu có nền màu nhẹ, viền nét đứt, biển tên |
| Bảng khu | DEV | Chạm biển tên mở bảng khu: cấp, chi phí, trạng thái từng công trình; nâng từng cái hoặc "Nâng cả khu" (cấp thấp trước) |

## S3 — Mở rộng bản đồ
| Hạng mục | Khâu | Nội dung |
|---|---|---|
| Kích thước | GD/ART | 4600×2700 → 6600×3900 (gấp ~2 lần diện tích); toạ độ cũ giữ nguyên, thêm đất mới phía Đông (dung nham hắc thạch) và phía Nam (thảo nguyên vàng, hẻm núi đỏ); tốc độ hành quân 223 → 260 |
| Art | ART | 2 ảnh Figma + 690.000 nét cọ, ghép mềm với nền cũ (4300px) |
| Nội dung | GD | 42 trại (vùng xa ≥3600px là trại cấp 11–30), 28 mỏ (mỏ xa nhiều tài nguyên hơn), 4 vùng mới, 3 Di Tích mới (cấp 15/20/25) |
| Thành trì mới | GD | Pháo Đài Hắc Hỏa (15) → Hẻm Xương Rồng (22) → Ngai Lửa Vĩnh Hằng (30, Long mẫu); mở sau Thành Tro; sương mù phía Đông tan khi hạ Thành Tro; 3 nhiệm vụ phụ tương ứng |
| Cân bằng | GD | Sim: thắng với Lâu Đài kỳ vọng +5, hao 16% / 15% / 33% |

## Bug
| Bug | Mức độ | Khâu gốc | Mô tả | Sửa |
|---|---|---|---|---|
| BUG-v22-01 | Major | DEV | Bấm nút giao diện (ví dụ "Nhận thưởng") đè lên công trình → Phaser nhận cú nhả chuột qua window và mở nhầm công trình bên dưới (lộ ra khi Nông Trại IV nằm dưới thẻ nhiệm vụ) | Chỉ nhận khi cả nhấn và nhả đều trên canvas |
| BUG-v22-02 | Minor | DEV | `screenRectOf` dùng worldView (cập nhật trễ 1 khung) | Tính từ scroll + zoom |

**Figma AI:** 2 lượt (2 vùng đất mới).
