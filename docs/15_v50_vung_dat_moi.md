# v5.0 "Vùng Đất Mới" — thiết kế và cân bằng (25/12/2026)

## Học gì từ đối thủ
| Quan sát | Áp dụng vào Ember Crown |
|---|---|
| Bản đồ chia vùng theo bậc, qua cửa ải mới vào vùng giàu hơn (Rise of Kingdoms) | 8 vùng khóa sau cửa ải, vùng sau giàu hơn vùng trước |
| Mỏ có cấp; cấp cao thì trữ lượng lớn hơn và đào nhanh hơn | Mỏ 12 cấp, tốc độ mỗi phút tăng theo cấp |
| Thời gian đào = sức mang ÷ tốc độ; mỏ lớn mất nhiều giờ | Đúng công thức đó, nhưng rút xuống dưới 75 phút vì nhịp game này nhanh hơn |
| Có nghiên cứu, vùng lãnh thổ tăng tốc độ đào | Nghiên cứu Khai Khoáng, đặc quyền Cao Nguyên Lá Đỏ |

Chỉ mượn cơ chế. Tên, tranh, sinh vật là bản gốc.

## 8 vùng
| Vùng | Lâu Đài | Cần trước | Sinh vật | Sức mạnh vĩnh viễn | Đại mỏ |
|---|---|---|---|---|---|
| Rừng Ngọc Xanh | 8 | — | Hắc Báo Ngọc Thạch | Sản lượng +5% | Lúa, gỗ |
| Vịnh San Hô | 11 | Rừng Ngọc Xanh | Cua Đế San Hô | Sản lượng +5% | Lúa, vàng |
| Sa Mạc Hoàng Kim | 13 | Rừng Ngọc Xanh | Trùng Vương Cát | Hành quân +10% | Vàng, kim cương |
| Cao Nguyên Lá Đỏ | 16 | Sa Mạc | Hồ Ly Chín Đuôi | Khai mỏ +15% | Gỗ, lúa |
| Băng Nguyên Vĩnh Dạ | 19 | Thành Tro | Ma Mút Cổ Băng | Thủ +4% | Gỗ, kim cương |
| Thung Lũng Pha Lê | 23 | Băng Nguyên | Lộc Vương Pha Lê | Sức chứa +5% | Kim cương, vàng |
| Đầm Lầy U Hồn | 27 | Pha Lê | Cóc Vương Hầu Lửa | Công +4% | Gỗ, vàng |
| Thánh Địa Mây Trắng | 31 | Đầm Lầy | Bạch Phượng Hoàng | Máu +5%, sản lượng +5% | Lúa, kim cương, vàng |

## Cân bằng khai thác (máy chơi thử, đội quân đầy)
| Lâu Đài | Mỏ thường: thời gian → giá trị | Đại mỏ: thời gian → giá trị |
|---|---|---|
| 5 | 1,3 phút → 6,7 phút sản lượng | chưa mở |
| 8 | 1,6 phút → 3,8 | 54 phút → 75 |
| 13 | 2,1 phút → 3,1 | 54 phút → 61 |
| 19 | 2,0 phút → 2,1 | 35 phút → 43 |
| 27 | 2,6 phút → 2,3 | 41 phút → 47 |
| 40 | 3,3 phút → 1,6 | 44 phút → 31 |

"Giá trị" đo bằng số phút sản lượng lúa của cả thành. Một đội đại mỏ tương đương thêm khoảng 70–140% sản lượng **một** loại tài nguyên.

- Vàng nặng gấp 4 nên chở được ít hơn, giữ đúng tỉ lệ giá trị giữa các tài nguyên.
- Trữ lượng đại mỏ = 4 giờ đào của một đội, hồi đầy trong 12 giờ. Mỗi cấp nâng: tốc độ +15%, trữ lượng +25%.
- Đội khai mỏ: 1 đội ở Lâu Đài 7, 2 đội ở 18, 3 đội ở 30.
- Máy chơi thử vẫn phá đảo chương 1 lúc 27 phút, Lâu Đài 40 lúc 668 phút, không lệch so với v4.4.

## Kỹ thuật
- `tools/make_lands.py` ghép tranh, uốn đường biên theo nhiễu, tìm chỗ trống (không nước, không vách đá) để đặt trại và mỏ.
- `tools/make_v5.py` tách nền sinh vật từ hai ảnh chụp trên nền sáng và nền đen, cho viền lông và lửa chính xác.
- `src/lands.js` chứa toàn bộ luật và giao diện. `tools/land_data.py` chứa số liệu.
- `tools/qa_land.py`: 35 kiểm tra.
- Bản đồ mở đủ 8 vùng: JS mỗi khung khoảng 1,5 ms, mỗi lần dựng lại 47 ms (trước khi tối ưu là 185 ms). Bản đồ lần đầu trên 4G chờ 2,2 giây, trước là 3,8 giây.

## Thú đồng hành có tài riêng
Mỗi con thêm một chỉ số ngoài +3% công chung. Ví dụ Trùng Vương Cát khai mỏ +15%, Bạch Phượng Hoàng công +5%, Ma Mút sức chứa +4%.

## Lỗi tìm thấy khi làm v5.0
| Mã | Lỗi | Bắt bằng |
|---|---|---|
| V5-01 | Mỗi lần dựng lại bản đồ để lại chuyển động của vật đã xoá, càng chơi lâu càng nặng (có từ trước v5) | đo hiệu năng |
| V5-02 | Mép tranh cắt thẳng ở biên giới bản đồ cũ | xem ảnh chụp |
| V5-04 | Màn sương và màn che vùng khóa cắt thẳng ở biên giới | xem ảnh chụp |
| V5-05 | Tuyết mùa lễ phủ lên mép rừng nhiệt đới | xem ảnh chụp |
| V5-03 | Băng báo đột kích quá dài, che bảng và nút | xem ảnh chụp |

## Hình ảnh
14 lượt Figma AI: 8 nền, 2 tấm sinh vật (8 con), 1 tấm đại mỏ (4 loại), 1 cửa ải, 2 tấm trại (8 kiểu, v5.1). File Figma: "Ember Crown – Vùng Đất Mới v5" trong tài khoản cá nhân.
