# Ember Crown: Vương Miện Tro Tàn

Game chiến thuật xây thành trên trình duyệt (HTML5 + Phaser 3), lấy cảm hứng cơ chế từ thể loại "War and Order". Tên, art, nhạc và cốt truyện đều là bản gốc. Dự án cá nhân để trải nghiệm quy trình làm game theo đội: **PM → Game Design → Art/Anim → Dev → QA**, lặp lại tới khi đạt.

## Chạy game
```bash
python3 -m http.server 8000   # rồi mở http://localhost:8000/index.html
```

## Cấu trúc
| Thư mục | Nội dung |
|---|---|
| `index.html`, `src/` | Game: `core.js` (logic, lưu game), `combat.js` (chiến đấu tất định), `scenes.js` (Phaser), `ui.js` (giao diện DOM), `main.js` |
| `data/gamedata.json`, `data.js` | Dữ liệu cân bằng, sinh từ `tools/make_data.py` → `tools/build_data.py` |
| `assets/` | Ảnh WebP, âm thanh MP3/OGG |
| `tools/` | Sinh dữ liệu, xử lý art, tổng hợp âm thanh, mô phỏng cân bằng, bot chơi thử, QA tự động (Playwright) |
| `docs/` | Concept, GDD, art bible, QA report, sprint plan, changelog, quy ước git |

## Kiểm tra trước khi commit
```bash
python3 tools/make_data.py && python3 tools/build_data.py
node tools/balance_sim.js        # cân bằng: KẾT LUẬN PASS
node tools/bot_sim.js            # bot phá đảo ≤ 60 phút
node tools/bot_sim.js long       # bot dài hạn tới Lâu Đài 40
python3 tools/qa_play.py desktop # QA tự động
python3 tools/qa_play.py mobile
```
QA cần `cd tools/node && npm i` (Phaser cho chạy offline) và Playwright + Chrome.

Quy ước commit: xem `docs/GIT_WORKFLOW.md`.
