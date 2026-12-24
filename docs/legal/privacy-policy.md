# CHÍNH SÁCH BẢO VỆ DỮ LIỆU CÁ NHÂN & QUYỀN RIÊNG TƯ

**Ứng dụng JUJISTU Vietnam**

_Cập nhật lần cuối: 25/12/2026_  
_Căn cứ pháp lý: Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15, Nghị định 356/2025/NĐ-CP, Văn bản hợp nhất 42/VBHN-BCT._

---

## 1. Đơn vị kiểm soát và xử lý dữ liệu

- **Tên đơn vị vận hành:** Hệ sinh thái Ứng dụng JUJISTU Vietnam.
- **Trụ sở / Địa chỉ liên hệ:** Hà Nội, Việt Nam.
- **Email tiếp nhận phản ánh & hỗ trợ:** `support@jujistu.vn`.

---

## 2. Loại dữ liệu cá nhân thu thập

Chúng tôi chỉ thu thập các dữ liệu cá nhân tối thiểu cần thiết để cung cấp dịch vụ:

1. **Thông tin đăng ký / đăng nhập:** Địa chỉ email, tên hiển thị (Nickname/Họ tên).
   - _Ảnh đại diện (tùy chọn):_ Chỉ nhận ảnh người dùng tự chọn, không đọc các ảnh khác trong máy. Ảnh được lưu trên Cloudinary, dịch vụ lưu trữ ảnh có máy chủ ở nước ngoài, kèm mã tài khoản; không gửi họ tên, email hay số điện thoại cho Cloudinary. Ai có đường dẫn ảnh đều xem được ảnh. Bấm "Xóa ảnh" sẽ gỡ ảnh khỏi hồ sơ; để xóa hẳn file ảnh, gửi yêu cầu tới `support@jujistu.vn`.
2. **Dữ liệu hoạt động trong ứng dụng:** Lịch sử hoàn thành nhiệm vụ, số dư xu thưởng (Xu tích lũy), quà đã đổi bằng xu (món quà, số xu, mã đổi quà, thời điểm nhận), vé tham dự giải đấu đã mua.
3. **Quyền truy cập thiết bị (Mobile Permissions):**
   - _Vị trí (Location - Khi sử dụng):_ Chỉ xin cấp quyền khi người dùng tra cứu địa điểm thi đấu hoặc đặt vé xem giải trực tiếp. Không theo dõi vị trí chạy nền (background).
   - _Thông báo (Notifications - Android 13 trở lên):_ Chỉ xin quyền khi người dùng bấm theo dõi một giải đấu. Khi đó, Firebase Cloud Messaging (Google) nhận mã định danh cài đặt của ứng dụng và danh sách giải đấu được theo dõi, không nhận họ tên, email hay số điện thoại. Bỏ theo dõi được bất kỳ lúc nào ở trang giải đấu hoặc trong mục Thông báo.

---

## 3. Mục đích xử lý dữ liệu

- Xác thực tài khoản người dùng và duy trì phiên đăng nhập an toàn.
- Cung cấp dịch vụ đặt vé tham dự giải đấu Jujitsu và mua sắm trang phục/phụ kiện võ thuật.
- Quản lý tính năng chuỗi nhiệm vụ đăng nhập và trả thưởng xu.
- Trao quà đổi bằng xu: ban tổ chức xem họ tên, email và mã đổi quà để đối chiếu người nhận. Xu không đổi được thành tiền. Nếu người dùng nhắn ban tổ chức qua Facebook hoặc TikTok, các nền tảng này xử lý tin nhắn theo chính sách riêng của họ.
- Hỗ trợ giải quyết thắc mắc, khiếu nại của người dùng.

---

## 4. Quyền của chủ thể dữ liệu (Điều 9 & Điều 14 Luật 91/2025/QH15)

Người dùng có đầy đủ các quyền đối với dữ liệu cá nhân của mình:

1. **Quyền được biết & đồng ý:** Được thông báo rõ ràng trước khi thu thập; ô chọn đồng ý không bị tick sẵn mặc định.
2. **Quyền truy cập & chỉnh sửa:** Xem và cập nhật thông tin tài khoản trực tiếp trong ứng dụng.
3. **Quyền yêu cầu xóa tài khoản & xóa dữ liệu (Account Deletion):**
   - Bạn có thể gửi yêu cầu xóa tài khoản và toàn bộ dữ liệu cá nhân trực tiếp từ trong ứng dụng hoặc qua email `support@jujistu.vn`.
   - **Thời hạn tiếp nhận:** Phản hồi xác nhận tiếp nhận yêu cầu trong vòng **02 ngày làm việc**.
   - **Thời hạn hoàn tất:** Xóa bỏ hoàn toàn dữ liệu trong vòng tối đa **20 ngày** (theo quy định tại Điều 5 Nghị định 356/2025/NĐ-CP).

---

## 5. Lưu trữ và Bảo mật dữ liệu

- Dữ liệu được mã hóa trong quá trình truyền tải (TLS/HTTPS).
- Thông tin nhạy cảm và token phiên đăng nhập được lưu trữ trong bộ nhớ an toàn (`Keychain` trên iOS / `Keystore` trên Android).
- Chúng tôi không bán hoặc chia sẻ dữ liệu cá nhân cho bên thứ ba vì mục đích quảng cáo khi chưa có sự đồng ý rõ ràng của bạn.
