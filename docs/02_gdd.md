# GDD — Ember Crown: Vương Miện Tro Tàn

*Vai trò: Game Designer · Nguồn số liệu: `data/gamedata.json` (JSON thắng nếu lệch với tài liệu này)*

## 1. Core loop
```
Tài nguyên tự sinh ─▶ Nâng công trình ─▶ Luyện quân / Chiêu mộ anh hùng
       ▲                                          │
       │                                          ▼
 Phần thưởng + XP ◀── Đánh trận ◀── Hành quân trên Bản đồ thế giới
```
Vòng ngoài: chuỗi 20 nhiệm vụ chính dẫn người chơi từ Emberhold đổ nát tới trận chiến với Hắc Long.

## 2. Tài nguyên
| Tài nguyên | Nguồn | Dùng cho |
|---|---|---|
| Lương thực | Nông Trại, trại quái, ruộng hoang | Quân, công trình |
| Gỗ | Xưởng Gỗ, trại quái, rừng cổ thụ | Công trình, Cung Thủ |
| Vàng | Mỏ Vàng, trại quái, mạch vàng | Anh hùng, Kỵ Binh, Pháp Sư, tăng tốc |

Sức chứa tối đa = `4000 × 1.6^(cấp Nhà Kho − 1)`. Sản lượng/phút = `base × L × (1 + 0.15(L−1))`, base: Lương thực/Gỗ 125, Vàng 38.

## 3. Công trình (7 loại, cấp 1–10)
- Giá lên cấp L = `base × 1.5^(L−1)`, thời gian = `baseTime × 1.38^(L−1)` giây.
- **2 thợ xây** chạy song song. Còn dưới 15 giây được **tăng tốc miễn phí**; trên mức đó tăng tốc tốn 0.5 Vàng/giây.
- Không công trình nào vượt cấp Lâu Đài (trừ chính Lâu Đài).

| Công trình | Hiệu ứng |
|---|---|
| Lâu Đài | Sức chứa hành quân = 100 + 70×L, số đoàn quân = 1 + ⌊L/4⌋. Khởi đầu cấp 2 |
| Nông Trại / Xưởng Gỗ / Mỏ Vàng | Sản xuất tài nguyên |
| Doanh Trại | Mở binh chủng (cấp 1/2/4/6), mỗi lượt luyện = 20 + 15L, nhanh hơn 6%/cấp |
| Sảnh Anh Hùng | Mở anh hùng (cấp 1/3/5), cấp anh hùng tối đa = cấp Sảnh |
| Nhà Kho | Sức chứa tài nguyên |

## 4. Quân & khắc chế
`Kiếm Sĩ ▶ Kỵ Binh ▶ Cung Thủ ▶ Kiếm Sĩ` (×1.6 sát thương). Pháp Sư đánh lan mọi đội hình, xuyên 50% phòng thủ.

## 5. Công thức chiến đấu (`src/combat.js`)
- Tối đa 10 hiệp, hai bên đánh đồng thời. **Hiệp 1** chỉ quân tầm xa (Cung Thủ, Pháp Sư) bắn loạt mở màn với 60% sức mạnh.
- Sát thương của một đội = `số lượng × tấn công × (×1.6 nếu khắc chế) × 40 / (40 + phòng thủ mục tiêu)`.
- Chọn mục tiêu theo trọng số: `số lượng × độ tiền tuyến × (×2.5 nếu là mục tiêu khắc chế)`. Tiền tuyến: Kiếm Sĩ 1.6, Kỵ 1.2, Cung 0.7, Pháp 0.6.
- Quân đánh lan chia sát thương theo tỉ lệ số lượng các đội địch.
- Hết 10 hiệp mà chưa phân thắng bại thì bên tấn công rút lui (tính là thua).
- 45% quân tử trận được cứu về (thương binh hồi phục).

## 6. Anh hùng
| Anh hùng | Mở | Kỹ năng (cấp 1 → +mỗi cấp) |
|---|---|---|
| Hiệp Sĩ Aldric | Sảnh 1, 100 Vàng | Kiếm Sĩ +20% thủ & máu (+4%), toàn quân +5% công (+1%) |
| Sylra Lá Bạc | Sảnh 3, 600 Vàng | Cung Thủ +25% công (+5%), Kỵ +10% (+2%) |
| Morwen Hỏa Thuật | Sảnh 5, 2000 Vàng | Pháp Sư +30% công (+6%), địch −10% thủ (−2%) |

Mỗi đoàn hành quân có thể có 1 anh hùng dẫn đầu, giúp +25 sức chứa/cấp. XP lên cấp = `60 × 1.5^(L−1)`.

## 7. Bản đồ thế giới (3300×1900)
- Emberhold nằm phía Tây. Có 14 trại quái (cấp tăng theo khoảng cách) và 9 điểm tài nguyên. Trại bị hạ sẽ hồi sinh sau 45 giây ở vị trí mới.
- 4 thành trì mở khóa tuần tự: Đồn Gai Đen → Pháo Đài Tro → Thành Lũy Gorthak → Thành Tro (Hắc Long).
- Hành quân: tốc độ 160 px/giây, tối thiểu 4 giây. Thu thập mất 12 giây, lượng thu = min(sức mang của quân, trữ lượng).

## 8. Nhiệm vụ & tutorial
20 nhiệm vụ chính. 5 nhiệm vụ đầu có **tutorial**: cố vấn Maren nói, mũi tên chỉ vào đúng nút/ô cần chạm, các thao tác khác vẫn dùng được (không khóa cứng).

## 9. UI flow
```
Tiêu đề ─▶ Thành (Emberhold)
             ├─ chạm công trình ─▶ Bảng công trình (Nâng cấp / Luyện quân / Anh hùng)
             ├─ HUD: tài nguyên, sức mạnh, hàng đợi thợ, nhiệm vụ, âm thanh
             └─ nút Bản đồ ─▶ Bản đồ thế giới
                              └─ chạm mục tiêu ─▶ Bảng mục tiêu ─▶ Chọn quân + anh hùng ─▶ Hành quân
                                                                    └─ đến nơi ─▶ Cảnh trận đánh ─▶ Báo cáo
```
Thông báo (toast) góc trên khi xây xong, luyện xong, quân về.

## 10. Lưu game
localStorage key `ember-crown-save-v1`, tự lưu mỗi 5 giây và mỗi khi có thao tác. Thời gian dùng timestamp thật, mở lại game sẽ tính bù tài nguyên và hàng đợi.

## 11. Kết quả mô phỏng cân bằng (`tools/balance_sim.js`)
- Khắc chế: cùng 6000 tài nguyên, cả 3 cặp khắc chế đều thắng, chiều ngược lại đều thua.
- Trại 1–10: đội hình kỳ vọng ở cấp Lâu Đài tương ứng thắng với mức hao hụt từ 5% (trại 1) tới 33% (trại 10).
- Thành trì: cả 4 thành trì đều đánh được. Hắc Long (9.000 máu, đánh lan) cần ≥ 85% sức chứa tối đa mới thắng.
- **Bot chơi trọn game không cheat** (`tools/bot_sim.js`): thắng Hắc Long sau **42 phút**.
