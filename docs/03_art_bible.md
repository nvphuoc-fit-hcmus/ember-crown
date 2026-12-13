# Art Bible — Ember Crown

*Vai trò: Artist / Animator / Audio*

## Phong cách
- Tranh vẽ tay bán tả thực (painterly semi-realistic) kiểu game chiến thuật mobile cao cấp, màu bão hòa, ánh viền vàng ấm.
- **Phe ta (Valeria):** đỏ thẫm, vàng kim, thép sáng, biểu tượng ngọn lửa vàng.
- **Binh đoàn Tro:** đen than, xám tro, nứt dung nham cam, đầu lâu đỏ.
- Nhân vật: toàn thân, góc 3/4. Quân ta quay phải, địch quay trái.
- Công trình: isometric 3/4 nhìn từ trên, nắng từ góc trên trái, đế cỏ vuông gọn.

## Prompt gốc (dùng chung để giữ đồng bộ)
> Premium fantasy strategy game … art, hand-painted semi-realistic digital painting, rich saturated colors, warm golden rim light, crisp clean silhouette, highly detailed. Subject: … Isolated on a perfectly flat solid pure magenta #FF00FF background, no shadow, no text.

Nhân vật có màu đỏ/tím dùng nền xanh lá #00FF00 để tránh mất màu khi tách nền.

## Hậu kỳ (`tools/process_art.py`)
Tách nền chroma (magenta/xanh) hoặc flood-fill nền trắng → unmix màu viền → khử tràn màu → co mép 1px → cắt sát → resize → WebP q88.

## Animation (procedural, trong `src/scenes.js`)
| Tên | Mô tả | Dùng ở |
|---|---|---|
| Thở (idle) | scaleY ±1.2%, 1.6–2.2s, Sine | Công trình, quân, trùm |
| Thi công | Giàn giáo + bụi khói + búa gõ | Công trình đang nâng cấp |
| Ăn mừng | Nổ hạt vàng 60 + bật scale 1.08 + chữ "Cấp X!" | Xây xong |
| Sản xuất | Chữ "+N 🌾" bay lên mỗi 5s | Nông Trại, Xưởng Gỗ, Mỏ |
| Lửa Lâu Đài | Hạt lửa ADD liên tục | Lâu Đài |
| Hành quân | Token nhún + đường chấm | Bản đồ |
| Cận chiến | Lao lên 260ms, giữ 120ms, lùi về, tia lửa | Kiếm Sĩ, Kỵ Binh, Orc, Sói |
| Mưa tên | 6 mũi tên bay parabol | Cung Thủ, Cung Xương |
| Cầu lửa | Quả cầu + vệt hạt + nổ | Pháp Sư, Pháp Sư Tro, Hắc Long |
| Trúng đòn | Tint đỏ nhạt 140ms, chớp sáng, giật lùi, số sát thương bay lên (✦ = khắc chế) | Mọi đội hình |
| Tử trận | Xoay 70°, rơi, mờ dần | Lính bị hạ |

## Âm thanh (`tools/make_audio.py`, tổng hợp 100% bằng code)
- 16 SFX: click, build, complete, coin, train, sword, arrow, magic, hit, error, levelup, victory, defeat, march, roar, quest.
- 3 nhạc lặp: thành (D dorian, lute + sáo, 84 BPM), chiến trận (A minor, trống taiko + dây + kèn, 132 BPM), tiêu đề (pad + kèn đồng, 70 BPM).
- Peak −1 đến −4 dBFS, không clip; nhạc ở mức 36–42% so với SFX.

## Trạng thái asset (v1.1)
| Nhóm | Nguồn | Ghi chú |
|---|---|---|
| 4 anh hùng/cố vấn, 4 quân ta, 6 quân địch + trùm, 6 công trình gốc | Figma AI, PNG 512–768px | Đạt chuẩn |
| Nền thành (3400×2271), bản đồ (3000), chiến trường | Figma thumbnail + 54.000–437.000 nét cọ vẽ bằng cairo (`tools/paint_detail.py`) | Đạt — chất tranh vẽ tay |
| 5 công trình mới (Chợ, Tháp Canh, Lò Rèn, Cổng Thành, Bệnh Viện), Di Tích, Sảnh Anh Hùng, Nhà Kho, trại, thành trì, Thành Tro, 3 mỏ, ảnh tiêu đề | Thumbnail 256px phóng to | **Tạm** — thay khi Figma mở (node 1:21–1:26, 1:30, 8:2–8:6, 10:2), giữ nguyên tên file |
| Trang trí bậc, ô đất, giàn giáo | Vẽ bằng code, bake thành texture | Đạt |
| 16 + 5 SFX, 3 nhạc, 2 âm nền | Tổng hợp bằng code (`tools/make_audio.py`), OGG + MP3 | Đạt |
