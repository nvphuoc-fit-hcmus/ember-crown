# Kế hoạch 3 giờ cải thiện — Ember Crown v1.1

*Vai trò: PM · 13/12/2026, 12:50 → 15:50 · Mỗi sprint đi trọn PM → GD → Art/Audio → Dev → QA, lỗi quay về đúng khâu gốc.*

## Mục tiêu
Nâng game từ "chạy được, đủ tính năng" lên "có cảm giác của một game chiến thuật mobile thật": xây dựng đã tay hơn, chiến thuật có chiều sâu hơn, âm thanh và hiệu ứng dày hơn, có nội dung giữ chân người chơi. Không làm giảm các DoD đã đạt.

## Sprint
| # | Giờ | Chủ đề | Hạng mục chính | DoD mới của sprint |
|---|---|---|---|---|
| 1 | 12:55–13:35 | Cảm giác xây dựng | Thu hoạch bằng chạm (bong bóng tài nguyên trên công trình, icon bay về HUD), số trên HUD chạy tăng dần, công trình đổi diện mạo theo bậc 4/7/10 (viền vàng, cờ, hào quang), bảng công trình có thanh tiến bậc | S1-1 chạm thu hoạch hoạt động; S1-2 nhìn ra bậc công trình; S1-3 bot ≤ 60 phút |
| 2 | 13:35–14:15 | Chiều sâu chiến thuật | Kỹ năng chủ động của anh hùng trong trận (Aldric: Tường Khiên, Sylra: Bão Tên, Morwen: Mưa Thiên Thạch) có cut-in; Học Viện + 6 nghiên cứu; Bệnh Viện hồi thương binh | S2-1 kỹ năng hiện trong trận và tác động kết quả; S2-2 nghiên cứu áp vào chỉ số; S2-3 sim + bot PASS |
| 3 | 14:15–14:50 | Âm thanh & hiệu ứng | Âm thanh nền thành và bản đồ, nhạc lặp không vấp (OGG + MP3), thanh âm lượng nhạc/SFX riêng, hiệu ứng trận (rung, zoom, slow-mo đòn kết liễu), SFX mới cho kỹ năng | S3-1 hai thanh âm lượng; S3-2 không clip; S3-3 0 lỗi console |
| 4 | 14:50–15:25 | Nội dung & giữ chân | Thành tựu + bảng thống kê, Truy nã (trại thưởng lớn xoay vòng), thêm nhiệm vụ phụ; thử lại Figma để thay 10 ảnh tạm | S4-1 ≥ 12 thành tựu; S4-2 truy nã xoay vòng; S4-3 ảnh mới (nếu Figma mở) |
| 5 | 15:25–15:50 | Regression & phát hành | QA toàn bộ desktop + mobile, bot DoD-09, kiểm FPS, cập nhật trang game, tài liệu, CHANGELOG | Toàn bộ DoD cũ + mới PASS |

## Quy tắc
- Mỗi sprint kết thúc bằng một bản build chạy được và đã qua QA. Nếu hết giờ mà chưa qua QA thì cắt hạng mục, không phát hành bản lỗi.
- Data mới đi qua `tools/make_data.py`, sim cân bằng và bot phải PASS trước khi Dev nhận.
- Mọi thay đổi ghi vào CHANGELOG theo vòng.

## Cập nhật 13:15 — kéo dài backlog
Sprint 1–4 xong lúc 13:14, sớm ~2 giờ so với kế hoạch. PM bổ sung backlog để dùng hết 3 giờ:

| # | Chủ đề | Hạng mục |
|---|---|---|
| 5 | Thế giới sống động | Lính tuần tra và dân làng đi lại trong thành, bản đồ có sương mù chưa khám phá (mở dần theo thành trì), tên vùng đất, đường đi |
| 6 | Dẫn đường nhiệm vụ | Nút "Đi" trên thẻ nhiệm vụ đưa thẳng tới công trình/mục tiêu cho cả 20 nhiệm vụ; gợi ý đội hình khắc chế trong bảng xuất chinh |
| 7 | Đột kích | Binh đoàn Tro tấn công Emberhold định kỳ sau khi phá Đồn Gai: phòng thủ bằng quân trong thành, thắng nhận thưởng, thua mất tài nguyên |
| 8 | Regression & phát hành v1.1 | QA toàn bộ, đo FPS, bot DoD-09, tài liệu, cập nhật skill quy trình |
