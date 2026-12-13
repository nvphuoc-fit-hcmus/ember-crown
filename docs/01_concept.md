# Concept — Ember Crown: Vương Miện Tro Tàn

*Vai trò: PM · Vòng 1*

## Elevator pitch
Vương quốc Valeria đã cháy rụi dưới tay Binh đoàn Tro do lãnh chúa Gorthak cầm đầu. Bạn là người kế vị cuối cùng, dựng lại pháo đài Emberhold, luyện quân, chiêu mộ anh hùng và dẫn đại quân giành lại từng vùng đất cho tới khi đối mặt Hắc Long ở Thành Tro.

## Design pillars
1. **Xây dựng thỏa mãn**: mỗi lần nâng cấp đều thấy rõ (công trình đổi diện mạo/hiệu ứng, sản lượng tăng ngay).
2. **Chiến thuật khắc chế**: Bộ binh > Kỵ binh > Cung thủ > Bộ binh; Pháp sư gây sát thương diện rộng nhưng mỏng manh. Chọn đúng đội hình quan trọng hơn số lượng.
3. **Tiến trình nhanh, có đích**: chơi một mạch 30–60 phút là tới boss cuối; thời gian xây/luyện tính bằng giây chứ không phải giờ.

## Người chơi & phiên chơi
- Đối tượng: người thích thể loại 4X/chiến thuật trên mobile, muốn trải nghiệm vòng chơi gọn, không cần nạp tiền, không cần chờ.
- Phiên chơi: 5–15 phút mỗi lần, tiến trình tự lưu.
- Nền tảng: trình duyệt web (desktop + điện thoại), Phaser 3.

## Bối cảnh
Valeria từng là xứ sở của những ngọn hải đăng lửa. Khi Gorthak dùng Hắc Long thiêu ngọn Lửa Mẹ, cả vương quốc chìm trong tro. Trong đống đổ nát, Ngọn lửa cuối cùng vẫn cháy ở Emberhold. Cố vấn già Maren tìm thấy bạn, người mang huyết thống Vương Miện Tro Tàn, và trao cho bạn nhiệm vụ thắp lại ngọn lửa cho Valeria.

## Phạm vi
| Must (MVP) | Should | Won't (bản này) |
|---|---|---|
| 3 tài nguyên: Lương thực, Gỗ, Vàng | Thành tựu, thống kê | Nhiều người chơi / liên minh |
| 7 công trình nâng cấp tới cấp 10, có hàng đợi xây | Cài đặt âm lượng | Cửa hàng nạp tiền |
| 4 loại quân có khắc chế, hàng đợi luyện | Bệnh viện hồi quân bị thương | Nghiên cứu cây công nghệ |
| 3 anh hùng có kỹ năng, lên cấp | | PvP |
| Bản đồ thế giới: trại quái 10 cấp, mỏ tài nguyên, 3 thành trì địch, boss cuối | | |
| Trận đánh tự động có animation, báo cáo trận | | |
| Chuỗi nhiệm vụ chính + tutorial có hướng dẫn | | |
| Âm thanh đầy đủ: nhạc + SFX | | |
| Tự lưu / tải lại | | |

## Definition of Done
- [ ] DoD-01 Mở game không có lỗi console; màn tiêu đề hiện trong ≤ 3 giây sau khi tải xong asset.
- [ ] DoD-02 Người chơi mới hoàn thành tutorial (5 bước đầu) mà không bị kẹt.
- [ ] DoD-03 Xây/nâng cấp đủ 7 loại công trình; sản lượng tăng đúng theo data.
- [ ] DoD-04 Luyện được 4 loại quân; hàng đợi và thời gian chạy đúng cả khi tab bị ẩn.
- [ ] DoD-05 Chiêu mộ được 3 anh hùng; kỹ năng tác động đúng lên trận đánh.
- [ ] DoD-06 Hành quân trên bản đồ, đánh trại quái, thu mỏ, công thành; nhận báo cáo + phần thưởng.
- [ ] DoD-07 Trận đánh có animation (quân tiến, giao tranh, đạn/phép, số sát thương) và âm thanh.
- [ ] DoD-08 Khắc chế có hiệu lực: cùng chi phí, quân khắc chế thắng quân bị khắc.
- [ ] DoD-09 Có thể đánh bại boss cuối bằng tiến trình bình thường trong ≤ 60 phút chơi.
- [ ] DoD-10 Tải lại trang giữ nguyên tiến trình (tài nguyên, công trình, quân, anh hùng, nhiệm vụ, hàng đợi).
- [ ] DoD-11 Mọi ảnh nhân vật/công trình có nền trong suốt sạch, cùng phong cách.
- [ ] DoD-12 Có nhạc thành, nhạc trận, ≥ 10 SFX; bật/tắt âm thanh được.
- [ ] DoD-13 Chơi được trên màn hình điện thoại 390×844 (không tràn UI).

## Rủi ro
| Rủi ro | Cách giảm |
|---|---|
| Ảnh AI lệch phong cách | Art bible + prompt gốc dùng chung, xem lại cạnh nhau |
| Cân bằng sai làm kẹt tiến trình | Sim cân bằng ở khâu GD, QA tua thời gian tới boss |
| Âm thanh bị chặn autoplay | Bật audio ở lần chạm đầu tiên (màn tiêu đề) |
| Phạm vi quá lớn | Giữ Won't list, chỉ PvE một người chơi |
