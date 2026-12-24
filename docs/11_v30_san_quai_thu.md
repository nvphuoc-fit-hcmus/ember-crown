# v3.0 "Săn Quái Thú" — thiết kế và thay đổi (24/12/2026)

## Vì sao
Đánh quái trước đây chỉ là bấm rồi xem. Tham khảo War and Order (thể lực, thưởng hạ lần đầu, kính lúp tìm quái, hội quân) và Rise of Kingdoms (đánh liên hoàn giảm phí, pháo đài phải hội quân). Chỉ mượn cơ chế; tên, tranh, nhạc là bản gốc.

## Vòng chơi
Tìm quái (🔍) → xuất quân (tốn thể lực) → **Chạm trán** → tự tay đánh hoặc để phó tướng → hạng S/A/B → **Săn tiếp** không về thành (mỗi lần giảm 2 thể lực, thấp nhất 4) → về thành mang thưởng.

| Quái thú | Nên mang | Đòn 🛡️ đỡ | Chiêu 🐎 phá | Dấu Ấn mỗi bậc |
|---|---|---|---|---|
| Cổ Thụ Oán Hồn | Pháp Sư | Rễ Đập Đất | Hút Nhựa Sống (hồi máu) | Toàn quân +1% Máu |
| Nữ Hoàng Bọ Cạp | Bộ Binh | Ngòi Đỏ Bổ Xuống | Nọc Cháy (bỏng) | Cung Thủ +2% Công |
| Sư Ưng Lôi Vũ | Cung Thủ | Bổ Nhào | Triệu Lôi (bỏng) | Kỵ Binh +2% Công |
| Băng Khổng Lồ | Pháp Sư | Búa Băng | Gió Buốt (chậm hồi chiêu) | Toàn quân +1% Thủ |
| Đầm Lầy Ngũ Đầu | Kỵ Binh | Năm Hàm Táp | Mọc Đầu (hồi máu) | Pháp Sư +2% Công |
| Dung Nham Cự Thạch | Cung Thủ | Nắm Đấm Núi | Phun Trào (bỏng) | Bộ Binh +2% Công |

- **Trận đánh:** vòng đỏ khép → khiên; vòng xanh → Kỵ Binh; thanh vàng cạn → vỡ thế 5 giây, sát thương ×1,7, chạm 3 điểm yếu; dưới 30% máu quái nổi giận.
- **Thể lực:** tối đa 120 (+2 mỗi cấp VIP), hồi 1 mỗi 2,5 phút; Bình Tinh Lực +50; 40 đá quý +60.
- **Mở khóa:** săn ở Lâu Đài 3, hang ổ ở Lâu Đài 8. Phải hạ lần lượt từng cấp, 30 cấp.
- **Hang ổ:** 3 hang, hội quân 40 giây với 3 lãnh chúa **do máy điều khiển** (giao diện ghi rõ), 4 giờ quay lại.
- **Trại quái:** đánh liên hoàn ×3/×5.
- **Thú Đồng Hành (v3.1):** Dấu Ấn của một loài đủ 2 bậc (4 dấu) thì thuần hóa được trong Sổ Tay. Mỗi lúc theo một con: đi cùng đoàn quân, ra đòn mỗi 15 giây khi săn, +3% công cho mọi trận.
- **Đội hình (v3.1):** 3 ô lưu nhanh, nút 25% / 50% / Tối đa.

## Cân bằng (tools/hunt_sim.js, 40 trận mỗi loài)
| Tình huống | Tỉ lệ thắng | Mục tiêu |
|---|---|---|
| Không bấm gì, ngang sức | 0% | ≤10% |
| Phó tướng, mạnh hơn 25% | 85% | ≥70% |
| Người chơi giỏi (máy giả lập), ngang sức | 95% | ≥75% |
| Người chơi giỏi, chỉ có 60% sức | 25% | ≤35% |

## Hình ảnh
- Sprite: thay nguồn 256px bằng ảnh gốc ~800px. Riêng Long Kỵ Sĩ, mỏ lúa và mỏ vàng vẫn dùng bản làm nét cũ (chưa lấy được ảnh gốc trọn khung).
- Canvas vẽ theo mật độ điểm ảnh của máy (tối đa 2×); đổi được trong Tùy chọn → Hình ảnh.
- Bản đồ: 12 ô vẽ 1:1; vùng xanh dựng lại bằng cỏ sạch + khoảng 1.660 cây rời; mây và chim bay.

## App
`mobile/` (Capacitor 8). Xem `docs/store/LEN_STORE.md`.

## Kiểm thử
- QA tổng 98/98 trên máy tính và 98/98 trên điện thoại; săn quái 27/27.
- Bản app chơi thử trên máy Android 16 ảo, tắt mạng: mở game, vào thành, bản đồ, trận săn, nút Back, tắt rồi mở lại còn bản lưu.
- **Chưa làm:** thử trên điện thoại thật, đo pin/nhiệt/RAM trên máy yếu, chạy bản iOS trên iPhone.
