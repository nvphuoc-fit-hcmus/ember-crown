# v4.0 — Vương Quốc Bốn Mùa

Mục tiêu: người chơi luôn có việc mới theo **pha 4 giờ → ngày → tuần → tháng → dịp lễ**, nhân vật cử động, cửa hàng sẵn sàng nối thanh toán thật. Mọi con số nằm ở `tools/live_data.py`.

## 1. Học gì từ đối thủ (chỉ mượn cơ chế, tên và hình là của Ember Crown)

| Đối thủ | Cơ chế | Ở Ember Crown |
|---|---|---|
| Last War | Đua vũ trang 6 pha × 4 giờ, trùng chủ đề ngày ăn điểm đôi; đấu liên minh theo ngày | **Đua Lửa**, **Đấu Gia Tộc** (đối thủ là máy, ghi rõ) |
| Whiteout Survival | Vòng 4 tuần nối đuôi; ưu đãi theo chuỗi; phần khám phá treo máy | **4 sự kiện tuần**, **Chuỗi quà**, **Viễn Chinh** |
| Rise of Kingdoms | Sự kiện nhiều chặng, vòng quay, cửa hàng đổi quà | **Xếp hạng tuần 30 lãnh chúa**, **Cửa hàng lễ hội** |
| Thể loại 4X nói chung | Sổ mùa hai hàng quà, thẻ tháng, thợ xây thứ hai, gói theo mốc thành | **Sổ Mùa**, **Thẻ**, **Khế Ước Thợ Cả**, **Gói Đột Phá** |

## 2. Nhịp sự kiện
- **Đua Lửa**: 6 chủ đề, mỗi pha 4 giờ, lệch một ô mỗi ngày nên giờ chơi nào cũng gặp đủ chủ đề. 3 rương pha + 3 rương ngày.
- **Đấu Gia Tộc**: T2 khai thác · T3 xây · T4 nghiên cứu · T5 săn · T6 luyện · T7 chinh phạt · CN tổng lực. Thắng tuần thì tuần sau gặp gia tộc mạnh hơn (5 bậc).
- **Tuần**: Săn Quái → Kiến Thiết → Luyện Binh → Quái Thú, có bảng xếp hạng, quà gửi hòm thư.
- **Cuối tuần**: Mưa Vàng → Trăng Máu → Đại Công Trường → Trống Trận.
- **Tháng**: Sổ Mùa 30 cấp + chuyên cần 7/14/21/28 ngày (không cần liên tục).
- **13 dịp lễ**: Đêm Tuyết (18–30/12), Lửa Giao Thừa, Hội Xuân (Tết âm), Hoa Hồng, Nữ Vương, Trứng Rồng, Khải Hoàn, Thú Con, Mùa Hè, Cờ Hoa, Trăng Rằm (Trung Thu âm), Bí Ngô, Tri Ân. Hai lễ trùng ngày thì lễ ưu tiên cao cắt lễ kia. Ngày âm tính sẵn tới 2040.

### Độ khó
Mốc cuối của pha = số lượt của người chơi chăm × điểm mỗi lượt ở **đúng cấp thành** (`goal3` trong `src/live.js`). Mốc tuần = 1/3/6/11/18 lần mốc pha. Kiểm bằng `node tools/bot_sim.js long live`.

### Nguyên tắc
- Quà đã đạt mà chưa nhận luôn về **hòm thư** khi sự kiện đóng.
- Đếm giờ là giờ thật; gói hết hạn là hết, không tự gia hạn để hối thúc.
- Bảng xếp hạng và gia tộc đối thủ do máy điều khiển, ghi ngay trên màn hình.

## 3. Cửa hàng
| Nhóm | Gói |
|---|---|
| Một lần | Khởi Đầu 22.000₫ · Khế Ước Thợ Cả 109.000₫ (+1 thợ vĩnh viễn) · Khai Quốc 349.000₫ |
| Hằng ngày | Quà miễn phí · Sáng 22.000₫ · Trưa 49.000₫ · Tối 109.000₫ |
| Thẻ & quỹ | Thẻ Tuần 49.000₫ · Thẻ Tháng 109.000₫ · Sổ Mùa 109.000₫ · Quỹ Trưởng Thành 219.000₫ |
| Chuỗi quà | 9 bước, 6 bước miễn phí, mới mỗi thứ Hai |
| Gói Đột Phá | Lâu Đài 5/10/15/20/25/30/35, mỗi gói mở một lần trong 24 giờ |
| Lễ | Túi Quà Lễ 49.000₫ · Rương Đại Lễ 219.000₫ |

- `% giá trị` được **tính** từ bảng `WORTH`, không gõ tay.
- **Bản web là mô phỏng, không thu tiền.** Bản app ẩn mọi gói trả tiền (`EC_STORE`).
- Nối thật: vỏ app gọi `Store.setProvider({ id, purchase })`. `purchase(sku)` trả `{ ok, order, token }`; máy chủ phải xác minh token với Google/Apple trước khi `grant`. Một mã `order` chỉ phát quà một lần.
- Có giới hạn chi tiêu tháng và lịch sử giao dịch.
- Popup tự bật: tối đa một lần mỗi 10 phút, mỗi gói chỉ tự bật một lần, không chen vào trận đánh hay lúc bị đột kích. Gói đầu chỉ mời sau 15 phút chơi.

## 4. Viễn Chinh
100 ải / 10 vùng. Sức địch nội suy từ trại cấp 1 → 30, trùm mỗi 10 ải. Đội dùng quân thật nhưng không hao quân. Rương đầy sau 12 giờ (+24 phút mỗi cấp VIP).

## 5. Hoạt hình xương (`src/rig.js`)
Ảnh tĩnh → lưới → 3–8 xương mềm mỗi nhân vật → nghỉ / ra đòn (lấy đà, vung, thu) / trúng đòn. 32 nhân vật, lính, quái. Vẽ thẳng vào bộ gộp GPU của Phaser; trong bảng thì dùng một canvas WebGL chung.
Runtime và dữ liệu xương **tự viết**, không phải Spine của Esoteric (Spine cần giấy phép). Muốn đổi sang Spine: thay `Rig.attach` bằng `SpineGameObject`, các chỗ gọi `Rig.attack/hit` giữ nguyên.

## 6. Tối ưu
Bản đồ thế giới: JS mỗi khung 23 ms → 2,4 ms (đường mòn vẽ bằng chấm dựng sẵn).

## 7. Thăng Sao và Đấu Trường (v4.1)
- **Huân Chương**: khoảng 15–20 mỗi ngày với người chơi chăm; đủ 5 sao một anh hùng cần 500. Mỗi sao: kỹ năng +12%, toàn quân +3% công. Áp vào mọi trận qua `battleBuffs`.
- **Đấu Trường**: sức đối thủ = 0,72 + 0,0005 × (điểm − 800), quân số theo đội hình của người chơi, nên lên hạng là nhờ nghiên cứu, trang bị, sao và VIP chứ không chỉ nhờ quân đông. Đầu tuần điểm co về 1000 một nửa, quà hạng gửi hòm thư.

## 8. Trùm Thế Giới (v4.2)
- 4 trùm xoay theo tuần: Vyrmax Tái Sinh, Bạo Chúa Gorthak, Cổ Thụ Nguyên Thủy, Nữ Hoàng Sa Mạc.
- Sức trùm = 0,8 × sức công của chính đoàn quân, nên cấp nào cũng căng. Máy tự đánh thường gục ở giây 45–70 trong 75 giây, phá 4–8 lớp máu; người chơi đỡ và phá chiêu tốt sẽ hơn.
- Bảng xếp hạng lấy mốc từ một trận tự đánh bằng quân của người chơi, đối thủ tăng điểm dần tới hết Chủ Nhật.
- Trừ lượt ngay khi vào trận, thoát giữa chừng không được đánh lại.

## 9. Trò chơi giữa tuần (v4.3)
Nhịp tuần: Thứ Ba–Thứ Năm trò chơi nhỏ → Thứ Bảy–Chủ Nhật Trùm Thế Giới và sự kiện cuối tuần. Hai trò đổi nhau mỗi tuần.

| | Khai Quật Cổ Vật | Cờ Phiêu Lưu |
|---|---|---|
| Lõi | Bàn 6×6, tìm 3 cổ vật để xuống tầng | Bàn 24 ô, gieo xúc xắc đi vòng |
| Dụng cụ | Cuốc: 8 mỗi ngày + tối đa 31 từ hoạt động | Xúc xắc: bằng một nửa số cuốc |
| Người chăm (mô phỏng 58 kỳ) | khoảng 85 nhát, 3,9 tầng | khoảng 40 lần gieo, 5,9 vòng |
| Bất ngờ | 💥 mở 8 ô quanh | 🌀 tiến 4 ô, ×2 quà ô kế |

- Trung bình khoảng 277 kim cương mỗi kỳ.
- Mua thêm lượt: 20 kim cương, tối đa 10 lượt mỗi ngày. Dụng cụ thừa đổi 2 kim cương khi hết sự kiện.
- Kết quả gieo theo hạt giống của tuần nên tải lại trang không đổi được. Xúc xắc đều 6 mặt, đã đo 30.000 lần.

## 10. Tân Vương 7 Ngày (v4.4)
- Mục đích: kéo người mới quay lại mỗi ngày trong tuần đầu, đồng thời dẫn họ qua từng hệ thống: Dựng Thành → Luyện Binh → Săn Quái → Học Viện → Viễn Chinh → Tướng Quân → Đăng Quang.
- 7 ngày × 5 việc, thêm một ngày để nhận nốt. Rương ở mốc 6, 13, 20, 27, 33 ấn, nên được phép bỏ lỡ 2 việc.
- Lâu Đài cần đạt theo ngày: 6, 10, 13, 15, 17, 19, 20. Mốc bằng khoảng 40–80% nhịp của máy chơi thử 25 phút mỗi ngày.
- Tính theo tổng tích lũy, nên việc đã làm trước đó vẫn được tính.
- Bản lưu có lâu đài trên cấp 20 không mở sự kiện này.
