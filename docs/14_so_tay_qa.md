# Sổ tay đội QA

## Vai trong đội
| Vai | Việc | Công cụ |
|---|---|---|
| QA Lead | Kế hoạch, xếp mức độ, quyết định cho phát hành | tài liệu này |
| QA Chức năng | Đi hết luồng chơi trên máy tính và điện thoại | `tools/qa_play.py`, `tools/qa_live.py`, `tools/qa_hunt.py` |
| QA Giao diện | Quét mọi bảng × cỡ màn × giai đoạn chơi | `tools/qa/ui_audit.py` + xem ảnh bằng mắt |
| QA Phá hoại | Bấm bừa, tua giờ, vặn lùi đồng hồ, nhận quà hai lần | `tools/qa/monkey.py`, `tools/qa/live_year.js` |
| QA Cân bằng | Bot chơi 11 giờ, mô phỏng trận | `tools/bot_sim.js`, `balance_sim.js`, `hunt_sim.js` |
| QA Hiệu năng | JS mỗi khung, rò bộ nhớ | `tools/qa/perf.py` |
| QA Phát hành | App Android/iOS, bản lưu cũ | GitHub Actions |

Cách làm học từ skill QA mã nguồn mở `game-creator` (bất biến khi chơi, kiểm bằng ảnh, điều khiển đồng hồ) và danh sách playtest của `openai/plugins`; mã kiểm thử viết riêng cho game này.

## Chạy
```bash
python3 tools/qa/ui_audit.py                      # 6 cỡ màn × 3 giai đoạn × 50 bảng
python3 tools/qa/ui_audit.py dt giua ev_hub       # một bảng; thêm SHOT=1 để lưu ảnh vào qa/
python3 tools/qa_live.py desktop|mobile           # sự kiện, cửa hàng, viễn chinh
python3 tools/qa/monkey.py dt giua 120 7          # 120 giây, hạt giống 7 → dựng lại được
TZ=Asia/Ho_Chi_Minh node tools/qa/live_year.js    # tua 3 năm lịch + 400 ngày chơi giả
python3 tools/qa/tutorial.py dt|ngang             # người mới chỉ bấm theo mũi tên
python3 tools/qa/perf.py                          # hiệu năng + rò bộ nhớ
python3 tools/qa/play.py dt giua "JS" WAIT:500 SHOT:/tmp/a.jpg   # soi nhanh một tình huống
```
Cỡ màn: `nho` 360×640 · `dt` 390×844 · `ngang` 844×390 · `bang` 820×1180 · `pc` 1280×760 · `rong` 1920×1080.
Giai đoạn: `moi` (Lâu Đài 3) · `giua` (12) · `cuoi` (40).

## Bất biến (sai một điều là lỗi)
Không số âm, NaN, lẻ ở tài nguyên/quân/túi/kim cương · hàng xây ≤ số thợ · không đoàn quân nào kẹt quá 15 giây sau giờ hẹn · không công trình vượt cấp tối đa · không chữ `undefined/NaN` trên màn · luôn còn thanh điều hướng ngoài trận · một quà chỉ nhận một lần · một mã giao dịch chỉ phát một lần · quà đã đạt không bao giờ mất.

## Cổng phát hành
0 lỗi Critical/Major · mọi bộ test đạt trên cả hai màn · CI xanh · JS mỗi khung ≤ 8 ms ở mọi cảnh · rò bộ nhớ < 12 MB sau 24 vòng.

## Lỗi tìm được ở vòng v4.0
| Mã | Mức | Khâu | Lỗi | Cách sửa |
|---|---|---|---|---|
| V4-01 | Critical | UI | Điện thoại cầm ngang: màn đăng nhập không ẩn, không chơi được | `#title:not(.hidden)` |
| V4-02 | Major | UI | Nút đang khóa bay lên góc, nằm dưới dấu ✕ (9 bảng) | Lớp `.off` của nhãn giảm giá chỉ áp trong `.moi` |
| V4-03 | Major | GD | Tường Khiên từ cấp 36 giảm >100% sát thương: quân bất tử | Trần 75% |
| V4-04 | Major | UI | Bảng nạp, xuất quân tràn mép phải trên điện thoại | Lưới co được, số rút gọn |
| V4-05 | Major | DEV | Bản đồ tốn 23 ms mỗi khung | Chấm đường dựng sẵn: 2,4 ms |
| V4-06 | Major | DEV | Vặn lùi đồng hồ để điểm danh lặp | Nhớ mốc giờ cao nhất |
| V4-07 | Major | GD | Mốc sự kiện quá dễ ở cấp cao, quá khó ở cấp thấp | Mốc theo năng lực từng cấp |
| V4-08 | Major | GD | Bấm "Thu tất cả" liên tục để cày điểm | Tính theo phút sản lượng thu được |
| V4-09 | Major | DEV | Trang bị thưởng mất khi kho đầy | Tự phân giải lấy vàng |
| V4-10 | Minor | DEV | Nút ✕ thỉnh thoảng bấm không ăn (bị gỡ/gắn mỗi giây) | Không đụng nút ✕ khi vá bảng |
| V4-11 | Minor | UI | Tab xuống 3 dòng; vùng chạm 26–30 px | Hàng tab chuẩn, ≥36 px |
| V4-12 | Minor | UI | Khung lễ hiện "undefined" trong hồ sơ | Nhãn nguồn nhận |
| V4-13 | Minor | UX | Chớp trắng toàn màn khi tung tuyệt kỹ | Trần 45%, 15% khi bật giảm rung |
| V4-14 | Minor | UI | Số thợ rảnh chiếm nhiều ô, chìm dưới nút nhanh | Gộp một ô |
| V4-15 | Major | UX | Hướng dẫn chỉ mãi vào nút "Luyện quân" đã khóa; không chỉ nút Xây Sảnh; nút Chiêu mộ nằm ngoài màn | Chỉ đúng nút đang bấm được, tự cuộn bảng, nút Chiêu mộ đặt trên sân khấu |
| V4-16 | Major | UX | Màn ngang: khung sáng chỉ vào chỗ bị thanh trên che | Lia camera lại tới khi thấy mục tiêu |
| V4-17 | Minor | UI | Ảnh công trình bị cắt chân trong bảng (điện thoại) | Ô lưới 100% |
| V4-18 | Minor | UX | Thông báo che quân trong trận | Gom lại, hết trận mới hiện |
| V4-19 | Minor | UI | Băng "GIAO CHIẾN!" bị cắt hai bên trên điện thoại | Thu cỡ chữ |

## Lỗi tìm thấy ở v4.2–v4.3
| Mã | Lỗi | Bắt bằng |
|---|---|---|
| V4-20 | Hiệu ứng lễ báo lỗi khi chuyển từ Giáng Sinh sang Năm Mới | tua lịch qua hai lễ |
| V4-21 | Nhiều thư đến cùng lúc xếp thành cột che màn hình | xem ảnh chụp |
| V4-22 | Số đỏ đè chữ tab ở màn ngang | xem ảnh chụp |
| V4-23 | Bảng Viễn Chinh lỗi khi đổi tab nhanh | test khỉ, hạt 77 |
| V4-24 | Bảng anh hùng lỗi khi chưa chọn ai | test khỉ, hạt 5 |
| V4-25 | Màn nhỏ: nút che ô xây nên người mới kẹt ở nhiệm vụ 3 | `tutorial.py nho` |
| V4-26 | Nút "ẩn" của lời dẫn quá nhỏ (15×15) và đè nút khác | `ui_audit.py` |
| V4-27 | Thanh tiến độ tràn dưới nút do trùng tên lớp CSS; bộ quét không thấy | xem ảnh chụp, sau đó thêm luật "rộng hơn khung cha" |
| V4-28 | Rương mở quà bị cắt đầu ở màn ngang | xem ảnh chụp |

- `load.py`: đo thời gian vào game trên mạng 4G và 3G giả lập.
- Kiểm tra chờ trạng thái bằng hàm `until`, không chờ số giây cố định: máy CI chậm hơn máy phát triển.
