# Đưa Ember Crown lên Google Play và App Store

Cập nhật 24/12/2026. Quy định của hai store hay đổi: kiểm lại trang chính thức trước khi nộp.

## Đã có sẵn trong dự án

| Hạng mục | Trạng thái |
|---|---|
| Dự án Android + iOS (Capacitor 8, `mobile/`) | Có. Android nhắm API 36 |
| Chạy không cần mạng | Có. Phaser, phông chữ, hình, âm thanh đều nằm trong app |
| Nút Back, rung, nhắc việc xong, dừng nhạc khi rời app | Có. Nút Back đã thử trên máy Android 16 ảo; rung, thông báo **chưa thử trên máy thật** |
| Icon, màn chờ, ảnh bìa Play 1024×500 | Có (`mobile/resources/`, bản mới `docs/store/shots/bia_1024x500.png`) |
| Ảnh giới thiệu | Có 6 ảnh Android 1080×2400 và 6 ảnh iOS 1290×2796 (`docs/store/shots/`), chụp từ game thật; chụp lại bằng `python3 tools/store_shots.py` |
| Cửa hàng trong game | Đủ gói, giá, giới hạn chi tiêu, lịch sử, chống phát trùng. **Bản app đang ẩn mọi gói trả tiền** cho tới khi nối thanh toán thật |
| Build tự động | GitHub → Actions → "App Android & iOS" |
| Ẩn nạp mô phỏng, xóa tài khoản trong app, công bố tỉ lệ vòng quay | Có |

## Cài thử lên điện thoại Android
1. Mở repo trên GitHub → **Actions** → lần chạy mới nhất có dấu xanh.
2. Tải `ember-crown-android-apk`, giải nén, chép APK vào điện thoại.
3. Mở file, cho phép cài từ nguồn này. Đây là bản thử, không nộp lên store.

## Việc chỉ bạn làm được

### Google Play
1. Tạo tài khoản Play Console (phí một lần 25 USD, cần xác minh danh tính).
2. Tạo khóa ký **trên máy của bạn** và cất kỹ, mất là rắc rối lớn:
   `keytool -genkeypair -v -keystore release.jks -alias ember -keyalg RSA -keysize 2048 -validity 10000`
3. GitHub → Settings → Secrets and variables → Actions, thêm:
   `EC_KEYSTORE_BASE64` (nội dung `base64 -w0 release.jks`), `EC_KEYSTORE_PASSWORD`, `EC_KEY_ALIAS`, `EC_KEY_PASSWORD`.
   Không gửi các giá trị này cho ai, kể cả trong chat. Repo đang công khai, tuyệt đối không commit file khóa.
4. Chạy lại Actions, tải `ember-crown-android-aab` (lúc này đã ký) và nộp lên Play Console.
5. Tài khoản cá nhân tạo sau 13/11/2023 phải **thử nghiệm kín với ít nhất 12 người, liên tục 14 ngày** rồi mới được xin phát hành.

### App Store
1. Tham gia Apple Developer Program (phí hằng năm).
2. Cần máy Mac có Xcode để ký và tải lên: `cd mobile && npm ci && npm run ios:open`, chọn Team, Archive, Distribute.
   Bản iOS trên GitHub hiện chỉ chạy được trên máy ảo vì chưa có chứng chỉ của bạn.
3. Rủi ro lớn nhất là mục **4.2 Minimum Functionality** (Apple từ chối app chỉ bọc lại trang web). Game đã nằm trọn trong app, chạy ngoại tuyến, có rung và thông báo, nhưng việc duyệt vẫn do Apple quyết định.

## Trước khi phát hành thật
- [ ] Đổi `appId` `com.nvphuoc.embercrown` nếu muốn tên khác. **Không đổi được sau khi phát hành.**
- [ ] Kiểm tra tên "Ember Crown" chưa ai đăng ký nhãn hiệu hoặc trùng app khác.
- [ ] Đọc điều khoản của công cụ vẽ ảnh AI về quyền dùng thương mại.
- [ ] Đưa `privacy.html` lên một địa chỉ công khai, điền email liên hệ.
- [ ] Khai mẫu an toàn dữ liệu: không thu thập, không chia sẻ.
- [ ] Xếp hạng tuổi: có đánh nhau giả tưởng, có vòng quay may mắn bằng tiền trong game (không mua được bằng tiền thật).
- [ ] Nếu sau này bán kim cương thật: bắt buộc dùng Google Play Billing / Apple In-App Purchase, có máy chủ xác thực, và công bố tỉ lệ trước khi mua. Khung nối đã có: `Store.setProvider(...)` trong `src/store.js`, mã gói nằm ở `tools/live_data.py`. **Chưa làm:** plugin thanh toán, máy chủ xác minh giao dịch, tạo sản phẩm trên hai store.

Nguồn: capacitorjs.com/docs · support.google.com/googleplay/android-developer/answer/14151465 · developer.apple.com/app-store/review/guidelines
