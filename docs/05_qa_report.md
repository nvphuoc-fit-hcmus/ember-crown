# Báo cáo QA — Ember Crown v1.1 (regression cuối, 13/12/2026 15:12)

*Vai trò: QA Tester · Công cụ: Playwright + Chrome (1280×760 và 390×844), bot Node.js không cheat, sim cân bằng, đo FPS, test di chuyển bản lưu*

## Tổng quan
| Hạng mục | Kết quả |
|---|---|
| Kịch bản UI desktop | **47/47 PASS** |
| Kịch bản UI mobile | **47/47 PASS** |
| Sim cân bằng (khắc chế, trại 1–10, 4 thành trì) | **PASS** |
| Bot phá đảo không cheat (3 lượt) | **38,0 / 46,8 / 43,8 phút** (DoD ≤ 60) |
| Lỗi console | **0** |
| Bản lưu v1.0 → v1.1 | **PASS**, không mất tiến trình |
| FPS (GPU phần mềm) | Thành 18,9 · Bản đồ 17,2 · Trận 15,3 (máy có GPU cao hơn nhiều) |
| Tải tới màn tiêu đề | 1,25s |

## Definition of Done gốc (v1.0)
DoD-01 → DoD-13: **tất cả PASS** (giữ nguyên qua 15 sprint).

## DoD theo sprint (v1.1)
| Sprint | Tiêu chí | Kết quả |
|---|---|---|
| 1 | Chạm thu hoạch, bậc công trình hiển thị | PASS |
| 2 | Tuyệt kỹ trong trận, nghiên cứu áp chỉ số | PASS |
| 3 | 26 âm thanh nạp đủ, 2 thanh âm lượng | PASS |
| 4 | ≥ 12 thành tựu, Truy nã xoay vòng | PASS (18 thành tựu) |
| 6 | Nút Đi đúng mục tiêu, đề xuất đội hình | PASS |
| 7 | Cảnh báo + trận phòng thủ đột kích | PASS |
| 8 | Chào mừng trở lại, sao lưu/khôi phục, phím tắt | PASS |
| 11 | Mặc trang bị, buff vào trận | PASS |
| 12 | Cổng Tro Vô Tận, ghi kỷ lục | PASS |
| 13 | 20 ô, đủ texture, Chợ, Lò Rèn, Bệnh Viện, khóa theo Lâu Đài | PASS |
| 14 | ≥ 20 trại, ≥ 14 mỏ, thám hiểm Di Tích | PASS (25 trại, 16 mỏ) |
| 15 | 3 việc vặt, nhận thưởng và thay việc mới | PASS |

## Bug đã chặn trước phát hành (v1.1)
BUG-017 → BUG-024: 4 Critical/Major lỗi logic (trận thứ hai đứng hình, bong bóng thoại chặn nút, ảnh công trình chưa nạp, bản lưu cũ thiếu trường), 2 Major cân bằng (đột kích làm kẹt tiến trình sau mở rộng, thử thách hậu kết quá dốc), còn lại Minor. Chi tiết trong CHANGELOG.

## Bug còn mở
| ID | Mức độ | Khâu | Mô tả |
|---|---|---|---|
| ART-1 | Minor | ART | 13 ảnh đang là bản phóng to từ thumbnail 256px (5 công trình mới, Di Tích, Sảnh Anh Hùng, Nhà Kho, trại, thành trì, Thành Tro, 3 mỏ, ảnh tiêu đề) do Figma Starter khóa lượt gọi và mạng chặn `www.figma.com`. Ba ảnh nền đã được vẽ lại chi tiết |
| UX-1 | Polish | DEV | Emoji hiển thị theo font của thiết bị |

## Kết luận gate
**PASS → RELEASE v1.1.** Không còn bug Critical/Major mở.
